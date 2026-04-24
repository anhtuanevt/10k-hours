import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

// Use vi.hoisted so mockClient is available inside the vi.mock factory
const mockClient = vi.hoisted(() => ({
  query: vi.fn(),
  release: vi.fn(),
}));

vi.mock('../db', () => ({
  query: vi.fn(),
  pool: {
    connect: vi.fn().mockResolvedValue(mockClient),
    on: vi.fn(),
  },
}));

vi.mock('../db/migrate', () => ({
  migrate: vi.fn().mockResolvedValue(undefined),
}));

// Import app AFTER mocks are registered
import { app } from '../index';
import { query } from '../db';
const mockQuery = vi.mocked(query);

// Helper to create a mock QueryResult
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mockResult(rows: any[], rowCount = rows.length) {
  return Promise.resolve({ rows, rowCount, command: 'SELECT', oid: 0, fields: [] });
}

const mockSession = {
  id: '00000000-0000-0000-0000-000000000010',
  category_id: '00000000-0000-0000-0000-000000000001',
  task_id: null,
  duration_seconds: 1800,
  notes: 'Good session',
  created_at: '2024-01-15T10:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('POST /api/sessions', () => {
  it('saves a session and returns 201', async () => {
    // Simulate transaction: BEGIN, INSERT session, UPDATE category, UPSERT daily_totals, COMMIT
    mockClient.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // BEGIN
      .mockResolvedValueOnce({ rows: [mockSession], rowCount: 1 }) // INSERT session
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // UPDATE categories
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // UPSERT daily_totals
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }); // COMMIT

    const res = await request(app)
      .post('/api/sessions')
      .send({
        category_id: mockSession.category_id,
        duration_seconds: 1800,
        notes: 'Good session',
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe(mockSession.id);
    expect(res.body.duration_seconds).toBe(1800);
    expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
    expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
    expect(mockClient.release).toHaveBeenCalled();
  });

  it('rolls back transaction on error', async () => {
    mockClient.query
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // BEGIN
      .mockRejectedValueOnce(new Error('DB error')); // INSERT fails

    const res = await request(app)
      .post('/api/sessions')
      .send({
        category_id: '00000000-0000-0000-0000-000000000001',
        duration_seconds: 1800,
      });

    expect(res.status).toBe(500);
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.release).toHaveBeenCalled();
  });

  it('returns 400 when category_id is missing', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send({ duration_seconds: 1800 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('category_id is required');
  });

  it('returns 400 when duration_seconds is missing', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send({ category_id: '00000000-0000-0000-0000-000000000001' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('duration_seconds must be a positive number');
  });

  it('returns 400 when duration_seconds is zero', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send({ category_id: '00000000-0000-0000-0000-000000000001', duration_seconds: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('duration_seconds must be a positive number');
  });

  it('returns 400 when duration_seconds is negative', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send({ category_id: '00000000-0000-0000-0000-000000000001', duration_seconds: -100 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('duration_seconds must be a positive number');
  });
});

describe('GET /api/sessions/heatmap', () => {
  it('returns exactly 365 days of heatmap data', async () => {
    mockQuery.mockImplementationOnce(() =>
      mockResult([
        { date: '2024-01-10', total_seconds: 3600 },
        { date: '2024-01-11', total_seconds: 7200 },
      ])
    );

    const res = await request(app).get('/api/sessions/heatmap');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(365);
  });

  it('returns days with date and total_seconds fields', async () => {
    mockQuery.mockImplementationOnce(() =>
      mockResult([{ date: '2024-01-10', total_seconds: 3600 }])
    );

    const res = await request(app).get('/api/sessions/heatmap');

    expect(res.status).toBe(200);
    const day = res.body[0];
    expect(day).toHaveProperty('date');
    expect(day).toHaveProperty('total_seconds');
    expect(day.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('fills zeros for days with no activity', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([]));

    const res = await request(app).get('/api/sessions/heatmap');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(365);
    const allZero = res.body.every((d: { total_seconds: number }) => d.total_seconds === 0);
    expect(allZero).toBe(true);
  });

  it('days are ordered from oldest to newest', async () => {
    mockQuery.mockImplementationOnce(() => mockResult([]));

    const res = await request(app).get('/api/sessions/heatmap');

    expect(res.status).toBe(200);
    const dates: string[] = res.body.map((d: { date: string }) => d.date);
    const sorted = [...dates].sort();
    expect(dates).toEqual(sorted);
  });
});
