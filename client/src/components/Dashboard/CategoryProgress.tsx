import React from 'react';
import { motion } from 'framer-motion';
import type { Category } from '../../types';

function getNextMilestone(totalSeconds: number): number {
  const hours = totalSeconds / 3600;
  const milestones = [10, 25, 50, 100, 250, 500, 750, 1000];
  return milestones.find((m) => m > hours) ?? 1000;
}

interface CategoryProgressProps {
  category: Category;
}

const CategoryProgress: React.FC<CategoryProgressProps> = ({ category }) => {
  const totalHours = category.total_seconds / 3600;
  // progress_percent is provided by the API; fall back to calculation if not available
  const percent = Math.min(
    (category as Category & { progress_percent?: number }).progress_percent ??
      (totalHours / 1000) * 100,
    100
  );
  const nextMilestone = getNextMilestone(category.total_seconds);
  const hoursDisplay = totalHours.toFixed(1);

  return (
    <div className="flex items-center gap-4 py-3 px-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      {/* Color dot + icon */}
      <div
        className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-lg"
        style={{ backgroundColor: `${category.color}20` }}
      >
        {category.icon}
      </div>

      {/* Name + progress */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-semibold text-slate-700 truncate">
            {category.name}
          </span>
          <span className="text-xs text-slate-400 flex-shrink-0 ml-2">
            {hoursDisplay}h / 1000h
          </span>
        </div>

        {/* Animated progress bar */}
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: category.color }}
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>

        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-slate-400">{percent.toFixed(1)}%</span>

          {/* Next milestone badge */}
          {nextMilestone <= 1000 && (
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: `${category.color}18`,
                color: category.color,
              }}
            >
              Next: {nextMilestone}h
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default CategoryProgress;
