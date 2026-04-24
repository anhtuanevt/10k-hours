import { Router, Request, Response } from 'express';
import { query } from '../db';
import { Subtask } from '../types';

const router = Router();

// POST /api/subtasks
router.post('/', async (req: Request, res: Response) => {
  const { task_id, title } = req.body as { task_id?: string; title?: string };

  if (!task_id) {
    res.status(400).json({ error: 'task_id is required' });
    return;
  }
  if (!title || typeof title !== 'string' || title.trim() === '') {
    res.status(400).json({ error: 'title is required' });
    return;
  }

  // Verify parent task exists
  const taskCheck = await query('SELECT id FROM tasks WHERE id = $1', [task_id]);
  if (taskCheck.rowCount === 0) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  const result = await query<Subtask>(
    'INSERT INTO subtasks (task_id, title) VALUES ($1, $2) RETURNING *',
    [task_id, title.trim()]
  );

  res.status(201).json(result.rows[0]);
});

// PUT /api/subtasks/:id
router.put('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, completed } = req.body as { title?: string; completed?: boolean };

  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim() === '') {
      res.status(400).json({ error: 'title must be a non-empty string' });
      return;
    }
    fields.push(`title = $${idx++}`);
    values.push(title.trim());
  }
  if (completed !== undefined) {
    fields.push(`completed = $${idx++}`);
    values.push(completed);
  }

  if (fields.length === 0) {
    res.status(400).json({ error: 'No fields to update' });
    return;
  }

  values.push(id);
  const result = await query<Subtask>(
    `UPDATE subtasks SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Subtask not found' });
    return;
  }

  res.json(result.rows[0]);
});

// DELETE /api/subtasks/:id
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await query('DELETE FROM subtasks WHERE id = $1 RETURNING id', [id]);

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Subtask not found' });
    return;
  }

  res.status(200).json({ deleted: id });
});

export default router;
