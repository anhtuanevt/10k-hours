import React, { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { getMilestones } from '../../lib/api';
import MilestoneCard from './MilestoneCard';
import Skeleton from '../ui/Skeleton';
import type { Milestone } from '../../types';

interface MilestonesListProps {
  categoryId: string;
  totalSeconds: number;
}

const MilestonesList: React.FC<MilestonesListProps> = ({ categoryId, totalSeconds }) => {
  const totalHours = totalSeconds / 3600;

  const { data: milestones = [], isLoading, isError } = useQuery<Milestone[]>({
    queryKey: ['milestones', categoryId],
    queryFn: () => getMilestones(categoryId),
    staleTime: 30_000,
  });

  // Track previous data to detect newly achieved milestones
  const prevAchievedRef = useRef<Set<number>>(new Set());

  const nextMilestone = milestones.find((m) => !m.achieved);
  const progressToNext = nextMilestone
    ? Math.min((totalHours / nextMilestone.hours) * 100, 100)
    : 100;

  // Detect newly achieved milestones for celebration
  const newlyAchieved = milestones
    .filter((m) => m.achieved && !prevAchievedRef.current.has(m.hours))
    .map((m) => m.hours);

  // Update ref after render
  milestones.forEach((m) => {
    if (m.achieved) prevAchievedRef.current.add(m.hours);
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} variant="card" className="h-20" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-8 text-slate-400 text-sm">
        Could not load milestones.
      </div>
    );
  }

  if (milestones.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400 text-sm">
        No milestones defined for this category yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Next milestone progress */}
      {nextMilestone && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-indigo-700">
              Next: {nextMilestone.label}
            </span>
            <span className="text-xs text-indigo-500 font-medium">
              {totalHours.toFixed(1)}h / {nextMilestone.hours}h
            </span>
          </div>
          <div className="h-2 bg-indigo-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-indigo-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressToNext}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <p className="text-xs text-indigo-400 mt-1">
            {Math.max(0, nextMilestone.hours - totalHours).toFixed(1)}h to go
          </p>
        </div>
      )}

      {/* Celebration overlay for newly achieved */}
      <AnimatePresence>
        {newlyAchieved.map((hours) => (
          <motion.div
            key={`celebrate-${hours}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.1, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="text-center py-3 bg-yellow-50 border border-yellow-300 rounded-xl"
          >
            <span className="text-2xl">🎉</span>
            <p className="text-sm font-semibold text-yellow-800 mt-1">
              Milestone reached: {hours}h!
            </p>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Journey line with milestone cards */}
      <div className="relative">
        {/* Vertical journey line */}
        <div className="absolute left-7 top-4 bottom-4 w-0.5 bg-slate-200 z-0" />

        <div className="relative z-10 space-y-3">
          {milestones.map((milestone, i) => (
            <MilestoneCard
              key={milestone.hours}
              milestone={milestone}
              index={i}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default MilestonesList;
