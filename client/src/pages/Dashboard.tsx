import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { getDashboard } from '../lib/api';
import { formatSeconds, formatHours, getMotivationalMessage } from '../lib/utils';
import ProgressBar from '../components/ui/ProgressBar';
import { Skeleton } from '../components/ui/Skeleton';
import type { DashboardStats } from '../types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent,
  hero = false,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: string;
  accent: string;
  hero?: boolean;
}) {
  if (hero) {
    return (
      <div
        className="rounded-2xl p-5 text-white shadow-[0_8px_32px_rgba(180,85,16,0.28)]"
        style={{ background: 'linear-gradient(135deg, #e87820 0%, #b85510 100%)' }}
      >
        <div className="flex items-start justify-between mb-3">
          <p className="text-[11px] font-semibold text-white/60 uppercase tracking-wider">{title}</p>
          <span className="text-xl">{icon}</span>
        </div>
        <p className="text-4xl font-bold tabular-nums leading-none">{value}</p>
        {subtitle && (
          <p className="text-xs text-white/60 mt-2 font-medium">{subtitle}</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#fffbf2] rounded-2xl p-5 shadow-[0_2px_16px_rgba(180,120,60,0.10),_0_1px_4px_rgba(180,120,60,0.06)]">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-4"
        style={{ backgroundColor: accent + '20' }}
      >
        {icon}
      </div>
      <p className="text-3xl font-extrabold text-[#2c1a0a] tabular-nums leading-none">{value}</p>
      <p className="text-[11px] font-bold text-[#b89a68] uppercase tracking-wider mt-2">{title}</p>
      {subtitle && (
        <p className="text-xs text-[#9a7850] mt-0.5">{subtitle}</p>
      )}
    </div>
  );
}

function RecentSessionRow({
  session,
}: {
  session: DashboardStats['recent_sessions'][number];
}) {
  const date = new Date(session.created_at);
  const timeStr =
    date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
    ' · ' +
    date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex items-center gap-3.5 py-3 border-b border-[#ead8b4]/60 last:border-0">
      <div className="w-9 h-9 rounded-xl bg-primary-100 flex items-center justify-center text-base flex-shrink-0">
        🎯
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-[#2c1a0a] truncate">{session.category_name}</p>
        <p className="text-xs text-[#b89a68] mt-0.5">{timeStr}</p>
      </div>
      <span className="text-sm font-extrabold text-primary-600 flex-shrink-0 tabular-nums">
        {formatSeconds(session.duration_seconds)}
      </span>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-7">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} variant="card" />
        ))}
      </div>
      <Skeleton variant="card" className="h-64" />
    </div>
  );
}

const motivationalMessage = getMotivationalMessage();

export default function Dashboard() {
  const { data, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ['dashboard'],
    queryFn: getDashboard,
  });

  if (isLoading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3 text-center">
        <span className="text-4xl">😕</span>
        <p className="text-stone-600 font-medium">Failed to load dashboard</p>
        <p className="text-stone-400 text-sm">Make sure the API server is running at localhost:3001</p>
      </div>
    );
  }

  const stats = data!;
  const totalHours = (stats.total_seconds / 3600).toFixed(1);
  const weeklyHours = (stats.weekly_seconds / 3600).toFixed(1);

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-8">
      {/* Header */}
      <motion.div variants={itemVariants}>
        <h1 className="text-3xl font-extrabold text-[#2c1a0a]">Hi! Let's track progress ✨</h1>
        <p className="text-[#b89a68] text-sm mt-1.5 font-semibold">{motivationalMessage}</p>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Hours"
          value={`${totalHours}h`}
          subtitle="of 10,000 hour goal"
          icon="⏱️"
          accent="#e87820"
          hero
        />
        <StatCard
          title="This Week"
          value={`${weeklyHours}h`}
          subtitle="keep the momentum"
          icon="📈"
          accent="#f59e0b"
        />
        <StatCard
          title="Day Streak"
          value={`${stats.streak_days}`}
          subtitle={stats.streak_days > 0 ? 'days in a row' : 'Start today!'}
          icon="🔥"
          accent="#ef4444"
        />
        <StatCard
          title="Skills"
          value={`${stats.categories.length}`}
          subtitle="areas of mastery"
          icon="📚"
          accent="#8b5cf6"
        />
      </motion.div>

      {/* Category Progress */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-[#2c1a0a]">Skill Progress</h2>
          <Link
            to="/categories"
            className="text-sm text-primary-600 hover:text-primary-700 font-semibold transition-colors"
          >
            View all →
          </Link>
        </div>

        {stats.categories.length === 0 ? (
          <div className="bg-[#fffbf2] rounded-2xl p-10 text-center shadow-[0_2px_16px_rgba(180,120,60,0.10)]">
            <p className="text-[#b89a68] text-sm">No categories yet.</p>
            <Link
              to="/categories"
              className="inline-block mt-3 text-sm text-primary-600 hover:text-primary-700 font-semibold"
            >
              Create your first skill →
            </Link>
          </div>
        ) : (
          <div className="bg-[#fffbf2] rounded-2xl shadow-[0_2px_16px_rgba(180,120,60,0.10),_0_1px_4px_rgba(180,120,60,0.06)] overflow-hidden">
            {stats.categories.map((cat, idx) => (
              <Link
                key={cat.id}
                to={`/categories/${cat.id}`}
                className={`flex items-center gap-4 py-4 px-5 hover:bg-[#f5ecda] transition-colors group ${
                  idx !== stats.categories.length - 1 ? 'border-b border-[#ead8b4]/50' : ''
                }`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                  style={{ backgroundColor: cat.color + '20' }}
                >
                  {cat.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-[#2c1a0a] group-hover:text-[#1a0e04] transition-colors truncate">
                      {cat.name}
                    </p>
                    <span className="text-xs text-[#b89a68] flex-shrink-0 ml-3 tabular-nums font-semibold">
                      {formatHours(cat.total_seconds)} / 1000h
                    </span>
                  </div>
                  <ProgressBar percent={cat.progress_percent} color={cat.color} height="h-1.5" />
                </div>
                <span
                  className="text-xs font-extrabold tabular-nums w-10 text-right flex-shrink-0"
                  style={{ color: cat.color }}
                >
                  {Math.round(cat.progress_percent)}%
                </span>
              </Link>
            ))}
          </div>
        )}
      </motion.div>

      {/* Recent Sessions */}
      {stats.recent_sessions.length > 0 && (
        <motion.div variants={itemVariants}>
          <h2 className="text-lg font-extrabold text-[#2c1a0a] mb-4">Recent Sessions</h2>
          <div className="bg-[#fffbf2] rounded-2xl px-5 shadow-[0_2px_16px_rgba(180,120,60,0.10),_0_1px_4px_rgba(180,120,60,0.06)]">
            {stats.recent_sessions.slice(0, 5).map((session) => (
              <RecentSessionRow key={session.id} session={session} />
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
