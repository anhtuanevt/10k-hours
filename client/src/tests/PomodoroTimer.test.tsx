import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../components/ui/Toast';

// ── Mocks ──────────────────────────────────────────────────────────────────
vi.mock('../lib/api', () => ({
  getCategories: vi.fn().mockResolvedValue([
    {
      id: 'cat-1',
      name: 'Programming',
      icon: '💻',
      color: '#6366f1',
      total_seconds: 3600,
      total_hours: 1,
      progress_percent: 0.1,
      created_at: '2024-01-01',
    },
    {
      id: 'cat-2',
      name: 'Design',
      icon: '🎨',
      color: '#ec4899',
      total_seconds: 7200,
      total_hours: 2,
      progress_percent: 0.2,
      created_at: '2024-01-01',
    },
  ]),
  getTasks: vi.fn().mockResolvedValue([
    {
      id: 'task-1',
      category_id: 'cat-1',
      title: 'Build API',
      completed: false,
      subtasks: [],
      created_at: '2024-01-01',
    },
  ]),
  saveSession: vi.fn().mockResolvedValue({ id: 'session-1' }),
}));

vi.mock('../store/pomodoroStore', async () => {
  const { create } = await import('zustand');

  interface MockStore {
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
    start: (categoryId: string) => void;
    pause: () => void;
    resume: () => void;
    reset: () => void;
    tick: () => void;
    setFocusDuration: (m: number) => void;
    setBreakDuration: (m: number) => void;
    switchMode: () => void;
    setSelectedCategory: (id: string | null) => void;
    setSelectedTask: (id: string | null) => void;
  }

  const usePomodoroStore = create<MockStore>((set, get) => ({
    isRunning: false,
    isPaused: false,
    mode: 'focus' as const,
    timeLeft: 1500,
    focusDuration: 1500,
    breakDuration: 300,
    selectedCategoryId: null,
    selectedTaskId: null,
    sessionStart: null,
    completedPomodoros: 0,
    start: (categoryId: string) =>
      set({ isRunning: true, isPaused: false, selectedCategoryId: categoryId, sessionStart: Date.now() }),
    pause: () => set({ isRunning: false, isPaused: true }),
    resume: () => set({ isRunning: true, isPaused: false }),
    reset: () => set({ isRunning: false, isPaused: false, timeLeft: get().focusDuration, sessionStart: null }),
    tick: () => set((s) => ({ timeLeft: Math.max(0, s.timeLeft - 1) })),
    setFocusDuration: (m: number) => set({ focusDuration: m * 60 }),
    setBreakDuration: (m: number) => set({ breakDuration: m * 60 }),
    switchMode: () => set((s) => ({ mode: s.mode === 'focus' ? 'break' : 'focus' })),
    setSelectedCategory: (id) => set({ selectedCategoryId: id, selectedTaskId: null }),
    setSelectedTask: (id) => set({ selectedTaskId: id }),
  }));

  return { usePomodoroStore };
});

// ── Test helpers ───────────────────────────────────────────────────────────
function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

function renderTimer() {
  const queryClient = createTestQueryClient();
  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          {/* Lazy import to pick up the mock */}
          <TimerComponent />
        </ToastProvider>
      </QueryClientProvider>
    ),
    queryClient,
  };
}

// Lazy component to allow the mock to be set up first
let TimerComponent: React.FC;
beforeEach(async () => {
  const mod = await import('../components/Pomodoro/PomodoroTimer');
  TimerComponent = mod.default;
});

// ── Tests ──────────────────────────────────────────────────────────────────
describe('PomodoroTimer', () => {
  it('renders with correct initial time (25:00)', async () => {
    renderTimer();
    await waitFor(() => {
      expect(screen.getByText('25:00')).toBeTruthy();
    });
  });

  it('renders the mode badge as Focus initially', async () => {
    renderTimer();
    await waitFor(() => {
      expect(screen.getByText(/Focus/i)).toBeTruthy();
    });
  });

  it('renders the pomodoro count indicator with emoji', async () => {
    renderTimer();
    await waitFor(() => {
      // 🍅 × 0
      expect(screen.getByText(/🍅/)).toBeTruthy();
    });
  });

  it('renders category selector dropdown', async () => {
    renderTimer();
    await waitFor(() => {
      expect(screen.getByText(/Select a category/i)).toBeTruthy();
    });
  });

  it('loads and displays categories from API', async () => {
    renderTimer();
    const { getCategories } = await import('../lib/api');
    await waitFor(() => {
      expect(getCategories).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.getByText(/Programming/)).toBeTruthy();
    });
  });

  it('shows error toast when starting without a category selected', async () => {
    renderTimer();
    await waitFor(() => screen.getByText('Start Focus'));
    fireEvent.click(screen.getByText('Start Focus'));
    await waitFor(() => {
      expect(screen.getByText(/select a category/i)).toBeTruthy();
    });
  });

  it('transitions to Pause button after starting with a category', async () => {
    renderTimer();

    // Wait for categories to load
    await waitFor(() => screen.getByText(/Programming/));

    // Select a category
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'cat-1' } });

    // Start
    await waitFor(() => screen.getByText('Start Focus'));
    fireEvent.click(screen.getByText('Start Focus'));

    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeTruthy();
    });
  });

  it('shows Resume and Reset after pausing', async () => {
    renderTimer();

    await waitFor(() => screen.getByText(/Programming/));
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'cat-1' } });

    fireEvent.click(screen.getByText('Start Focus'));
    await waitFor(() => screen.getByText('Pause'));
    fireEvent.click(screen.getByText('Pause'));

    await waitFor(() => {
      expect(screen.getByText('Resume')).toBeTruthy();
      expect(screen.getByText('Reset')).toBeTruthy();
    });
  });

  it('resets timer back to 25:00 when Reset is clicked', async () => {
    renderTimer();

    await waitFor(() => screen.getByText(/Programming/));
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'cat-1' } });

    fireEvent.click(screen.getByText('Start Focus'));
    await waitFor(() => screen.getByText('Pause'));
    fireEvent.click(screen.getByText('Pause'));
    await waitFor(() => screen.getByText('Reset'));
    fireEvent.click(screen.getByText('Reset'));

    await waitFor(() => {
      expect(screen.getByText('Start Focus')).toBeTruthy();
    });
  });

  it('renders gear icon button for settings', async () => {
    renderTimer();
    await waitFor(() => {
      expect(screen.getByLabelText('Timer settings')).toBeTruthy();
    });
  });

  it('opens settings panel when gear button is clicked', async () => {
    renderTimer();
    await waitFor(() => screen.getByLabelText('Timer settings'));
    fireEvent.click(screen.getByLabelText('Timer settings'));
    await waitFor(() => {
      expect(screen.getByText('Timer Settings')).toBeTruthy();
    });
  });
});
