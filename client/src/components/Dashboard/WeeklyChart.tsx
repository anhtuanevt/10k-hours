import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { getHeatmap } from '../../lib/api';
import Skeleton from '../ui/Skeleton';
import type { HeatmapDay } from '../../types';

interface ChartDataPoint {
  day: string;
  hours: number;
}

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildWeekData(heatmap: HeatmapDay[]): ChartDataPoint[] {
  const map = new Map<string, number>();
  for (const d of heatmap) {
    map.set(d.date, d.total_seconds);
  }

  const points: ChartDataPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString().slice(0, 10);
    const seconds = map.get(key) ?? 0;
    points.push({
      day: DAY_ABBR[d.getDay()],
      hours: parseFloat((seconds / 3600).toFixed(2)),
    });
  }
  return points;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 text-white text-xs rounded-lg px-3 py-2 shadow-lg">
      <div className="font-semibold">{label}</div>
      <div className="text-slate-300">{payload[0].value.toFixed(1)}h</div>
    </div>
  );
};

const WeeklyChart: React.FC = () => {
  const { data: heatmap = [], isLoading, isError } = useQuery<HeatmapDay[]>({
    queryKey: ['heatmap'],
    queryFn: getHeatmap,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
        <Skeleton variant="text" className="h-5 w-40 mb-4" />
        <Skeleton variant="card" className="h-36" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 text-center text-sm text-slate-400">
        Could not load weekly data.
      </div>
    );
  }

  const chartData = buildWeekData(heatmap);
  const totalWeekHours = chartData.reduce((s, d) => s + d.hours, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-700">This Week</h3>
        <span className="text-sm font-bold text-indigo-600">
          {totalWeekHours.toFixed(1)}h
        </span>
      </div>

      <ResponsiveContainer width="100%" height={140}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="weeklyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            width={30}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#e2e8f0', strokeWidth: 1 }} />
          <Area
            type="monotone"
            dataKey="hours"
            stroke="#6366f1"
            strokeWidth={2.5}
            fill="url(#weeklyGradient)"
            dot={false}
            activeDot={{ r: 4, fill: '#6366f1', strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WeeklyChart;
