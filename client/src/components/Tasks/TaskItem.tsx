import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Task, Subtask } from '../../types';

interface TaskItemProps {
  task: Task;
  onUpdate: (id: string, data: Partial<{ title: string; completed: boolean }>) => void;
  onDelete: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onUpdateSubtask: (subtaskId: string, data: Partial<{ completed: boolean; title: string }>) => void;
}

const TrashIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4h6v2" />
  </svg>
);

const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onUpdate,
  onDelete,
  onAddSubtask,
  onUpdateSubtask,
}) => {
  const [showSubtasks, setShowSubtasks] = useState(true);
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [hovered, setHovered] = useState(false);
  const subtaskInputRef = useRef<HTMLInputElement>(null);

  const subtasks: Subtask[] = task.subtasks ?? [];

  useEffect(() => {
    if (addingSubtask && subtaskInputRef.current) {
      subtaskInputRef.current.focus();
    }
  }, [addingSubtask]);

  const handleToggle = () => {
    onUpdate(task.id, { completed: !task.completed });
  };

  const handleSubtaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = subtaskInput.trim();
    if (!title) return;
    onAddSubtask(task.id, title);
    setSubtaskInput('');
    setAddingSubtask(false);
  };

  const handleSubtaskKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setAddingSubtask(false);
      setSubtaskInput('');
    }
  };

  return (
    <div
      className="group"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Main task row */}
      <div className="flex items-center gap-3 py-2 px-1 rounded-lg hover:bg-slate-50 transition-colors">
        {/* Checkbox */}
        <button
          onClick={handleToggle}
          className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
            task.completed
              ? 'bg-indigo-600 border-indigo-600'
              : 'border-slate-300 hover:border-indigo-400'
          }`}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {task.completed && (
            <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
              <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          )}
        </button>

        {/* Title */}
        <span
          className={`flex-1 text-sm select-none ${
            task.completed
              ? 'line-through text-slate-400'
              : 'text-slate-700'
          }`}
        >
          {task.title}
        </span>

        {/* Subtask toggle (if has subtasks) */}
        {subtasks.length > 0 && (
          <button
            onClick={() => setShowSubtasks((v) => !v)}
            className="text-xs text-slate-400 hover:text-slate-600 font-medium transition-colors px-1.5 py-0.5 rounded hover:bg-slate-100"
          >
            {showSubtasks ? '▲' : `▼ ${subtasks.length}`}
          </button>
        )}

        {/* Actions (visible on hover) */}
        <div
          className={`flex items-center gap-1 transition-opacity ${
            hovered ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <button
            onClick={() => setAddingSubtask(true)}
            className="text-xs text-indigo-500 hover:text-indigo-700 px-1.5 py-0.5 rounded hover:bg-indigo-50 transition-colors font-medium"
            title="Add subtask"
          >
            + sub
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-1 text-slate-300 hover:text-red-500 transition-colors rounded hover:bg-red-50"
            title="Delete task"
            aria-label="Delete task"
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      {/* Subtasks */}
      <AnimatePresence initial={false}>
        {showSubtasks && subtasks.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="ml-8 border-l-2 border-slate-100 pl-3 space-y-0.5 py-1">
              {subtasks.map((sub) => (
                <div key={sub.id} className="flex items-center gap-2 py-1 group/sub">
                  <button
                    onClick={() => onUpdateSubtask(sub.id, { completed: !sub.completed })}
                    className={`flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                      sub.completed
                        ? 'bg-emerald-500 border-emerald-500'
                        : 'border-slate-300 hover:border-emerald-400'
                    }`}
                    aria-label={sub.completed ? 'Mark subtask incomplete' : 'Mark subtask complete'}
                  >
                    {sub.completed && (
                      <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                        <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    )}
                  </button>
                  <span
                    className={`text-xs flex-1 ${
                      sub.completed ? 'line-through text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {sub.title}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add subtask input */}
      <AnimatePresence>
        {addingSubtask && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubtaskSubmit} className="ml-8 mt-1">
              <input
                ref={subtaskInputRef}
                type="text"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                onKeyDown={handleSubtaskKeyDown}
                onBlur={() => {
                  if (!subtaskInput.trim()) {
                    setAddingSubtask(false);
                  }
                }}
                placeholder="New subtask… (Enter to add)"
                className="w-full text-xs border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
              />
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TaskItem;
