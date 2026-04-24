import { Router, Request, Response } from 'express';
import { pool, query } from '../db';
import { Session, HeatmapDay } from '../types';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const { category_id } = req.query as { category_id?: string };

  if (!category_id) {
    res.status(400).json({ error: 'category_id query parameter is required' });
    return;
  }

  const result = await query<Session>(
    `SELECT s.*, t.title AS task_title
     FROM sessions s
     LEFT JOIN tasks t ON t.id = s.task_id
     WHERE s.category_id = $1
     ORDER BY s.created_at DESC
     LIMIT 50`,
    [category_id]
  );

  res.json(result.rows);
});

// POST /api/sessions
router.post('/', async (req: Request, res: Response) => {
  const { category_id, task_id, duration_seconds, notes } = req.body as {
    category_id?: string;
    task_id?: string | null;
    duration_seconds?: number;
    notes?: string | null;
  };

  if (!category_id) {
    res.status(400).json({ error: 'category_id is required' });
    return;
  }
  if (
    duration_seconds === undefined ||
    typeof duration_seconds !== 'number' ||
    duration_seconds <= 0
  ) {
    res.status(400).json({ error: 'duration_seconds must be a positive number' });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert session
    const sessionResult = await client.query<Session>(
      `INSERT INTO sessions (category_id, task_id, duration_seconds, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [category_id, task_id ?? null, duration_seconds, notes ?? null]
    );

    // Update category total_seconds
    await client.query(
      `UPDATE categories
       SET total_seconds = total_seconds + $1, updated_at = NOW()
       WHERE id = $2`,
      [duration_seconds, category_id]
    );

    // Upsert today's daily total
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    await client.query(
      `INSERT INTO daily_totals (date, total_seconds)
       VALUES ($1, $2)
       ON CONFLICT (date)
       DO UPDATE SET total_seconds = daily_totals.total_seconds + $2`,
      [today, duration_seconds]
    );

    await client.query('COMMIT');

    res.status(201).json(sessionResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// GET /api/sessions/heatmap
router.get('/heatmap', async (_req: Request, res: Response) => {
  const result = await query<HeatmapDay>(
    `SELECT date::text AS date, total_seconds
     FROM daily_totals
     WHERE date >= CURRENT_DATE - INTERVAL '364 days'
     ORDER BY date ASC`
  );

  // Build a full 365-day map, filling in zeros for missing days
  const dataMap = new Map<string, number>(
    result.rows.map((row) => [row.date, row.total_seconds])
  );

  const days: HeatmapDay[] = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    days.push({
      date: dateStr,
      total_seconds: dataMap.get(dateStr) ?? 0,
    });
  }

  res.json(days);
});

export default router;
