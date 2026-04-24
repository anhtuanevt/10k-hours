import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { usePomodoroStore } from '../../store/pomodoroStore';
import { getCategories, getTasks, saveSession } from '../../lib/api';
import { useToast } from '../ui/Toast';
import SessionComplete from './SessionComplete';
import type { Category, Task } from '../../types';
import { clsx } from 'clsx';

// ── SVG Ring constants ─────────────────────────────────────────────────────
const RADIUS = 120;
const STROKE_WIDTH = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function getArcOffset(timeLeft: number, total: number): number {
  const progress = total > 0 ? timeLeft / total : 0;
  return CIRCUMFERENCE * (1 - progress);
}

// ── Settings Panel ─────────────────────────────────────────────────────────
interface SettingsPanelProps {
  focusDurationSec: number;
  breakDurationSec: number;
  autoStart: boolean;
  onFocusChange: (minutes: number) => void;
  onBreakChange: (minutes: number) => void;
  onAutoStartChange: (value: boolean) => void;
  onClose: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  focusDurationSec,
  breakDurationSec,
  autoStart,
  onFocusChange,
  onBreakChange,
  onAutoStartChange,
  onClose,
}) => {
  const focusMin = Math.round(focusDurationSec / 60);
  const breakMin = Math.round(breakDurationSec / 60);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -10 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="absolute top-12 right-0 z-30 bg-white border border-stone-100 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12)] p-5 w-64"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-700 text-sm">Timer Settings</h3>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 transition-colors text-xl leading-none"
          aria-label="Close settings"
        >
          ×
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-stone-400 uppercase tracking-wider block mb-1.5">
            Focus Duration
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={5}
              max={90}
              step={5}
              value={focusMin}
              onChange={(e) => onFocusChange(Number(e.target.value))}
              className="flex-1 accent-primary-600"
            />
            <span className="text-slate-700 font-semibold text-sm w-12 text-right">
              {focusMin}m
            </span>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-stone-400 uppercase tracking-wider block mb-1.5">
            Break Duration
          </label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={30}
              step={1}
              value={breakMin}
              onChange={(e) => onBreakChange(Number(e.target.value))}
              className="flex-1 accent-emerald-500"
            />
            <span className="text-slate-700 font-semibold text-sm w-12 text-right">
              {breakMin}m
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
              Auto-start next
            </span>
            <button
              onClick={() => onAutoStartChange(!autoStart)}
              className={clsx(
                'w-10 h-5 rounded-full transition-colors',
                autoStart ? 'bg-primary-600' : 'bg-stone-200'
              )}
            >
              <span
                className={clsx(
                  'block w-4 h-4 rounded-full bg-white shadow transition-transform',
                  autoStart ? 'translate-x-5' : 'translate-x-0.5'
                )}
              />
            </button>
          </label>
        </div>
      </div>
    </motion.div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────────
const PomodoroTimer: React.FC = () => {
  const {
    isRunning,
    isPaused,
    mode,
    timeLeft,
    focusDuration,
    breakDuration,
    selectedCategoryId,
    selectedTaskId,
    sessionStart,
    completedPomodoros,
    autoStart,
    start,
    pause,
    resume,
    reset,
    tick,
    setFocusDuration,
    setBreakDuration,
    setSelectedCategory,
    setSelectedTask,
    setAutoStart,
  } = usePomodoroStore();

  const { showToast } = useToast();

  const [showSettings, setShowSettings] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [completedDuration, setCompletedDuration] = useState(0);

  // Track whether we've already fired the completion handler for the current session
  const sessionCompletedRef = useRef(false);
  // Track previous mode to detect the store's own mode-switch after tick()
  const prevModeRef = useRef<'focus' | 'break'>(mode);
  const settingsRef = useRef<HTMLDivElement>(null);

  // ── Fetch categories ──────────────────────────────────────────────────
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  // ── Fetch tasks when category selected ───────────────────────────────
  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', selectedCategoryId],
    queryFn: () => getTasks(selectedCategoryId!),
    enabled: !!selectedCategoryId,
  });

  // ── Save session mutation ─────────────────────────────────────────────
  const saveSessionMutation = useMutation({
    mutationFn: saveSession,
    onSuccess: () => {
      showToast('Session saved!', 'success');
    },
    onError: () => {
      showToast('Could not save session — check your connection.', 'error');
    },
  });

  // ── Play a short notification sound ──────────────────────────────────
  const playNotification = useCallback(() => {
    try {
      type WebkitAudioContext = typeof AudioContext;
      const AudioCtx =
        window.AudioContext ||
        ((window as unknown as { webkitAudioContext: WebkitAudioContext }).webkitAudioContext);
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // Audio API unavailable — silently ignore
    }
  }, []);

  // ── Tick interval ─────────────────────────────────────────────────────
  // The store's tick() handles the transition itself (sets mode, resets time).
  // We observe the mode transition to fire side-effects (save, notify, show overlay).
  useEffect(() => {
    if (!isRunning || isPaused) return;

    const id = setInterval(() => {
      tick();
    }, 1000);

    return () => clearInterval(id);
  }, [isRunning, isPaused, tick]);

  // ── React to store-driven mode switches ───────────────────────────────
  useEffect(() => {
    const prevMode = prevModeRef.current;
    prevModeRef.current = mode;

    if (prevMode === 'focus' && mode === 'break' && !sessionCompletedRef.current) {
      // Focus session just ended
      sessionCompletedRef.current = true;
      const duration = focusDuration; // seconds (store value)
      setCompletedDuration(duration);
      playNotification();
      setShowComplete(true);

      if (selectedCategoryId) {
        saveSessionMutation.mutate({
          category_id: selectedCategoryId,
          task_id: selectedTaskId ?? undefined,
          duration_seconds: duration,
        });
      }
    }

    if (prevMode === 'break' && mode === 'focus') {
      // Break just ended
      sessionCompletedRef.current = false;
      showToast('Break over! Time to focus again.', 'info');
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reset completed ref when a fresh focus session starts ────────────
  useEffect(() => {
    if (isRunning && mode === 'focus') {
      sessionCompletedRef.current = false;
    }
  }, [isRunning, mode]);

  // ── Close settings on outside click ──────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    };
    if (showSettings) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showSettings]);

  // ── Derived values ────────────────────────────────────────────────────
  const totalTime = mode === 'focus' ? focusDuration : breakDuration;
  const arcOffset = getArcOffset(timeLeft, totalTime);
  const progressColor = mode === 'focus' ? '#e11d48' : '#10b981';

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (e.key === ' ') {
        e.preventDefault();
        if (!isRunning && !isPaused) {
          if (!selectedCategoryId) {
            showToast('Please select a category first.', 'error');
            return;
          }
          start(selectedCategoryId, selectedTaskId ?? undefined);
        } else if (isPaused) {
          resume();
        } else if (isRunning) {
          pause();
        }
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        reset();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isRunning, isPaused, selectedCategoryId, selectedTaskId, start, resume, pause, reset, showToast]);

  return (
    <>
      <div className="bg-white rounded-3xl shadow-[0_4px_32px_rgba(0,0,0,0.08),_0_1px_8px_rgba(0,0,0,0.04)] p-8 max-w-md w-full mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-stone-900">Focus Timer</h2>
          <div className="flex items-center gap-3">
            {/* Pomodoro count */}
            <span className="text-sm text-slate-500 font-medium">
              🍅 × {completedPomodoros}
            </span>
            {/* Settings gear */}
            <div className="relative" ref={settingsRef}>
              <button
                onClick={() => setShowSettings((v) => !v)}
                className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-500 hover:text-slate-700"
                aria-label="Timer settings"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>

              <AnimatePresence>
                {showSettings && (
                  <SettingsPanel
                    focusDurationSec={focusDuration}
                    breakDurationSec={breakDuration}
                    autoStart={autoStart}
                    onFocusChange={setFocusDuration}
                    onBreakChange={setBreakDuration}
                    onAutoStartChange={setAutoStart}
                    onClose={() => setShowSettings(false)}
                  />
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mode badge */}
        <div className="flex justify-center mb-4">
          <span
            className={`text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full ${
              mode === 'focus'
                ? 'bg-primary-100 text-primary-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {mode === 'focus' ? '🎯 Focus' : '☕ Break'}
          </span>
        </div>

        {/* SVG Ring */}
        <div className="flex justify-center mb-6">
          <div className="relative" style={{ width: 280, height: 280 }}>
            <svg width={280} height={280} viewBox="0 0 280 280">
              {/* Background track */}
              <circle
                cx={140}
                cy={140}
                r={RADIUS}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={STROKE_WIDTH}
              />
              {/* Progress arc */}
              <circle
                cx={140}
                cy={140}
                r={RADIUS}
                fill="none"
                stroke={progressColor}
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={arcOffset}
                transform="rotate(-90 140 140)"
                style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.6s ease' }}
              />
            </svg>

            {/* Orbiting tomato — rides along the ring when running */}
            <div
              className="absolute pointer-events-none select-none"
              style={{
                width: '100%',
                height: '100%',
                top: 0,
                left: 0,
                transformOrigin: '140px 140px',
                animation: isRunning && !isPaused ? 'orbit-ring 6s linear infinite' : 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: `${140 - RADIUS}px`,
                  left: '140px',
                  fontSize: '22px',
                  lineHeight: 1,
                  animation: isRunning && !isPaused ? 'tomato-spin 6s linear infinite reverse' : 'none',
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {mode === 'focus' ? '🍅' : '☕'}
              </div>
            </div>

            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center select-none">
              <span className="text-5xl font-mono font-bold text-stone-900 tabular-nums tracking-tight">
                {mm}:{ss}
              </span>
              <span className="text-xs text-stone-400 mt-2 font-medium">
                {!isRunning && !isPaused
                  ? '🍅 Ready'
                  : isPaused
                  ? 'Paused'
                  : mode === 'focus'
                  ? 'Focusing...'
                  : 'On break'}
              </span>
            </div>
          </div>
        </div>

        {/* Selectors */}
        <div className="space-y-3 mb-6">
          {/* Category selector */}
          <div>
            <label className="text-xs font-semibold text-stone-400 uppercase tracking-wider block mb-1.5">
              Category
            </label>
            <select
              value={selectedCategoryId ?? ''}
              onChange={(e) => setSelectedCategory(e.target.value || null)}
              disabled={isRunning && !isPaused}
              className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm text-stone-700 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <option value="">Select a category…</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Task selector — only shown once a category is chosen */}
          {selectedCategoryId && tasks.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <label className="text-xs font-semibold text-stone-400 uppercase tracking-wider block mb-1.5">
                Task (optional)
              </label>
              <select
                value={selectedTaskId ?? ''}
                onChange={(e) => setSelectedTask(e.target.value || null)}
                disabled={isRunning && !isPaused}
                className="w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm text-stone-700 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <option value="">No specific task</option>
                {tasks
                  .filter((t) => !t.completed)
                  .map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
              </select>
            </motion.div>
          )}
        </div>

        {/* Control buttons */}
        <div className="flex gap-3 justify-center">
          {!isRunning && !isPaused ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                if (!selectedCategoryId) {
                  showToast('Please select a category first.', 'error');
                  return;
                }
                start(selectedCategoryId, selectedTaskId ?? undefined);
              }}
              className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold transition-colors text-sm shadow-md shadow-primary-200"
            >
              Start Focus
            </motion.button>
          ) : isPaused ? (
            <>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={resume}
                className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold transition-colors text-sm shadow-md shadow-primary-200"
              >
                Resume
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={reset}
                className="py-3 px-5 bg-stone-100 hover:bg-stone-200 text-stone-500 rounded-xl font-semibold transition-colors text-sm"
              >
                Reset
              </motion.button>
            </>
          ) : (
            <>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={pause}
                className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-semibold transition-colors text-sm shadow-md shadow-amber-200"
              >
                Pause
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={reset}
                className="py-3 px-5 bg-stone-100 hover:bg-stone-200 text-stone-500 rounded-xl font-semibold transition-colors text-sm"
              >
                Reset
              </motion.button>
            </>
          )}
        </div>

        {/* Session info footer */}
        {(isRunning || isPaused) && sessionStart && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 text-center text-xs text-slate-400"
          >
            {mode === 'focus'
              ? `${Math.round(focusDuration / 60)}min focus session`
              : `${Math.round(breakDuration / 60)}min break`}
          </motion.p>
        )}
      </div>

      {/* Session complete overlay */}
      <SessionComplete
        visible={showComplete}
        durationSeconds={completedDuration}
        onDismiss={() => setShowComplete(false)}
      />
    </>
  );
};

export default PomodoroTimer;
