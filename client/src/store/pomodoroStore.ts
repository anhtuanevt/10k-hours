import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface PomodoroStore {
  isRunning: boolean;
  isPaused: boolean;
  mode: 'focus' | 'break';
  timeLeft: number;
  focusDuration: number;
  breakDuration: number;
  selectedCategoryId: string | null;
  selectedTaskId: string | null;
  sessionStart: number | null;
  completedPomodoros: number;
  autoStart: boolean;

  start(categoryId: string, taskId?: string): void;
  pause(): void;
  resume(): void;
  reset(): void;
  tick(): void;
  setFocusDuration(minutes: number): void;
  setBreakDuration(minutes: number): void;
  switchMode(): void;
  setSelectedCategory(id: string | null): void;
  setSelectedTask(id: string | null): void;
  setAutoStart(value: boolean): void;
}

export const usePomodoroStore = create<PomodoroStore>()(
  persist(
    (set, get) => ({
      isRunning: false,
      isPaused: false,
      mode: 'focus',
      timeLeft: 1500,
      focusDuration: 1500,
      breakDuration: 300,
      selectedCategoryId: null,
      selectedTaskId: null,
      sessionStart: null,
      completedPomodoros: 0,
      autoStart: false,

      start(categoryId: string, taskId?: string) {
        const { focusDuration } = get();
        set({
          isRunning: true,
          isPaused: false,
          mode: 'focus',
          timeLeft: focusDuration,
          selectedCategoryId: categoryId,
          selectedTaskId: taskId ?? null,
          sessionStart: Date.now(),
        });
      },

      pause() {
        set({ isRunning: false, isPaused: true });
      },

      resume() {
        set({ isRunning: true, isPaused: false });
      },

      reset() {
        const { focusDuration } = get();
        set({
          isRunning: false,
          isPaused: false,
          mode: 'focus',
          timeLeft: focusDuration,
          sessionStart: null,
        });
      },

      tick() {
        const { timeLeft, mode, breakDuration, focusDuration, completedPomodoros, autoStart } = get();
        if (timeLeft <= 1) {
          if (mode === 'focus') {
            set({
              isRunning: autoStart,
              mode: 'break',
              timeLeft: breakDuration,
              completedPomodoros: completedPomodoros + 1,
              sessionStart: autoStart ? Date.now() : null,
            });
          } else {
            set({
              isRunning: autoStart,
              mode: 'focus',
              timeLeft: focusDuration,
              sessionStart: autoStart ? Date.now() : null,
            });
          }
        } else {
          set({ timeLeft: timeLeft - 1 });
        }
      },

      setFocusDuration(minutes: number) {
        const seconds = minutes * 60;
        const { isRunning, mode } = get();
        set({ focusDuration: seconds });
        if (!isRunning && mode === 'focus') {
          set({ timeLeft: seconds });
        }
      },

      setBreakDuration(minutes: number) {
        const seconds = minutes * 60;
        const { isRunning, mode } = get();
        set({ breakDuration: seconds });
        if (!isRunning && mode === 'break') {
          set({ timeLeft: seconds });
        }
      },

      switchMode() {
        const { mode, focusDuration, breakDuration } = get();
        if (mode === 'focus') {
          set({ mode: 'break', timeLeft: breakDuration, isRunning: false, isPaused: false, sessionStart: null });
        } else {
          set({ mode: 'focus', timeLeft: focusDuration, isRunning: false, isPaused: false, sessionStart: null });
        }
      },

      setSelectedCategory(id: string | null) {
        set({ selectedCategoryId: id, selectedTaskId: null });
      },

      setSelectedTask(id: string | null) {
        set({ selectedTaskId: id });
      },

      setAutoStart(value: boolean) {
        set({ autoStart: value });
      },
    }),
    {
      name: 'pomodoro-store',
      partialize: (state) => ({
        focusDuration: state.focusDuration,
        breakDuration: state.breakDuration,
        completedPomodoros: state.completedPomodoros,
        selectedCategoryId: state.selectedCategoryId,
        autoStart: state.autoStart,
      }),
    }
  )
);
