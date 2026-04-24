import { clsx } from 'clsx';

interface ProgressBarProps {
  percent: number;
  color?: string;
  showLabel?: boolean;
  animated?: boolean;
  height?: string;
  className?: string;
}

export default function ProgressBar({
  percent,
  color,
  showLabel = false,
  animated = false,
  height = 'h-2',
  className,
}: ProgressBarProps) {
  const clampedPercent = Math.min(100, Math.max(0, percent));

  return (
    <div className={clsx('w-full', className)}>
      {showLabel && (
        <div className="flex justify-between mb-1">
          <span className="text-xs text-slate-500">Progress</span>
          <span className="text-xs font-medium text-slate-700">{Math.round(clampedPercent)}%</span>
        </div>
      )}
      <div className={clsx('w-full rounded-full overflow-hidden', height)} style={{ backgroundColor: '#ead8b4' }}>
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-700 ease-out',
            animated && 'animate-pulse-soft',
            !color && 'bg-primary-500'
          )}
          style={{
            width: `${clampedPercent}%`,
            backgroundColor: color || undefined,
          }}
        />
      </div>
    </div>
  );
}
