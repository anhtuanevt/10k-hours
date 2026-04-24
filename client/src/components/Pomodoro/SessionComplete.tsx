import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const MOTIVATIONAL_MESSAGES = [
  'Every session brings you closer to mastery!',
  'Consistency is the key to greatness. Keep it up!',
  'Another brick in the wall of expertise!',
  'Deep work done right. You are unstoppable!',
  'The expert was once a beginner. You are on the path!',
  '10,000 hours is a journey of 1,000 sessions. Keep going!',
  'Focus complete. Your future self thanks you.',
  'Progress over perfection. You showed up — that is what counts.',
];

interface SessionCompleteProps {
  visible: boolean;
  durationSeconds: number;
  onDismiss: () => void;
}

const SessionComplete: React.FC<SessionCompleteProps> = ({
  visible,
  durationSeconds,
  onDismiss,
}) => {
  const randomMessage =
    MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)];

  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  const durationLabel =
    minutes > 0 ? `${minutes}m${seconds > 0 ? ` ${seconds}s` : ''}` : `${seconds}s`;

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [visible, onDismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={onDismiss}
        >
          <motion.div
            initial={{ scale: 0.7, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.7, opacity: 0, y: 40 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="bg-white rounded-2xl shadow-2xl px-10 py-10 max-w-sm w-full mx-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Trophy animation */}
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 400 }}
              className="text-6xl mb-4"
            >
              🏆
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="text-2xl font-bold text-slate-800 mb-2"
            >
              Great job!
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="text-indigo-600 font-semibold text-lg mb-3"
            >
              {durationLabel} focus session complete!
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="text-slate-500 text-sm leading-relaxed mb-6"
            >
              {randomMessage}
            </motion.p>

            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55 }}
              onClick={onDismiss}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors text-sm"
            >
              Continue
            </motion.button>

            {/* Auto-dismiss progress bar */}
            <motion.div
              className="mt-4 h-1 rounded-full bg-indigo-100 overflow-hidden"
            >
              <motion.div
                className="h-full bg-indigo-400 rounded-full"
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
              />
            </motion.div>
            <p className="text-xs text-slate-400 mt-1">Auto-dismissing in 5 seconds…</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SessionComplete;
