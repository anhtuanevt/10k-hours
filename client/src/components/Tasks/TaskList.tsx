import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  createSubtask,
  updateSubtask,
} from '../../lib/api';
import TaskItem from './TaskItem';
import Skeleton from '../ui/Skeleton';
import type { Task } from '../../types';

type FilterType = 'all' | 'pending' | 'done';

interface TaskListProps {
  categoryId: string;
}

const TaskList: React.FC<TaskListProps> = ({ categoryId }) => {
  const queryClient = useQueryClient();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');

  // ── Fetch tasks ────────────────────────────────────────────────────
  const { data: tasks = [], isLoading, isError } = useQuery<Task[]>({
    queryKey: ['tasks', categoryId],
    queryFn: () => getTasks(categoryId),
    staleTime: 10_000,
  });

  const invalidateTasks = () => queryClient.invalidateQueries({ queryKey: ['tasks', categoryId] });

  // ── Create task ────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (title: string) => createTask({ category_id: categoryId, title }),
    onSuccess: invalidateTasks,
  });

  // ── Update task ────────────────────────────────────────────────────
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<{ title: string; completed: boolean }> }) =>
      updateTask(id, data),
    onSuccess: invalidateTasks,
  });

  // ── Delete task ────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: deleteTask,
    onMutate: async (id) => {
      // Optimistic removal
      await queryClient.cancelQueries({ queryKey: ['tasks', categoryId] });
      const prev = queryClient.getQueryData<Task[]>(['tasks', categoryId]);
      queryClient.setQueryData<Task[]>(['tasks', categoryId], (old) =>
        (old ?? []).filter((t) => t.id !== id)
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['tasks', categoryId], ctx.prev);
    },
    onSettled: invalidateTasks,
  });

  // ── Add subtask ────────────────────────────────────────────────────
  const addSubtaskMutation = useMutation({
    mutationFn: ({ taskId, title }: { taskId: string; title: string }) =>
      createSubtask({ task_id: taskId, title }),
    onSuccess: invalidateTasks,
  });

  // ── Update subtask ─────────────────────────────────────────────────
  const updateSubtaskMutation = useMutation({
    mutationFn: ({ subtaskId, data }: { subtaskId: string; data: Partial<{ title: string; completed: boolean }> }) =>
      updateSubtask(subtaskId, data),
    onSuccess: invalidateTasks,
  });

  // ── Handlers ────────────────────────────────────────────────────────
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    createMutation.mutate(title);
    setNewTaskTitle('');
  };

  const handleUpdate = (id: string, data: Partial<{ title: string; completed: boolean }>) => {
    updateMutation.mutate({ id, data });
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleAddSubtask = (taskId: string, title: string) => {
    addSubtaskMutation.mutate({ taskId, title });
  };

  const handleUpdateSubtask = (
    subtaskId: string,
    data: Partial<{ completed: boolean; title: string }>
  ) => {
    updateSubtaskMutation.mutate({ subtaskId, data });
  };

  // ── Filter ─────────────────────────────────────────────────────────
  const filtered = tasks.filter((t) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'done') return t.completed;
    return true;
  });

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const doneCount = tasks.filter((t) => t.completed).length;

  // ── Render ──────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-700">Tasks</h3>
        <span className="text-xs text-slate-400">
          {pendingCount} pending · {doneCount} done
        </span>
      </div>

      {/* Add task form */}
      <form onSubmit={handleAddTask} className="mb-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add a new task…"
            className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
          />
          <button
            type="submit"
            disabled={!newTaskTitle.trim() || createMutation.isPending}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {createMutation.isPending ? '…' : 'Add'}
          </button>
        </div>
      </form>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 bg-slate-100 rounded-lg p-1">
        {(['all', 'pending', 'done'] as FilterType[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex-1 text-xs py-1.5 rounded-md font-medium capitalize transition-colors ${
              filter === f
                ? 'bg-white text-slate-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Task list */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="text" className="h-8" />
          ))}
        </div>
      ) : isError ? (
        <div className="text-center py-6 text-slate-400 text-sm">
          Could not load tasks.
        </div>
      ) : filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-8 text-slate-400 text-sm"
        >
          {tasks.length === 0
            ? 'No tasks yet — add one to get started'
            : `No ${filter} tasks`}
        </motion.div>
      ) : (
        <AnimatePresence initial={false}>
          <div className="space-y-0.5">
            {filtered.map((task) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10, height: 0 }}
                transition={{ duration: 0.18 }}
              >
                <TaskItem
                  task={task}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                  onAddSubtask={handleAddSubtask}
                  onUpdateSubtask={handleUpdateSubtask}
                />
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default TaskList;
