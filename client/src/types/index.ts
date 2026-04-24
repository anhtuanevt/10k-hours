// Re-export all types from the root types.ts so components using
// ../../types/index.ts get the same canonical interface.
export type { Category, Task, Subtask, Session, DashboardStats, HeatmapDay, Milestone } from '../types';
