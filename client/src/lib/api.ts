import axios from 'axios';
import type { Category, Task, Subtask, Session, HeatmapDay, DashboardStats, Milestone } from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Categories
export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories');
  return data;
}

export async function createCategory(data: {
  name: string;
  color: string;
  icon: string;
}): Promise<Category> {
  const { data: result } = await api.post<Category>('/categories', data);
  return result;
}

export async function updateCategory(
  id: string,
  data: Partial<{ name: string; color: string; icon: string }>
): Promise<Category> {
  const { data: result } = await api.put<Category>(`/categories/${id}`, data);
  return result;
}

export async function deleteCategory(id: string): Promise<void> {
  await api.delete(`/categories/${id}`);
}

// Tasks
export async function getTasks(categoryId: string): Promise<Task[]> {
  const { data } = await api.get<Task[]>(`/tasks?category_id=${categoryId}`);
  return data;
}

export async function createTask(data: {
  category_id: string;
  title: string;
}): Promise<Task> {
  const { data: result } = await api.post<Task>('/tasks', data);
  return result;
}

export async function updateTask(
  id: string,
  data: Partial<{ title: string; completed: boolean }>
): Promise<Task> {
  const { data: result } = await api.put<Task>(`/tasks/${id}`, data);
  return result;
}

export async function deleteTask(id: string): Promise<void> {
  await api.delete(`/tasks/${id}`);
}

// Subtasks
export async function createSubtask(data: {
  task_id: string;
  title: string;
}): Promise<Subtask> {
  const { data: result } = await api.post<Subtask>('/subtasks', data);
  return result;
}

export async function updateSubtask(
  id: string,
  data: Partial<{ title: string; completed: boolean }>
): Promise<Subtask> {
  const { data: result } = await api.put<Subtask>(`/subtasks/${id}`, data);
  return result;
}

export async function deleteSubtask(id: string): Promise<void> {
  await api.delete(`/subtasks/${id}`);
}

// Sessions
export async function saveSession(data: {
  category_id: string;
  task_id?: string;
  duration_seconds: number;
  notes?: string;
}): Promise<Session> {
  const { data: result } = await api.post<Session>('/sessions', data);
  return result;
}

export async function getSessions(categoryId: string): Promise<Session[]> {
  const { data } = await api.get<Session[]>(`/sessions?category_id=${categoryId}`);
  return data;
}

// Heatmap
export async function getHeatmap(): Promise<HeatmapDay[]> {
  const { data } = await api.get<HeatmapDay[]>('/sessions/heatmap');
  return data;
}

// Dashboard
export async function getDashboard(): Promise<DashboardStats> {
  const { data } = await api.get<DashboardStats>('/dashboard');
  return data;
}

// Milestones
export async function getMilestones(categoryId: string): Promise<Milestone[]> {
  const { data } = await api.get<Milestone[]>(`/milestones?category_id=${categoryId}`);
  return data;
}

export default api;
