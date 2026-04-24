/**
 * Format seconds into human-readable string.
 * e.g. 9000 → "2h 30m", 2700 → "45m", 30 → "30s"
 */
export function formatSeconds(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

/**
 * Format seconds into decimal hours string with "h" suffix.
 * e.g. 9000 → "2.5h"
 */
export function formatHours(totalSeconds: number): string {
  const h = totalSeconds / 3600;
  return `${h.toFixed(1)}h`;
}

/**
 * Get Tailwind color class based on progress percentage.
 */
export function getProgressColor(percent: number): string {
  if (percent >= 75) return 'bg-green-500';
  if (percent >= 50) return 'bg-primary-500';
  if (percent >= 25) return 'bg-yellow-500';
  return 'bg-rose-400';
}

/**
 * Returns a random motivational message.
 */
export function getMotivationalMessage(): string {
  const messages = [
    'Every hour counts. Keep pushing forward!',
    'You are one session closer to mastery.',
    'Consistency is the foundation of excellence.',
    'Small steps daily lead to giant leaps over time.',
    'The expert was once a beginner who didn\'t quit.',
    'Focus on progress, not perfection.',
    'Each pomodoro is a brick in your palace of skill.',
    'Mastery is not a destination — it\'s a daily practice.',
    'Show up, put in the work, watch it compound.',
    'Discipline today creates freedom tomorrow.',
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

/**
 * Format a date string to display-friendly format.
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Get ISO date string for N days ago.
 */
export function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

/**
 * Clamp a number between min and max.
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}
