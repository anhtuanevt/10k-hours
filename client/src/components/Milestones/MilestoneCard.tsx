import React from 'react';
import { motion } from 'framer-motion';
import type { Milestone } from '../../types';
import { formatDate } from '../../lib/utils';

interface MilestoneCardProps {
  milestone: Milestone;
  index?: number;
}

const MilestoneCard: React.FC<MilestoneCardProps> = ({ milestone, index = 0 }) => {
  const isTrophy = milestone.hours >= 1000;
  const icon = isTrophy ? '🏆' : '⭐';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
      className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
        milestone.achieved
          ? 'bg-white border-indigo-300 shadow-sm'
          : 'bg-slate-50 border-slate-200 opacity-60'
      }`}
    >
      {/* Check circle / empty circle */}
      <div className="flex-shrink-0 mt-0.5">
        {milestone.achieved ? (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20, delay: index * 0.05 + 0.15 }}
            className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-200"
          >
            ✓
          </motion.div>
        ) : (
          <div className="w-8 h-8 rounded-full border-2 border-slate-300 flex items-center justify-center text-slate-300">
            <div className="w-2 h-2 rounded-full bg-slate-300" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-base">{icon}</span>
          <span
            className={`font-semibold text-sm ${
              milestone.achieved ? 'text-slate-800' : 'text-slate-500'
            }`}
          >
            {milestone.label}
          </span>
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              milestone.achieved
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-200 text-slate-500'
            }`}
          >
            {milestone.hours}h
          </span>
        </div>

        <p
          className={`text-xs mt-1 leading-relaxed ${
            milestone.achieved ? 'text-slate-500' : 'text-slate-400'
          }`}
        >
          {milestone.message}
        </p>

        {milestone.achieved && milestone.achieved_at ? (
          <p className="text-xs text-indigo-500 font-medium mt-1">
            Achieved {formatDate(milestone.achieved_at)}
          </p>
        ) : !milestone.achieved ? (
          <p className="text-xs text-slate-400 mt-1">{milestone.hours}h needed</p>
        ) : null}
      </div>
    </motion.div>
  );
};

export default MilestoneCard;
