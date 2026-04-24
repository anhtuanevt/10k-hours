import { Router, Request, Response } from 'express';
import { query } from '../db';
import { Category, Session, DashboardStats, MILESTONE_DEFINITIONS } from '../types';

const router = Router();

function computeCategoryFields(cat: Category): Category {
  const totalHours = cat.total_seconds / 3600;
  const progressPercent = Math.min((totalHours / 1000) * 100, 100);

  const nextMilestoneDef = MILESTONE_DEFINITIONS.find((m) => m.hours > totalHours) ?? null;

  return {
    ...cat,
    total_hours: Math.round(totalHours * 100) / 100,
    progress_percent: Math.round(progressPercent * 100) / 100,
    next_milestone: nextMilestoneDef
      ? {
          hours: nextMilestoneDef.hours,
          label: nextMilestoneDef.label,
          message: nextMilestoneDef.message,
          achieved: false,
        }
      : null,
  };
}

function calculateStreak(dailyRows: { date: string; total_seconds: number }[]): number {
  if (dailyRows.length === 0) return 0;

  // Build a set of dates with activity
  const activeDates = new Set(
    dailyRows
      .filter((r) => r.total_seconds > 0)
      .map((r) => r.date)
  );

  // Count consecutive days from today backwards
  let streak = 0;
  const today = new Date();

  for (let i = 0; i <= 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);

    if (activeDates.has(dateStr)) {
      streak++;
    } else {
      // If today has no activity yet, don't break streak (check yesterday first)
      if (i === 0) continue;
      break;
    }
  }

  return streak;
}

// GET /api/dashboard
router.get('/', async (_req: Request, res: Response) => {
  // Run queries in parallel
  const [categoriesResult, recentSessionsResult, weeklyResult, dailyTotalsResult] =
    await Promise.all([
      query<Category>('SELECT * FROM categories ORDER BY total_seconds DESC'),
      query<Session & { category_name: string }>(
        `SELECT s.*, c.name AS category_name
         FROM sessions s
         JOIN categories c ON c.id = s.category_id
         ORDER BY s.created_at DESC
         LIMIT 5`
      ),
      query<{ weekly_seconds: string }>(
        `SELECT COALESCE(SUM(duration_seconds), 0) AS weekly_seconds
         FROM sessions
         WHERE created_at >= NOW() - INTERVAL '7 days'`
      ),
      query<{ date: string; total_seconds: number }>(
        `SELECT date::text AS date, total_seconds
         FROM daily_totals
         ORDER BY date DESC
         LIMIT 366`
      ),
    ]);

  const categories = categoriesResult.rows.map(computeCategoryFields);

  const totalSeconds = categories.reduce((sum, c) => sum + (c.total_seconds ?? 0), 0);

  const weeklySeconds = parseInt(weeklyResult.rows[0]?.weekly_seconds ?? '0', 10);

  const streakDays = calculateStreak(dailyTotalsResult.rows);

  const stats: DashboardStats = {
    total_seconds: totalSeconds,
    weekly_seconds: weeklySeconds,
    streak_days: streakDays,
    categories,
    recent_sessions: recentSessionsResult.rows,
  };

  res.json(stats);
});

export default router;
