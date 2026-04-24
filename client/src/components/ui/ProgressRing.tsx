interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  dark?: boolean;
}

export default function ProgressRing({
  percent,
  size = 80,
  strokeWidth = 6,
  color = '#6366f1',
  label,
  dark = false,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clampedPercent / 100) * circumference;

  const center = size / 2;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={dark ? 'rgba(255,255,255,0.1)' : '#f1f5f9'}
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      {/* Center label */}
      {label !== undefined && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={`text-xs font-semibold ${dark ? 'text-white' : 'text-slate-700'}`}
            style={{ fontSize: size < 60 ? '0.6rem' : undefined }}
          >
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
