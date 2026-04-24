import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { usePomodoroStore } from '../store/pomodoroStore';
import {
  getCategories, getTasks, getMilestones, getSessions,
  createTask, updateTask, deleteTask,
  createSubtask, updateSubtask, deleteSubtask,
  saveSession,
} from '../lib/api';
import Modal from '../components/ui/Modal';
import { formatHours } from '../lib/utils';
import type { Category, Task, Subtask, Milestone, Session } from '../types';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProgressRing from '../components/ui/ProgressRing';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { clsx } from 'clsx';

function MilestoneItem({ milestone }: { milestone: Milestone }) {
  return (
    <div
      className={clsx(
        'flex items-center gap-3 p-3 rounded-xl border transition-colors',
        milestone.achieved
          ? 'bg-emerald-50 border-emerald-200'
          : 'bg-slate-50 border-slate-100'
      )}
    >
      <div
        className={clsx(
          'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
          milestone.achieved ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
        )}
      >
        {milestone.achieved ? '✓' : `${milestone.hours}h`}
      </div>
      <div className="flex-1 min-w-0">
        <p className={clsx(
          'text-sm font-semibold',
          milestone.achieved ? 'text-emerald-800' : 'text-slate-600'
        )}>
          {milestone.label}
        </p>
        <p className={clsx('text-xs', milestone.achieved ? 'text-emerald-600' : 'text-slate-400')}>
          {milestone.message}
        </p>
      </div>
      {milestone.achieved && milestone.achieved_at && (
        <p className="text-xs text-emerald-500 flex-shrink-0">
          {new Date(milestone.achieved_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </p>
      )}
    </div>
  );
}

interface SubtaskRowProps {
  subtask: Subtask;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onFocus: () => void;
}

function SubtaskRow({ subtask, onToggle, onDelete, onFocus }: SubtaskRowProps) {
  return (
    <div className="group flex items-center gap-2.5 py-2 pl-10 pr-3 hover:bg-stone-50 rounded-xl transition-colors">
      <div className="w-px h-3.5 bg-stone-200 flex-shrink-0 -ml-4 mr-1" />
      <button
        onClick={() => onToggle(subtask.id, !subtask.completed)}
        className={clsx(
          'w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all',
          subtask.completed
            ? 'bg-primary-500 border-primary-500 text-white'
            : 'border-stone-300 hover:border-primary-400'
        )}
      >
        {subtask.completed && (
          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>
      <span className={clsx('text-xs flex-1 min-w-0 truncate', subtask.completed ? 'line-through text-stone-400' : 'text-stone-600')}>
        {subtask.title}
      </span>
      <button
        onClick={onFocus}
        title="Focus on this"
        className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg flex items-center justify-center text-stone-300 hover:text-primary-600 hover:bg-primary-50 transition-all text-sm"
      >
        🍅
      </button>
      <button
        onClick={() => onDelete(subtask.id)}
        className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-lg flex items-center justify-center text-stone-300 hover:text-red-400 hover:bg-red-50 transition-all"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

interface TaskCardProps {
  task: Task;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (id: string, completed: boolean) => void;
  onDeleteSubtask: (id: string) => void;
  onFocus: (taskId: string) => void;
}

function TaskCard({ task, onToggle, onDelete, onAddSubtask, onToggleSubtask, onDeleteSubtask, onFocus }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showSubtaskInput, setShowSubtaskInput] = useState(false);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const hasSubtasks = task.subtasks.length > 0;

  function handleAddSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!subtaskTitle.trim()) return;
    onAddSubtask(task.id, subtaskTitle.trim());
    setSubtaskTitle('');
    setShowSubtaskInput(false);
  }

  return (
    <div className="bg-stone-50/60 rounded-xl overflow-hidden">
      {/* Task row */}
      <div
        className="group flex items-center gap-3 px-3 py-3 hover:bg-stone-100/70 rounded-xl transition-colors cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(task.id, !task.completed); }}
          className={clsx(
            'flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all',
            task.completed
              ? 'bg-primary-600 border-primary-600 text-white'
              : 'border-stone-300 hover:border-primary-400 bg-white'
          )}
        >
          {task.completed && (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>

        <span className={clsx('flex-1 text-sm font-medium min-w-0 truncate', task.completed ? 'line-through text-stone-400' : 'text-stone-700')}>
          {task.title}
        </span>

        {hasSubtasks && (
          <span className={clsx(
            'flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full',
            expanded ? 'bg-primary-100 text-primary-700' : 'bg-stone-200 text-stone-500'
          )}>
            {doneCount}/{task.subtasks.length}
          </span>
        )}

        {hasSubtasks && (
          <svg className={clsx('flex-shrink-0 w-4 h-4 text-stone-300 transition-transform duration-200', expanded && 'rotate-90')}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        )}

        <button
          onClick={(e) => { e.stopPropagation(); onFocus(task.id); }}
          title="Start Pomodoro"
          className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-stone-300 hover:text-primary-600 hover:bg-primary-50 transition-colors opacity-0 group-hover:opacity-100 text-base"
        >
          🍅
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded(true); setShowSubtaskInput(true); }}
          title="Add subtask"
          className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-stone-300 hover:text-primary-500 hover:bg-primary-50 transition-colors opacity-0 group-hover:opacity-100 font-bold text-sm"
        >
          +
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
          className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-stone-300 hover:text-red-400 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Subtasks collapse */}
      <AnimatePresence initial={false}>
        {expanded && (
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
                subtask={sub}
                onToggle={onToggleSubtask}
                onDelete={onDeleteSubtask}
                onFocus={() => onFocus(task.id)}
              />
            ))}

            {showSubtaskInput ? (
              <form onSubmit={handleAddSubtask} className="flex gap-2 pl-10 pr-3 pb-2 pt-1">
                <input
                  autoFocus
                  type="text"
                  value={subtaskTitle}
                  onChange={(e) => setSubtaskTitle(e.target.value)}
                  placeholder="Subtask name..."
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary-400"
                />
                <Button type="submit" size="sm">Add</Button>
                <button type="button" onClick={() => setShowSubtaskInput(false)} className="text-stone-400 px-1 text-lg leading-none">×</button>
              </form>
            ) : (
              <button
                onClick={() => setShowSubtaskInput(true)}
                className="flex items-center gap-2 pl-10 pr-3 py-2 text-xs text-stone-400 hover:text-primary-600 transition-colors w-full"
              >
                <span className="text-base leading-none">+</span>
                <span>Add subtask</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function CategoryDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { setSelectedCategory, setSelectedTask } = usePomodoroStore();

  function openPomodoro(taskId: string) {
    if (!id) return;
    setSelectedCategory(id);
    setSelectedTask(taskId);
    navigate('/pomodoro');
  }
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showLogModal, setShowLogModal] = useState(false);
  const [logHours, setLogHours] = useState('0');
  const [logMinutes, setLogMinutes] = useState('0');
  const [logNotes, setLogNotes] = useState('');

  const logSessionMutation = useMutation({
    mutationFn: saveSession,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['milestones', id] });
      qc.invalidateQueries({ queryKey: ['sessions', id] });
      setShowLogModal(false);
      setLogHours('0');
      setLogMinutes('0');
      setLogNotes('');
      showToast('Session logged!', 'success');
    },
    onError: () => showToast('Failed to log session', 'error'),
  });

  function handleLogSession(e: React.FormEvent) {
    e.preventDefault();
    const duration = parseInt(logHours || '0') * 3600 + parseInt(logMinutes || '0') * 60;
    if (duration <= 0 || !id) return;
    logSessionMutation.mutate({
      category_id: id,
      duration_seconds: duration,
      notes: logNotes.trim() || undefined,
    });
  }

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const category = categories.find((c) => c.id === id);

  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ['tasks', id],
    queryFn: () => getTasks(id!),
    enabled: !!id,
  });

  const { data: milestones = [] } = useQuery<Milestone[]>({
    queryKey: ['milestones', id],
    queryFn: () => getMilestones(id!),
    enabled: !!id,
  });

  const { data: sessions = [] } = useQuery<Session[]>({
    queryKey: ['sessions', id],
    queryFn: () => getSessions(id!),
    enabled: !!id,
  });

  const createTaskMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks', id] });
      setNewTaskTitle('');
    },
    onError: () => showToast('Failed to create task', 'error'),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, data }: { taskId: string; data: Partial<Task> }) =>
      updateTask(taskId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', id] }),
    onError: () => showToast('Failed to update task', 'error'),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', id] }),
    onError: () => showToast('Failed to delete task', 'error'),
  });

  const createSubtaskMutation = useMutation({
    mutationFn: createSubtask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', id] }),
    onError: () => showToast('Failed to create subtask', 'error'),
  });

  const updateSubtaskMutation = useMutation({
    mutationFn: ({ subtaskId, data }: { subtaskId: string; data: Partial<Subtask> }) =>
      updateSubtask(subtaskId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', id] }),
    onError: () => showToast('Failed to update subtask', 'error'),
  });

  const deleteSubtaskMutation = useMutation({
    mutationFn: deleteSubtask,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', id] }),
    onError: () => showToast('Failed to delete subtask', 'error'),
  });

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim() || !id) return;
    createTaskMutation.mutate({ category_id: id, title: newTaskTitle.trim() });
  }

  const completedTasks = tasks.filter((t) => t.completed).length;

  if (!category && categories.length > 0) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Category not found</p>
        <Button className="mt-4" onClick={() => navigate('/categories')}>Back to Categories</Button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Back */}
      <Link
        to="/categories"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back to Categories
      </Link>

      {/* Header Card */}
      {category ? (
        <Card dark className="flex items-center gap-6 rounded-2xl">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
            style={{ backgroundColor: category.color + '30' }}
          >
            {category.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white">{category.name}</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {formatHours(category.total_seconds)} logged · {tasks.length} tasks
            </p>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100, category.progress_percent)}%`,
                    backgroundColor: category.color,
                  }}
                />
              </div>
              <span className="text-sm font-semibold text-white/80">
                {Math.round(category.progress_percent)}%
              </span>
            </div>
          </div>
          <ProgressRing
            percent={category.progress_percent}
            size={90}
            strokeWidth={7}
            color={category.color}
            label={`${Math.round(category.progress_percent)}%`}
            dark
          />
        </Card>
      ) : (
        <Skeleton variant="card" className="h-36" />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Milestones */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-800">Milestones</h2>
          {milestones.length === 0 ? (
            <Card className="text-center py-6">
              <p className="text-slate-400 text-sm">Log time to unlock milestones</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {milestones.map((m) => (
                <MilestoneItem key={m.hours} milestone={m} />
              ))}
            </div>
          )}
        </div>

        {/* Tasks */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              Tasks
              {tasks.length > 0 && (
                <span className="ml-2 text-sm font-normal text-slate-400">
                  {completedTasks}/{tasks.length} done
                </span>
              )}
            </h2>
            <Button size="sm" variant="ghost" onClick={() => setShowLogModal(true)}>
              Log Time
            </Button>
          </div>

          {/* Add task form */}
          <form onSubmit={handleAddTask} className="flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a new task..."
              className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            <Button type="submit" loading={createTaskMutation.isPending}>
              Add
            </Button>
          </form>

          {tasksLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : tasks.length === 0 ? (
            <Card className="text-center py-10">
              <p className="text-slate-400 text-sm">No tasks yet. Add your first task above.</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggle={(taskId, completed) =>
                    updateTaskMutation.mutate({ taskId, data: { completed } })
                  }
                  onDelete={(taskId) => deleteTaskMutation.mutate(taskId)}
                  onAddSubtask={(taskId, title) =>
                    createSubtaskMutation.mutate({ task_id: taskId, title })
                  }
                  onToggleSubtask={(subtaskId, completed) =>
                    updateSubtaskMutation.mutate({ subtaskId, data: { completed } })
                  }
                  onDeleteSubtask={(subtaskId) => deleteSubtaskMutation.mutate(subtaskId)}
                  onFocus={openPomodoro}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {sessions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-800">Recent Sessions</h2>
          <div className="space-y-2">
            {sessions.slice(0, 10).map((session) => (
              <div key={session.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-700">{formatHours(session.duration_seconds)}</p>
                  {session.task_title && (
                    <p className="text-xs text-slate-400">{session.task_title}</p>
                  )}
                  {session.notes && (
                    <p className="text-xs text-slate-500 mt-0.5">{session.notes}</p>
                  )}
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(session.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal isOpen={showLogModal} onClose={() => setShowLogModal(false)} title="Log Time">
        <form onSubmit={handleLogSession} className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-600 mb-1">Hours</label>
              <input
                type="number"
                min="0"
                max="24"
                value={logHours}
                onChange={(e) => setLogHours(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-600 mb-1">Minutes</label>
              <input
                type="number"
                min="0"
                max="59"
                value={logMinutes}
                onChange={(e) => setLogMinutes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Notes (optional)</label>
            <textarea
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="What did you work on?"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="submit" loading={logSessionMutation.isPending} className="flex-1">
              Save
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowLogModal(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
