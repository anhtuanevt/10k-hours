import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  getCategories, getTasks,
  createTask, updateTask, deleteTask,
  createSubtask, updateSubtask, deleteSubtask,
} from '../lib/api';
import type { Category, Task, Subtask } from '../types';
import Button from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { usePomodoroStore } from '../store/pomodoroStore';
import { clsx } from 'clsx';

// ── Focus button ──────────────────────────────────────────────────────────
function FocusButton({ onClick }: { onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onClick}
      title="Start Pomodoro for this task"
      className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-stone-300 hover:text-primary-600 hover:bg-primary-50 transition-colors opacity-0 group-hover:opacity-100"
    >
      <span className="text-base leading-none">🍅</span>
    </button>
  );
}

// ── Single task row ───────────────────────────────────────────────────────
interface TaskRowProps {
  task: Task;
  categoryId: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleComplete: () => void;
  onDelete: () => void;
  onFocus: (e: React.MouseEvent) => void;
  children?: React.ReactNode;
}

function TaskRow({
  task, expanded, onToggleExpand, onToggleComplete, onDelete, onFocus, children,
}: TaskRowProps) {
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const hasSubtasks = task.subtasks.length > 0;

  return (
    <div>
      <div
        className="group flex items-center gap-3 px-4 py-3 hover:bg-stone-50 rounded-xl transition-colors cursor-pointer"
        onClick={onToggleExpand}
      >
        {/* Checkbox */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleComplete(); }}
          className={clsx(
            'flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all',
            task.completed
              ? 'bg-primary-600 border-primary-600 text-white'
              : 'border-stone-300 hover:border-primary-400 bg-white'
          )}
          aria-label="Toggle complete"
        >
          {task.completed && (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>

        {/* Title */}
        <span className={clsx(
          'flex-1 text-sm font-medium min-w-0 truncate',
          task.completed ? 'line-through text-stone-400' : 'text-stone-700'
        )}>
          {task.title}
        </span>

        {/* Subtask badge */}
        {hasSubtasks && (
          <span className={clsx(
            'flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full',
            expanded ? 'bg-primary-100 text-primary-700' : 'bg-stone-100 text-stone-500'
          )}>
            {doneCount}/{task.subtasks.length}
          </span>
        )}

        {/* Expand chevron */}
        {hasSubtasks && (
          <svg
            className={clsx(
              'flex-shrink-0 w-4 h-4 text-stone-300 transition-transform duration-200',
              expanded && 'rotate-90'
            )}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        )}

        {/* Actions */}
        <FocusButton onClick={(e) => { e.stopPropagation(); onFocus(e); }} />
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-stone-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Subtask expand panel */}
      <AnimatePresence initial={false}>
        {expanded && children}
      </AnimatePresence>
    </div>
  );
}

// ── Subtask row ───────────────────────────────────────────────────────────
interface SubtaskRowProps {
  sub: Subtask;
  categoryId: string;
  taskId: string;
  onToggle: () => void;
  onDelete: () => void;
  onFocus: (e: React.MouseEvent) => void;
}

function SubtaskRow({ sub, onToggle, onDelete, onFocus }: SubtaskRowProps) {
  return (
    <div className="group flex items-center gap-3 pl-12 pr-4 py-2 hover:bg-stone-50 rounded-xl transition-colors">
      <div className="w-px h-4 bg-stone-200 flex-shrink-0 -ml-5 mr-2" />
      <button
        onClick={onToggle}
        className={clsx(
          'flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all',
          sub.completed
            ? 'bg-primary-500 border-primary-500 text-white'
            : 'border-stone-300 hover:border-primary-400 bg-white'
        )}
      >
        {sub.completed && (
          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <span className={clsx(
        'flex-1 text-xs min-w-0 truncate',
        sub.completed ? 'line-through text-stone-400' : 'text-stone-600'
      )}>
        {sub.title}
      </span>

      <FocusButton onClick={(e) => { e.stopPropagation(); onFocus(e); }} />
      <button
        onClick={onDelete}
        className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-stone-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ── Category task group ───────────────────────────────────────────────────
function CategoryTaskGroup({ category }: { category: Category }) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { setSelectedCategory, setSelectedTask } = usePomodoroStore();

  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [addSubtaskFor, setAddSubtaskFor] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['tasks', category.id],
    queryFn: () => getTasks(category.id),
  });

  const createTaskMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks', category.id] }); setNewTaskTitle(''); },
    onError: () => showToast('Failed to create task', 'error'),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Task> }) => updateTask(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', category.id] }),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', category.id] }),
  });

  const createSubtaskMutation = useMutation({
    mutationFn: createSubtask,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks', category.id] }); setNewSubtaskTitle(''); setAddSubtaskFor(null); },
    onError: () => showToast('Failed to create subtask', 'error'),
  });

  const updateSubtaskMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Subtask> }) => updateSubtask(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', category.id] }),
  });

  const deleteSubtaskMutation = useMutation({
    mutationFn: deleteSubtask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', category.id] }),
  });

  function toggleExpand(taskId: string) {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }

  function openPomodoro(taskId: string) {
    setSelectedCategory(category.id);
    setSelectedTask(taskId);
    navigate('/pomodoro');
  }

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    createTaskMutation.mutate({ category_id: category.id, title: newTaskTitle.trim() });
  }

  function handleAddSubtask(e: React.FormEvent, taskId: string) {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    createSubtaskMutation.mutate({ task_id: taskId, title: newSubtaskTitle.trim() });
  }

  const completed = tasks.filter((t) => t.completed).length;

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-[0_2px_16px_rgba(0,0,0,0.06),_0_1px_4px_rgba(0,0,0,0.04)]">
      {/* Colored top accent */}
      <div className="h-1 w-full" style={{ backgroundColor: category.color }} />

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-stone-50">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
          style={{ backgroundColor: category.color + '18' }}
        >
          {category.icon}
        </div>
        <div className="flex-1 min-w-0">
          <Link
            to={`/categories/${category.id}`}
            className="font-bold text-stone-800 hover:text-primary-600 transition-colors text-sm"
          >
            {category.name}
          </Link>
          {tasks.length > 0 && (
            <p className="text-xs text-stone-400 mt-0.5">{completed}/{tasks.length} completed</p>
          )}
        </div>
        {tasks.length > 0 && (
          <div
            className="text-xs font-bold px-2.5 py-1 rounded-full text-white flex-shrink-0"
            style={{ backgroundColor: category.color }}
          >
            {Math.round((completed / tasks.length) * 100)}%
          </div>
        )}
      </div>

      {/* Tasks */}
      <div className="px-2 py-2">
        {isLoading ? (
          <div className="space-y-1 px-2 py-1">
            {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-10" />)}
          </div>
        ) : tasks.length === 0 ? (
          <p className="text-xs text-stone-400 text-center py-4">No tasks yet — add one below</p>
        ) : (
          <div>
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                categoryId={category.id}
                expanded={expandedTasks.has(task.id)}
                onToggleExpand={() => toggleExpand(task.id)}
                onToggleComplete={() => updateTaskMutation.mutate({ id: task.id, data: { completed: !task.completed } })}
                onDelete={() => deleteTaskMutation.mutate(task.id)}
                onFocus={() => openPomodoro(task.id)}
              >
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  {task.subtasks.map((sub) => (
                    <SubtaskRow
                      key={sub.id}
                      sub={sub}
                      categoryId={category.id}
                      taskId={task.id}
                      onToggle={() => updateSubtaskMutation.mutate({ id: sub.id, data: { completed: !sub.completed } })}
                      onDelete={() => deleteSubtaskMutation.mutate(sub.id)}
                      onFocus={() => openPomodoro(task.id)}
                    />
                  ))}

                  {/* Add subtask row */}
                  {addSubtaskFor === task.id ? (
                    <form
                      onSubmit={(e) => handleAddSubtask(e, task.id)}
                      className="flex gap-2 pl-12 pr-4 pb-2 pt-1"
                    >
                      <input
                        autoFocus
                        type="text"
                        value={newSubtaskTitle}
                        onChange={(e) => setNewSubtaskTitle(e.target.value)}
                        placeholder="Subtask name..."
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white"
                      />
                      <Button type="submit" size="sm" loading={createSubtaskMutation.isPending}>Add</Button>
                      <button
                        type="button"
                        onClick={() => setAddSubtaskFor(null)}
                        className="text-stone-400 hover:text-stone-600 text-lg leading-none px-1"
                      >×</button>
                    </form>
                  ) : (
                    <button
                      onClick={() => { setAddSubtaskFor(task.id); setNewSubtaskTitle(''); }}
                      className="flex items-center gap-2 pl-12 pr-4 py-2 text-xs text-stone-400 hover:text-primary-600 transition-colors w-full"
                    >
                      <span className="text-base leading-none">+</span>
                      <span>Add subtask</span>
                    </button>
                  )}
                </motion.div>
              </TaskRow>
            ))}
          </div>
        )}

        {/* Add task input */}
        <form onSubmit={handleAddTask} className="flex gap-2 px-2 pt-2 pb-1">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add a task..."
            className="flex-1 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white transition-colors placeholder:text-stone-300"
          />
          <Button type="submit" size="sm" loading={createTaskMutation.isPending}>
            Add
          </Button>
        </form>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function Tasks() {
  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-stone-900">Tasks</h1>
        <p className="text-stone-400 text-sm mt-1 font-medium">
          Click a task to expand subtasks · 🍅 to start Pomodoro
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} variant="card" className="h-48" />)}
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white rounded-2xl text-center py-16 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-stone-700 font-bold">No skills yet</p>
          <p className="text-stone-400 text-sm mt-1">Create skills first to add tasks</p>
          <Link to="/categories">
            <Button className="mt-4 rounded-full px-6">Go to Skills</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map((category) => (
            <CategoryTaskGroup key={category.id} category={category} />
          ))}
        </div>
      )}
    </motion.div>
  );
}
