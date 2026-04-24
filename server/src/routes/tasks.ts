import { Router, Request, Response } from 'express';
import { query } from '../db';
import { Task, Subtask } from '../types';

const router = Router();

// GET /api/tasks?categoryId=X
router.get('/', async (req: Request, res: Response) => {
  const { categoryId } = req.query as { categoryId?: string };

  let tasksResult;
  if (categoryId) {
    tasksResult = await query<Task>(
      'SELECT * FROM tasks WHERE category_id = $1 ORDER BY created_at ASC',
      [categoryId]
    );
  } else {
    tasksResult = await query<Task>(
      'SELECT * FROM tasks ORDER BY created_at ASC'
    );
  }

  const tasks = tasksResult.rows;

  if (tasks.length === 0) {
    res.json([]);
    return;
  }

  const taskIds = tasks.map((t) => t.id);
  const subtasksResult = await query<Subtask>(
    'SELECT * FROM subtasks WHERE task_id = ANY($1::uuid[]) ORDER BY created_at ASC',
    [taskIds]
  );

  const subtasksByTaskId = subtasksResult.rows.reduce<Record<string, Subtask[]>>(
    (acc, subtask) => {
      if (!acc[subtask.task_id]) acc[subtask.task_id] = [];
      acc[subtask.task_id].push(subtask);
      return acc;
    },
    {}
  );

  const tasksWithSubtasks = tasks.map((task) => ({
    ...task,
    subtasks: subtasksByTaskId[task.id] || [],
  }));

  res.json(tasksWithSubtasks);
});

// POST /api/tasks
router.post('/', async (req: Request, res: Response) => {
  const { category_id, title } = req.body as { category_id?: string; title?: string };

  if (!category_id) {
    res.status(400).json({ error: 'category_id is required' });
    return;
  }
  if (!title || typeof title !== 'string' || title.trim() === '') {
    res.status(400).json({ error: 'title is required' });
    return;
  }

  const result = await query<Task>(
    `INSERT INTO tasks (category_id, title) VALUES ($1, $2) RETURNING *`,
    [category_id, title.trim()]
  );

  res.status(201).json({ ...result.rows[0], subtasks: [] });
});

// PUT /api/tasks/:id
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
  const result = await query<Task>(
    `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  res.json(result.rows[0]);
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  res.status(200).json({ deleted: id });
});

export default router;
