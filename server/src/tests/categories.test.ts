import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../index';

// Mock the db module
vi.mock('../db', () => ({
  query: vi.fn(),
  pool: {
    connect: vi.fn(),
    on: vi.fn(),
  },
}));

// Mock migrate so it doesn't run against a real DB
vi.mock('../db/migrate', () => ({
  migrate: vi.fn().mockResolvedValue(undefined),
}));

import { query } from '../db';
const mockQuery = vi.mocked(query);

// Helper to create a mock QueryResult
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mockResult(rows: any[], rowCount = rows.length) {
  return Promise.resolve({ rows, rowCount, command: 'SELECT', oid: 0, fields: [] });
}

const mockCategory = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'Programming',
  color: '#6366f1',
  icon: '💻',
  total_seconds: 3600,
  created_at: '2024-01-01T00:00:00.000Z',
  updated_at: '2024-01-01T00:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /api/categories', () => {
  it('returns an array of categories with computed fields', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([mockCategory]));

    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);

    const cat = res.body[0];
    expect(cat.id).toBe(mockCategory.id);
    expect(cat.name).toBe('Programming');
    // total_seconds: 3600 → 1 hour
    expect(cat.total_hours).toBe(1);
    // 1 / 1000 * 100 = 0.1%
    expect(cat.progress_percent).toBe(0.1);
    // next_milestone should be 10 hours
    expect(cat.next_milestone).not.toBeNull();
    expect(cat.next_milestone.hours).toBe(10);
  });

  it('returns empty array when no categories exist', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([]));

    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('POST /api/categories', () => {
  it('creates a category with required fields', async () => {
    const newCategory = { ...mockCategory, name: 'Guitar', icon: '🎸' };
    mockQuery.mockImplementationOnce(() => mockResult([newCategory]));

    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Guitar', color: '#6366f1', icon: '🎸' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Guitar');
    expect(res.body.icon).toBe('🎸');
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO categories'),
      expect.arrayContaining(['Guitar'])
    );
  });

  it('returns 400 when name is missing', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ color: '#ff0000' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('name is required');
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it('returns 400 when name is empty string', async () => {
    const res = await request(app)
      .post('/api/categories')
      .send({ name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('name is required');
  });

  it('uses defaults for color and icon', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([mockCategory]));

    const res = await request(app)
      .post('/api/categories')
      .send({ name: 'Reading' });

    expect(res.status).toBe(201);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO categories'),
      expect.arrayContaining(['Reading', '#6366f1', '📚'])
    );
  });
});

describe('PUT /api/categories/:id', () => {
  it('updates a category and returns updated data', async () => {
    const updated = { ...mockCategory, name: 'Updated Name' };
    mockQuery.mockImplementationOnce(() => mockResult([updated]));

    const res = await request(app)
      .put(`/api/categories/${mockCategory.id}`)
      .send({ name: 'Updated Name' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Updated Name');
  });

  it('returns 404 when category not found', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([], 0));

    const res = await request(app)
      .put('/api/categories/nonexistent-id')
      .send({ name: 'New Name' });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Category not found');
  });

  it('returns 400 when no fields provided', async () => {
    const res = await request(app)
      .put(`/api/categories/${mockCategory.id}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('No fields to update');
    expect(mockQuery).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/categories/:id', () => {
  it('deletes a category and returns deleted id', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([{ id: mockCategory.id }]));

    const res = await request(app).delete(`/api/categories/${mockCategory.id}`);

    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(mockCategory.id);
  });

  it('returns 404 when category not found', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([], 0));

    const res = await request(app).delete('/api/categories/nonexistent-id');

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Category not found');
  });
});
