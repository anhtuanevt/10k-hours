import { Router, Request, Response } from 'express';
import { query } from '../db';
import { Milestone, MILESTONE_DEFINITIONS } from '../types';

const router = Router();

// GET /api/milestones?categoryId=X
router.get('/', async (req: Request, res: Response) => {
  const { category_id: categoryId } = req.query as { category_id?: string };

  if (!categoryId) {
    res.status(400).json({ error: 'category_id query parameter is required' });
    return;
  }

  const result = await query<{ total_seconds: number; name: string }>(
    'SELECT total_seconds, name FROM categories WHERE id = $1',
    [categoryId]
  );

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  const { total_seconds } = result.rows[0];
  const totalHours = total_seconds / 3600;

  const milestones: Milestone[] = MILESTONE_DEFINITIONS.map((def) => ({
    hours: def.hours,
    label: def.label,
    message: def.message,
    achieved: totalHours >= def.hours,
  }));

  res.json(milestones);
});

export default router;
