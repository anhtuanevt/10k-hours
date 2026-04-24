export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  total_seconds: number;
  created_at: string;
  updated_at: string;
  // Computed fields
  total_hours?: number;
  progress_percent?: number;
  next_milestone?: Milestone | null;
}

export interface Task {
  id: string;
  category_id: string;
  title: string;
  completed: boolean;
  created_at: string;
  subtasks?: Subtask[];
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

export interface Session {
  id: string;
  category_id: string;
  task_id: string | null;
  duration_seconds: number;
  notes: string | null;
  created_at: string;
  // Joined field
  category_name?: string;
}

export interface DailyTotal {
  id: string;
  date: string;
  total_seconds: number;
}

export interface HeatmapDay {
  date: string;
  total_seconds: number;
}

export interface DashboardStats {
  total_seconds: number;
  weekly_seconds: number;
  streak_days: number;
  categories: Category[];
  recent_sessions: Session[];
}

export interface Milestone {
  hours: number;
  label: string;
  message: string;
  achieved: boolean;
  achieved_at?: string;
}

export interface MilestoneDefinition {
  hours: number;
  label: string;
  message: string;
}

export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  { hours: 10, label: "First Steps", message: "You've taken your first real steps. Keep going!" },
  { hours: 50, label: "Building Habit", message: "50 hours in — you're building a real habit!" },
  { hours: 100, label: "Committed", message: "100 hours! You're officially committed to this craft." },
  { hours: 250, label: "Quarter Way", message: "A quarter of the way to 1000 hours. Incredible!" },
  { hours: 500, label: "Halfway There", message: "500 hours — halfway to mastery. You're unstoppable!" },
  { hours: 1000, label: "Mastery", message: "1000 HOURS! You've achieved mastery. Legend status." },
  { hours: 2500, label: "Expert", message: "2500 hours — you're an expert now." },
  { hours: 5000, label: "Master", message: "5000 hours. You've mastered this at a deep level." },
  { hours: 10000, label: "World Class", message: "10,000 hours. World-class level achieved!" },
];
