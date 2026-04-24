import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import categoriesRouter from './routes/categories';
import tasksRouter from './routes/tasks';
import subtasksRouter from './routes/subtasks';
import sessionsRouter from './routes/sessions';
import dashboardRouter from './routes/dashboard';
import milestonesRouter from './routes/milestones';
import { errorHandler, notFound } from './middleware/error';

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.VERCEL
      ? true
      : (process.env.CORS_ORIGIN || 'http://localhost:5173'),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/categories', categoriesRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/subtasks', subtasksRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/milestones', milestonesRouter);

// 404 handler (must be after routes)
app.use(notFound);

// Error handler (must be last)
app.use(errorHandler);

const PORT = parseInt(process.env.PORT || '3001', 10);

// Only start server when run directly (not during tests)
if (require.main === module) {
  (async () => {
    try {
      const { migrate } = await import('./db/migrate');
      await migrate();
      console.log('Migration complete.');
    } catch (err) {
      console.error('Migration error (continuing anyway):', err);
    }

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })();
}

export { app };
export default app;
