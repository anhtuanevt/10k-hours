import { Router, Request, Response } from 'express';
import { query } from '../db';
import { Category, MILESTONE_DEFINITIONS } from '../types';

const router = Router();

function computeCategoryFields(cat: Category): Category {
  const totalHours = cat.total_seconds / 3600;
  const progressPercent = Math.min((totalHours / 1000) * 100, 100);

  // Find next unachieved milestone
  const nextMilestone = MILESTONE_DEFINITIONS.find((m) => m.hours > totalHours) ?? null;

  return {
    ...cat,
    total_hours: Math.round(totalHours * 100) / 100,
    progress_percent: Math.round(progressPercent * 100) / 100,
    next_milestone: nextMilestone
      ? {
          hours: nextMilestone.hours,
          label: nextMilestone.label,
          message: nextMilestone.message,
          achieved: false,
        }
      : null,
  };
}

// GET /api/categories
router.get('/', async (_req: Request, res: Response) => {
  const result = await query<Category>(
    'SELECT * FROM categories ORDER BY created_at ASC'
  );
  const categories = result.rows.map(computeCategoryFields);
  res.json(categories);
});

// POST /api/categories
router.post('/', async (req: Request, res: Response) => {
  const { name, color = '#6366f1', icon = '📚' } = req.body as {
    name?: string;
    color?: string;
    icon?: string;
  };

  if (!name || typeof name !== 'string' || name.trim() === '') {
    res.status(400).json({ error: 'name is required' });
    return;
  }

  const result = await query<Category>(
    `INSERT INTO categories (name, color, icon)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [name.trim(), color, icon]
  );

  const category = computeCategoryFields(result.rows[0]);
  res.status(201).json(category);
});

// PUT /api/categories/:id
router.put('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, color, icon } = req.body as {
    name?: string;
    color?: string;
    icon?: string;
  };

  // Build dynamic update fields
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim() === '') {
      res.status(400).json({ error: 'name must be a non-empty string' });
      return;
    }
    fields.push(`name = $${idx++}`);
    values.push(name.trim());
  }
  if (color !== undefined) {
    fields.push(`color = $${idx++}`);
    values.push(color);
  }
  if (icon !== undefined) {
    fields.push(`icon = $${idx++}`);
    values.push(icon);
  }

  if (fields.length === 0) {
    res.status(400).json({ error: 'No fields to update' });
    return;
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await query<Category>(
    `UPDATE categories SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  const category = computeCategoryFields(result.rows[0]);
  res.json(category);
});

// DELETE /api/categories/:id
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await query(
    'DELETE FROM categories WHERE id = $1 RETURNING id',
    [id]
  );

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }

  res.status(200).json({ deleted: id });
});

export default router;
