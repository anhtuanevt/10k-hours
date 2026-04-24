import { pool } from './index';
import dotenv from 'dotenv';

dotenv.config();

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const categories = [
      { name: 'Programming', color: '#6366f1', icon: '💻', total_seconds: 125 * 3600 },
      { name: 'Guitar', color: '#10b981', icon: '🎸', total_seconds: 85 * 3600 },
      { name: 'Spanish', color: '#f59e0b', icon: '🇪🇸', total_seconds: 45 * 3600 },
      { name: 'Design', color: '#ec4899', icon: '🎨', total_seconds: 30 * 3600 },
    ];

    const categoryIds: string[] = [];

    for (const cat of categories) {
      const result = await client.query(
        'INSERT INTO categories (name, color, icon, total_seconds) VALUES ($1, $2, $3, $4) RETURNING id',
        [cat.name, cat.color, cat.icon, cat.total_seconds]
      );
      categoryIds.push(result.rows[0].id);
    }

    const tasks = [
      { categoryIdx: 0, title: 'Learn TypeScript generics' },
      { categoryIdx: 0, title: 'Build REST API with Express' },
      { categoryIdx: 0, title: 'Master React hooks' },
      { categoryIdx: 1, title: 'Practice barre chords' },
      { categoryIdx: 1, title: 'Learn fingerpicking patterns' },
      { categoryIdx: 2, title: 'Complete Duolingo tree' },
      { categoryIdx: 2, title: 'Watch Spanish Netflix shows' },
      { categoryIdx: 3, title: 'Learn Figma shortcuts' },
    ];

    const taskIds: string[] = [];

    for (const task of tasks) {
      const result = await client.query(
        'INSERT INTO tasks (category_id, title, completed) VALUES ($1, $2, $3) RETURNING id',
        [categoryIds[task.categoryIdx], task.title, Math.random() > 0.6]
      );
      taskIds.push(result.rows[0].id);
    }

    const subtasks = [
      { taskIdx: 0, title: 'Read TypeScript docs' },
      { taskIdx: 0, title: 'Watch tutorial video' },
      { taskIdx: 0, title: 'Practice with exercises' },
      { taskIdx: 1, title: 'Setup Express project' },
      { taskIdx: 1, title: 'Create CRUD endpoints' },
      { taskIdx: 4, title: 'Learn Travis picking' },
      { taskIdx: 4, title: 'Practice "Dust in the Wind"' },
    ];

    for (const subtask of subtasks) {
      await client.query(
        'INSERT INTO subtasks (task_id, title, completed) VALUES ($1, $2, $3)',
        [taskIds[subtask.taskIdx], subtask.title, Math.random() > 0.5]
      );
    }

    const sessionNotes = [
      'Great progress on generics!',
      'Finally understood mapped types',
      'API is working!',
      'Barre chords getting easier',
      'Practiced for 2 hours straight',
      'Watched Money Heist in Spanish',
      'Learned 50 new words',
      null,
      'Figma is so powerful',
      'Completed React tutorial',
    ];

    for (let i = 0; i < 50; i++) {
      const catIdx = Math.floor(Math.random() * categoryIds.length);
      const taskIdx = Math.random() > 0.5 ? Math.floor(Math.random() * taskIds.length) : -1;
      const duration = Math.floor(Math.random() * 7200) + 600;
      const daysAgo = Math.floor(Math.random() * 30);
      const note = sessionNotes[Math.floor(Math.random() * sessionNotes.length)];

      await client.query(
        `INSERT INTO sessions (category_id, task_id, duration_seconds, notes, created_at)
         VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::INTERVAL)`,
        [categoryIds[catIdx], taskIdx >= 0 ? taskIds[taskIdx] : null, duration, note, daysAgo]
      );
    }

    for (let i = 0; i < 90; i++) {
      const totalSeconds = Math.floor(Math.random() * 14400);
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().slice(0, 10);

      await client.query(
        'INSERT INTO daily_totals (date, total_seconds) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [dateStr, totalSeconds]
      );
    }

    await client.query('COMMIT');
    console.log('Seed data inserted successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .then(() => {
    console.log('Seeding completed.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
