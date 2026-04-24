import React, { useState, useRef } from 'react';
import type { HeatmapDay } from '../../types';

// ── Color scale ────────────────────────────────────────────────────────────
function getColor(totalSeconds: number): string {
  const hours = totalSeconds / 3600;
  if (hours === 0) return '#e2e8f0';
  if (hours < 1) return '#c7d2fe';
  if (hours < 3) return '#818cf8';
  if (hours < 5) return '#4f46e5';
  return '#312e81';
}

// ── Date helpers ───────────────────────────────────────────────────────────
function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface TooltipState {
  visible: boolean;
  x: number;
  y: number;
  date: string;
  hours: number;
}

interface ContributionHeatmapProps {
  data: HeatmapDay[];
}

const ContributionHeatmap: React.FC<ContributionHeatmapProps> = ({ data }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    x: 0,
    y: 0,
    date: '',
    hours: 0,
  });

  // ── Build lookup map ────────────────────────────────────────────────
  const dataMap = new Map<string, number>();
  for (const d of data) {
    dataMap.set(d.date, d.total_seconds);
  }

  // ── Build 52-week grid (364 days + today = up to 365) ──────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Start from the Sunday 52 weeks ago (so week columns align with Sun)
  const startDate = addDays(today, -(52 * 7 - 1));
  // Rewind to the previous Sunday
  const dowOffset = startDate.getDay(); // 0=Sun
  const gridStart = addDays(startDate, -dowOffset);

  // Build weeks array: each week is 7 days (Sun…Sat)
  const weeks: Array<Array<{ date: Date; key: string; seconds: number }>> = [];
  let cursor = new Date(gridStart);

  while (cursor <= today) {
    const week: Array<{ date: Date; key: string; seconds: number }> = [];
    for (let d = 0; d < 7; d++) {
      const key = toDateKey(cursor);
      week.push({
        date: new Date(cursor),
        key,
        seconds: dataMap.get(key) ?? 0,
      });
      cursor = addDays(cursor, 1);
    }
    weeks.push(week);
  }

  // ── Month labels: track where each month starts ────────────────────
  const monthLabels: Array<{ label: string; colIndex: number }> = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const firstDay = week[0].date;
    const m = firstDay.getMonth();
    if (m !== lastMonth) {
      monthLabels.push({ label: MONTH_NAMES[m], colIndex: wi });
      lastMonth = m;
    }
  });

  // ── Stats ──────────────────────────────────────────────────────────
  let activeDays = 0;
  let totalSeconds = 0;
  let bestStreak = 0;
  let currentStreak = 0;
  let prevActive = false;

  const allKeys = new Set<string>();
  weeks.forEach((week) => week.forEach((day) => allKeys.add(day.key)));
  const sortedKeys = Array.from(allKeys).sort();

  for (const key of sortedKeys) {
    const s = dataMap.get(key) ?? 0;
    totalSeconds += s;
    if (s > 0) {
      activeDays++;
      currentStreak = prevActive ? currentStreak + 1 : 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      prevActive = true;
    } else {
      if (key <= toDateKey(today)) {
        currentStreak = 0;
        prevActive = false;
      }
    }
  }

  const totalHours = (totalSeconds / 3600).toFixed(1);

  // ── Tooltip handlers ───────────────────────────────────────────────
  const handleMouseEnter = (
    e: React.MouseEvent<SVGRectElement>,
    key: string,
    seconds: number
  ) => {
    const rect = (e.target as SVGRectElement).getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    const x = rect.left - (containerRect?.left ?? 0) + rect.width / 2;
    const y = rect.top - (containerRect?.top ?? 0) - 8;
    setTooltip({
      visible: true,
      x,
      y,
      date: key,
      hours: parseFloat((seconds / 3600).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTooltip((t) => ({ ...t, visible: false }));
  };

  // ── SVG layout constants ───────────────────────────────────────────
  const CELL = 12;
  const GAP = 3;
  const STEP = CELL + GAP;
  const LEFT_OFFSET = 32; // space for day labels
  const TOP_OFFSET = 20;  // space for month labels

  const svgWidth = LEFT_OFFSET + weeks.length * STEP;
  const svgHeight = TOP_OFFSET + 7 * STEP;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
      <h3 className="text-base font-semibold text-slate-700 mb-4">Activity Heatmap</h3>

      <div className="relative overflow-x-auto" ref={containerRef}>
        <svg
          width={svgWidth}
          height={svgHeight}
          className="block"
          style={{ minWidth: svgWidth }}
        >
          {/* Month labels */}
          {monthLabels.map(({ label, colIndex }) => (
            <text
              key={`month-${label}-${colIndex}`}
              x={LEFT_OFFSET + colIndex * STEP}
              y={12}
              fontSize={10}
              fill="#94a3b8"
              fontFamily="sans-serif"
            >
              {label}
            </text>
          ))}

          {/* Day-of-week labels (Mon, Wed, Fri) */}
          {[1, 3, 5].map((dow) => (
            <text
              key={`dow-${dow}`}
              x={0}
              y={TOP_OFFSET + dow * STEP + CELL * 0.85}
              fontSize={9}
              fill="#94a3b8"
              fontFamily="sans-serif"
            >
              {DAY_LABELS[dow]}
            </text>
          ))}

          {/* Cells */}
          {weeks.map((week, wi) =>
            week.map((day, di) => {
              const isFuture = day.date > today;
              return (
                <rect
                  key={day.key}
                  x={LEFT_OFFSET + wi * STEP}
                  y={TOP_OFFSET + di * STEP}
                  width={CELL}
                  height={CELL}
                  rx={2}
                  fill={isFuture ? 'transparent' : getColor(day.seconds)}
                  opacity={isFuture ? 0 : 1}
                  className="cursor-pointer"
                  onMouseEnter={(e) => !isFuture && handleMouseEnter(e, day.key, day.seconds)}
                  onMouseLeave={handleMouseLeave}
                />
              );
            })
          )}
        </svg>

        {/* Tooltip */}
        {tooltip.visible && (
          <div
            className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-full"
            style={{ left: tooltip.x, top: tooltip.y }}
          >
            <div className="bg-slate-800 text-white text-xs rounded-lg px-3 py-2 shadow-lg whitespace-nowrap">
              <span className="font-semibold">{tooltip.date}</span>
              <span className="ml-2 text-slate-300">
                {tooltip.hours === 0
                  ? 'No activity'
                  : `${tooltip.hours.toFixed(1)}h`}
              </span>
            </div>
            <div className="flex justify-center">
              <div className="w-2 h-2 bg-slate-800 rotate-45 -mt-1" />
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-3 mb-4">
        <span className="text-xs text-slate-400">Less</span>
        {['#e2e8f0', '#c7d2fe', '#818cf8', '#4f46e5', '#312e81'].map((c) => (
          <span
            key={c}
            className="inline-block w-3 h-3 rounded-sm"
            style={{ backgroundColor: c }}
          />
        ))}
        <span className="text-xs text-slate-400">More</span>
      </div>

      {/* Stats row */}
      <div className="flex flex-wrap gap-4 text-sm text-slate-600 border-t border-slate-100 pt-4">
        <span>
          <strong className="text-slate-800">{activeDays}</strong> days active
        </span>
        <span>
          <strong className="text-slate-800">{totalHours}h</strong> total
        </span>
        <span>
          Best streak: <strong className="text-slate-800">{bestStreak}</strong> days
        </span>
      </div>
    </div>
  );
};

export default ContributionHeatmap;
