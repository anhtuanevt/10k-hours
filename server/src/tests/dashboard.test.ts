import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../index';

vi.mock('../db', () => ({
  query: vi.fn(),
  pool: {
    connect: vi.fn(),
    on: vi.fn(),
  },
}));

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

const mockCategories = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Programming',
    color: '#6366f1',
    icon: '💻',
    total_seconds: 36000, // 10 hours
    created_at: '2024-01-01T00:00:00.000Z',
    updated_at: '2024-01-01T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Guitar',
    color: '#f59e0b',
    icon: '🎸',
    total_seconds: 180000, // 50 hours
    created_at: '2024-01-01T00:00:00.000Z',
    updated_at: '2024-01-01T00:00:00.000Z',
  },
];

const mockRecentSessions = [
  {
    id: '00000000-0000-0000-0000-000000000010',
    category_id: '00000000-0000-0000-0000-000000000001',
    task_id: null,
    duration_seconds: 3600,
    notes: null,
    created_at: '2024-01-15T10:00:00.000Z',
    category_name: 'Programming',
  },
];

function setupMocks(options: {
  categories?: typeof mockCategories;
  recentSessions?: typeof mockRecentSessions;
  weeklySecs?: number;
  dailyTotals?: { date: string; total_seconds: number }[];
}) {
  const {
    categories = mockCategories,
    recentSessions = mockRecentSessions,
    weeklySecs = 7200,
    dailyTotals = [],
  } = options;

  // The dashboard runs 4 parallel queries via Promise.all
  mockQuery
    .mockImplementationOnce(() => mockResult(categories))
    .mockImplementationOnce(() => mockResult(recentSessions))
    .mockImplementationOnce(() => mockResult([{ weekly_seconds: String(weeklySecs) }]))
    .mockImplementationOnce(() => mockResult(dailyTotals));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /api/dashboard', () => {
  it('returns all required fields', async () => {
    setupMocks({ weeklySecs: 7200 });

    const res = await request(app).get('/api/dashboard');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('total_seconds');
    expect(res.body).toHaveProperty('weekly_seconds');
    expect(res.body).toHaveProperty('streak_days');
    expect(res.body).toHaveProperty('categories');
    expect(res.body).toHaveProperty('recent_sessions');
  });

  it('calculates total_seconds as sum of all category totals', async () => {
    setupMocks({});

    const res = await request(app).get('/api/dashboard');

    // 36000 + 180000 = 216000
    expect(res.body.total_seconds).toBe(216000);
  });

  it('returns correct weekly_seconds', async () => {
    setupMocks({ weeklySecs: 10800 });

    const res = await request(app).get('/api/dashboard');

    expect(res.body.weekly_seconds).toBe(10800);
  });

  it('returns categories with computed fields', async () => {
    setupMocks({});

    const res = await request(app).get('/api/dashboard');

    const cats = res.body.categories;
    expect(Array.isArray(cats)).toBe(true);
    expect(cats).toHaveLength(2);

    const programming = cats.find((c: { name: string }) => c.name === 'Programming');
    expect(programming.total_hours).toBe(10);
    expect(programming.progress_percent).toBe(1);
  });

  it('returns recent_sessions with category_name', async () => {
    setupMocks({});

    const res = await request(app).get('/api/dashboard');

    const sessions = res.body.recent_sessions;
    expect(Array.isArray(sessions)).toBe(true);
    expect(sessions[0].category_name).toBe('Programming');
  });

  describe('streak calculation', () => {
    it('returns 0 streak when no daily totals', async () => {
      setupMocks({ dailyTotals: [] });

      const res = await request(app).get('/api/dashboard');

      expect(res.body.streak_days).toBe(0);
    });

    it('calculates streak correctly for consecutive days ending today', async () => {
      // Build consecutive dates ending today
      const today = new Date();
      const dailyTotals = Array.from({ length: 5 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() - (4 - i));
        return {
          date: d.toISOString().slice(0, 10),
          total_seconds: 3600,
        };
      });
      // Sort descending (as the query returns)
      dailyTotals.sort((a, b) => b.date.localeCompare(a.date));

      setupMocks({ dailyTotals });

      const res = await request(app).get('/api/dashboard');

      expect(res.body.streak_days).toBe(5);
    });

    it('breaks streak on gap day', async () => {
      const today = new Date();
      // Has activity today and 2 days ago, but not yesterday
      const dailyTotals = [
        {
          date: today.toISOString().slice(0, 10),
          total_seconds: 3600,
        },
        {
          date: (() => {
            const d = new Date(today);
            d.setDate(d.getDate() - 2);
            return d.toISOString().slice(0, 10);
          })(),
          total_seconds: 3600,
        },
      ];

      setupMocks({ dailyTotals });

      const res = await request(app).get('/api/dashboard');

      // Streak should be 1 (only today, broken by gap yesterday)
      expect(res.body.streak_days).toBe(1);
    });

    it('counts streak correctly when today has no activity yet (continues from yesterday)', async () => {
      const today = new Date();
      // Only yesterday and day before have activity (today not yet)
      const dailyTotals = Array.from({ length: 3 }, (_, i) => {
        const d = new Date(today);
        d.setDate(d.getDate() - (i + 1));
        return {
          date: d.toISOString().slice(0, 10),
          total_seconds: 3600,
        };
      }).sort((a, b) => b.date.localeCompare(a.date));

      setupMocks({ dailyTotals });

      const res = await request(app).get('/api/dashboard');

      // today=0 (skip), yesterday=3600, day-before=3600, day-2=3600 → streak=3
      expect(res.body.streak_days).toBe(3);
    });
  });
});
