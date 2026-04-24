import React from 'react';
import { motion } from 'framer-motion';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: string;
  dark?: boolean;
  trend?: number; // positive = up, negative = down (percentage)
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  dark = false,
  trend,
}) => {
  const trendPositive = trend !== undefined && trend >= 0;
  const trendLabel =
    trend !== undefined
      ? `${trendPositive ? '+' : ''}${trend.toFixed(1)}%`
      : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`rounded-xl p-5 flex flex-col gap-2 ${
        dark
          ? 'bg-[#0f172a] text-white'
          : 'bg-white border border-slate-100 shadow-sm text-slate-800'
      }`}
    >
      {/* Top row: icon + trend */}
      <div className="flex items-start justify-between">
        {icon && (
          <span className="text-2xl leading-none" role="img" aria-label={title}>
            {icon}
          </span>
        )}

        {trendLabel && (
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              trendPositive
                ? dark
                  ? 'bg-emerald-900/50 text-emerald-400'
                  : 'bg-emerald-50 text-emerald-600'
                : dark
                ? 'bg-red-900/50 text-red-400'
                : 'bg-red-50 text-red-500'
            }`}
          >
            {trendPositive ? '↑' : '↓'} {trendLabel}
          </span>
        )}
      </div>

      {/* Value */}
      <div className={`text-3xl font-bold tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
        {value}
      </div>

      {/* Title */}
      <div className={`text-sm font-medium ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
        {title}
      </div>

      {/* Subtitle */}
      {subtitle && (
        <div className={`text-xs ${dark ? 'text-slate-500' : 'text-slate-400'}`}>
          {subtitle}
        </div>
      )}
    </motion.div>
  );
};

export default StatCard;
