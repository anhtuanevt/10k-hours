import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { getHeatmap } from '../lib/api';
import { formatSeconds } from '../lib/utils';
import type { HeatmapDay } from '../types';
import Card from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { clsx } from 'clsx';

// Generates 52 weeks × 7 days of cells (364 days), ending today
function generateGrid(data: HeatmapDay[]): { date: string; seconds: number }[][] {
  const dataMap = new Map<string, number>(data.map((d) => [d.date, d.total_seconds]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Calculate start date: go back to get a full 52-week grid
  const weeks = 52;
  const totalDays = weeks * 7;
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - (totalDays - 1));
  // Align to Sunday
  const dayOfWeek = startDate.getDay();
  startDate.setDate(startDate.getDate() - dayOfWeek);

  const grid: { date: string; seconds: number }[][] = [];
  const cursor = new Date(startDate);

  for (let w = 0; w < weeks; w++) {
    const week: { date: string; seconds: number }[] = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = cursor.toISOString().slice(0, 10);
      week.push({ date: dateStr, seconds: dataMap.get(dateStr) ?? 0 });
      cursor.setDate(cursor.getDate() + 1);
    }
    grid.push(week);
  }

  return grid;
}

function getCellColor(seconds: number): string {
  if (seconds === 0) return 'bg-slate-100';
  if (seconds < 1800) return 'bg-primary-100';
  if (seconds < 3600) return 'bg-primary-200';
  if (seconds < 7200) return 'bg-primary-400';
  return 'bg-primary-600';
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function HeatmapGrid({ data }: { data: HeatmapDay[] }) {
  const grid = generateGrid(data);
  const [tooltip, setTooltip] = useState<{ date: string; seconds: number; x: number; y: number } | null>(null);

  // Get month label positions
  const monthPositions: { label: string; col: number }[] = [];
  let lastMonth = -1;
  grid.forEach((week, wi) => {
    const firstDay = week.find((d) => d.date);
    if (firstDay) {
      const month = new Date(firstDay.date).getMonth();
      if (month !== lastMonth) {
        monthPositions.push({ label: MONTH_LABELS[month], col: wi });
        lastMonth = month;
      }
    }
  });

  const totalSeconds = data.reduce((sum, d) => sum + d.total_seconds, 0);
  const activeDays = data.filter((d) => d.total_seconds > 0).length;

  return (
    <div>
      {/* Summary */}
      <div className="flex gap-6 mb-6 flex-wrap">
        <div>
          <p className="text-2xl font-bold text-slate-800">{(totalSeconds / 3600).toFixed(1)}h</p>
          <p className="text-xs text-slate-400">total in past year</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-800">{activeDays}</p>
          <p className="text-xs text-slate-400">active days</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-800">
            {activeDays > 0 ? formatSeconds(Math.floor(totalSeconds / activeDays)) : '0m'}
          </p>
          <p className="text-xs text-slate-400">avg per active day</p>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-max">
          {/* Month labels */}
          <div className="flex mb-1 pl-8">
            {grid.map((_, wi) => {
              const mp = monthPositions.find((m) => m.col === wi);
              return (
                <div key={wi} className="w-3.5 mx-0.5">
                  {mp && (
                    <span className="text-xs text-slate-400 whitespace-nowrap">{mp.label}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-0.5">
            {/* Day labels */}
            <div className="flex flex-col gap-0.5 mr-1.5">
              {DAY_LABELS.map((day, i) => (
                <div key={day} className="w-6 h-3.5 flex items-center justify-end">
                  {i % 2 === 1 && (
                    <span className="text-xs text-slate-400 leading-none">{day.slice(0, 1)}</span>
                  )}
                </div>
              ))}
            </div>

            {/* Cells */}
            {grid.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-0.5">
                {week.map((day) => (
                  <div
                    key={day.date}
                    className={clsx(
                      'w-3.5 h-3.5 rounded-sm cursor-pointer transition-opacity hover:opacity-80',
                      getCellColor(day.seconds)
                    )}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setTooltip({ ...day, x: rect.left, y: rect.top });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-2 mt-4">
        <span className="text-xs text-slate-400">Less</span>
        {['bg-slate-100', 'bg-primary-100', 'bg-primary-200', 'bg-primary-400', 'bg-primary-600'].map((cls) => (
          <div key={cls} className={clsx('w-3.5 h-3.5 rounded-sm', cls)} />
        ))}
        <span className="text-xs text-slate-400">More</span>
      </div>

      {/* Tooltip (portal-less, fixed position) */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-slate-800 text-white text-xs rounded-lg px-2.5 py-1.5 shadow-lg"
          style={{ top: tooltip.y - 44, left: tooltip.x - 20 }}
        >
          <p className="font-medium">
            {new Date(tooltip.date).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </p>
          <p className="text-slate-300">
            {tooltip.seconds > 0 ? formatSeconds(tooltip.seconds) : 'No activity'}
          </p>
        </div>
      )}
    </div>
  );
}

// useState needs to be imported – add it at the top
import { useState } from 'react';

export default function Heatmap() {
  const { data, isLoading, error } = useQuery<HeatmapDay[]>({
    queryKey: ['heatmap'],
    queryFn: getHeatmap,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-stone-900">Activity Heatmap</h1>
        <p className="text-stone-400 text-sm mt-1 font-medium">Your focus time over the past year</p>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : error ? (
          <div className="text-center py-10">
            <p className="text-slate-400 text-sm">Failed to load heatmap data</p>
          </div>
        ) : (
          <HeatmapGrid data={data!} />
        )}
      </Card>

      {/* Bar chart by day of week */}
      {data && data.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Activity by Day of Week</h3>
          <DayOfWeekChart data={data} />
        </Card>
      )}
    </motion.div>
  );
}

function DayOfWeekChart({ data }: { data: HeatmapDay[] }) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const totals = Array(7).fill(0) as number[];
  const counts = Array(7).fill(0) as number[];

  data.forEach((d) => {
    const dow = new Date(d.date).getDay();
    totals[dow] += d.total_seconds;
    if (d.total_seconds > 0) counts[dow]++;
  });

  const avgs = totals.map((t, i) => (counts[i] > 0 ? t / counts[i] : 0));
  const max = Math.max(...avgs, 1);

  return (
    <div className="flex items-end gap-3 h-24">
      {days.map((day, i) => (
        <div key={day} className="flex flex-col items-center gap-1.5 flex-1">
          <div className="w-full flex items-end justify-center" style={{ height: '72px' }}>
            <div
              className="w-full rounded-t-md bg-primary-400 transition-all duration-500"
              style={{ height: `${(avgs[i] / max) * 100}%`, minHeight: avgs[i] > 0 ? 4 : 0 }}
              title={formatSeconds(Math.round(avgs[i]))}
            />
          </div>
          <span className="text-xs text-slate-400">{day}</span>
        </div>
      ))}
    </div>
  );
}
