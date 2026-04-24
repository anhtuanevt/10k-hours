export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  total_seconds: number;
  total_hours: number;
  progress_percent: number;
  created_at: string;
}

export interface Task {
  id: string;
  category_id: string;
  title: string;
  completed: boolean;
  subtasks: Subtask[];
  created_at: string;
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  completed: boolean;
}

export interface Session {
  id: string;
  category_id: string;
  task_id?: string;
  duration_seconds: number;
  notes?: string;
  created_at: string;
  task_title?: string;
}

export interface DashboardStats {
  total_seconds: number;
  weekly_seconds: number;
  streak_days: number;
  categories: Category[];
  recent_sessions: (Session & { category_name: string })[];
}

export interface HeatmapDay {
  date: string;
  total_seconds: number;
}

export interface Milestone {
  hours: number;
  label: string;
  message: string;
  achieved: boolean;
  achieved_at?: string;
}
