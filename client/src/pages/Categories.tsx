import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../lib/api';
import { formatHours } from '../lib/utils';
import type { Category } from '../types';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';

const PRESET_COLORS = [
  '#d46414', '#e87820', '#10b981', '#3b82f6',
  '#8b5cf6', '#ec4899', '#ef4444', '#06b6d4',
];

const PRESET_ICONS = [
  '📚', '💻', '🎸', '🎨', '🏋️', '🧮', '✍️', '🎯',
  '🌍', '🔬', '🎵', '🏃', '🧘', '🍳', '📸', '🎭',
];

const MILESTONES = [10, 50, 100, 250, 500, 750, 1000];

function getNextMilestone(totalHours: number): number | null {
  for (const m of MILESTONES) {
    if (totalHours < m) return m;
  }
  return null;
}

interface CategoryFormState {
  name: string;
  color: string;
  icon: string;
}

interface CategoryFormProps {
  initial?: CategoryFormState;
  onSubmit: (data: CategoryFormState) => void;
  onCancel: () => void;
  loading?: boolean;
  submitLabel?: string;
}

function CategoryForm({ initial, onSubmit, onCancel, loading, submitLabel = 'Create' }: CategoryFormProps) {
  const [form, setForm] = useState<CategoryFormState>(
    initial ?? { name: '', color: PRESET_COLORS[0], icon: PRESET_ICONS[0] }
  );
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    setError('');
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-semibold text-[#2c1a0a] mb-1.5">Category Name</label>
        <input
          autoFocus
          type="text"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Guitar, Programming, Spanish..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#e0c898] text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder:text-[#c4a878] bg-[#fdf6e8] text-[#2c1a0a] font-semibold"
        />
        {error && <p className="text-red-500 text-xs mt-1.5">{error}</p>}
      </div>

      <div>
        <label className="block text-sm font-semibold text-[#2c1a0a] mb-2">Icon</label>
        <div className="grid grid-cols-8 gap-1.5">
          {PRESET_ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              onClick={() => setForm({ ...form, icon })}
              className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center transition-all ${
                form.icon === icon
                  ? 'bg-primary-100 ring-2 ring-primary-500 scale-105'
                  : 'bg-[#f5ecda] hover:bg-[#ead8b4]'
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-[#2c1a0a] mb-2">Color</label>
        <div className="flex gap-2.5 flex-wrap">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setForm({ ...form, color })}
              className={`w-8 h-8 rounded-full transition-transform ${
                form.color === color ? 'scale-125 ring-2 ring-offset-2 ring-stone-400' : 'hover:scale-110'
              }`}
              style={{ backgroundColor: color }}
              aria-label={color}
            />
          ))}
        </div>
      </div>

      {/* Preview */}
      <div
        className="flex items-center gap-3 p-4 rounded-xl"
        style={{ backgroundColor: form.color + '12' }}
      >
        <span className="text-2xl">{form.icon}</span>
        <div className="flex-1">
          <p className="text-sm font-bold text-[#2c1a0a]">{form.name || 'Category Name'}</p>
          <div className="mt-1.5 h-1.5 w-28 rounded-full" style={{ backgroundColor: form.color, opacity: 0.6 }} />
        </div>
        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: form.color }} />
      </div>

      <div className="flex gap-2 pt-2">
        <Button variant="secondary" type="button" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export default function Categories() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const createMutation = useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setShowCreate(false);
      showToast('Category created!', 'success');
    },
    onError: () => showToast('Failed to create category', 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Category> }) => updateCategory(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setEditTarget(null);
      showToast('Category updated!', 'success');
    },
    onError: () => showToast('Failed to update category', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setDeleteTarget(null);
      showToast('Category deleted', 'info');
    },
    onError: () => showToast('Failed to delete category', 'error'),
  });

  return (
    <div className="space-y-7">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-extrabold text-[#2c1a0a]">Skills</h1>
          <p className="text-[#b89a68] text-sm mt-1 font-semibold">Your 10,000-hour mastery collection</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="rounded-full px-5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Skill
        </Button>
      </motion.div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} variant="card" className="h-64" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white rounded-2xl text-center py-20 shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
          <p className="text-5xl mb-4">📚</p>
          <p className="text-[#2c1a0a] font-bold text-lg">No skills yet</p>
          <p className="text-[#b89a68] text-sm mt-1">Start tracking your first mastery journey</p>
          <Button className="mt-5 rounded-full px-6" onClick={() => setShowCreate(true)}>
            Add a Skill
          </Button>
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {categories.map((cat) => {
            const hours = cat.total_seconds / 3600;
            const nextMilestone = getNextMilestone(hours);

            return (
              <motion.div key={cat.id} variants={itemVariants}>
                <div className="group bg-white rounded-2xl overflow-hidden shadow-[0_2px_16px_rgba(0,0,0,0.07),_0_1px_4px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_32px_rgba(0,0,0,0.12),_0_2px_8px_rgba(0,0,0,0.06)] transition-all duration-300 hover:-translate-y-0.5">
                  {/* Pinterest Pin Image Area */}
                  <div
                    className="h-28 flex items-center justify-center relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${cat.color}18 0%, ${cat.color}30 100%)`,
                    }}
                  >
                    <span className="text-5xl select-none">{cat.icon}</span>

                    {/* Action buttons on hover */}
                    <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
                      <button
                        onClick={() => setEditTarget(cat)}
                        className="w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-stone-50 transition-colors"
                        aria-label="Edit"
                      >
                        <svg className="w-3.5 h-3.5 text-[#9a7850]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setDeleteTarget(cat)}
                        className="w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-red-50 transition-colors"
                        aria-label="Delete"
                      >
                        <svg className="w-3.5 h-3.5 text-[#b89a68] hover:text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    {/* Bottom accent line */}
                    <div
                      className="absolute bottom-0 left-0 right-0 h-0.5"
                      style={{ backgroundColor: cat.color, opacity: 0.4 }}
                    />
                  </div>

                  {/* Card Content */}
                  <div className="p-4">
                    {/* Name + hours */}
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-bold text-[#2c1a0a] text-base leading-tight">{cat.name}</p>
                        <p className="text-xs text-[#b89a68] mt-0.5 tabular-nums">{formatHours(cat.total_seconds)} logged</p>
                      </div>
                      <span
                        className="text-sm font-bold tabular-nums px-2 py-0.5 rounded-full text-white flex-shrink-0 ml-2"
                        style={{ backgroundColor: cat.color }}
                      >
                        {Math.round(cat.progress_percent)}%
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="mb-3">
                      <ProgressBar percent={cat.progress_percent} color={cat.color} height="h-1.5" />
                      <div className="flex justify-between mt-1.5">
                        <span className="text-[10px] text-[#b89a68] tabular-nums">{formatHours(cat.total_seconds)}</span>
                        <span className="text-[10px] text-[#b89a68]">1000h</span>
                      </div>
                    </div>

                    {/* Next milestone */}
                    {nextMilestone ? (
                      <div
                        className="rounded-xl px-3 py-2 mb-3"
                        style={{ backgroundColor: cat.color + '10' }}
                      >
                        <p className="text-xs font-medium" style={{ color: cat.color }}>
                          Next: <span className="font-bold">{nextMilestone}h</span>
                          <span className="opacity-70 ml-1">
                            ({(nextMilestone - hours).toFixed(1)}h to go)
                          </span>
                        </p>
                      </div>
                    ) : (
                      <div className="bg-emerald-50 rounded-xl px-3 py-2 mb-3">
                        <p className="text-xs text-emerald-700 font-bold">🎉 Mastery achieved!</p>
                      </div>
                    )}

                    {/* View button */}
                    <Link to={`/categories/${cat.id}`}>
                      <button className="w-full py-2 rounded-xl text-xs font-semibold text-[#9a7850] hover:text-[#2c1a0a] bg-stone-50 hover:bg-stone-100 transition-colors">
                        View Details →
                      </button>
                    </Link>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Skill">
        <CategoryForm
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setShowCreate(false)}
          loading={createMutation.isPending}
          submitLabel="Create Skill"
        />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Skill">
        {editTarget && (
          <CategoryForm
            initial={{ name: editTarget.name, color: editTarget.color, icon: editTarget.icon }}
            onSubmit={(data) => updateMutation.mutate({ id: editTarget.id, data })}
            onCancel={() => setEditTarget(null)}
            loading={updateMutation.isPending}
            submitLabel="Save Changes"
          />
        )}
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Skill" maxWidth="max-w-sm">
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#7a5c38]">
              Delete{' '}
              <span className="font-bold text-[#2c1a0a]">{deleteTarget.name}</span>? This will remove all
              associated tasks and sessions.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
