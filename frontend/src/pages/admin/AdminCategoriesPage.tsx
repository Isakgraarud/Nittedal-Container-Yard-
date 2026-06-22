import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import type { Category } from '../../types';

const PRESET_COLORS = [
  '#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b',
];

function CategoryForm({ existing, onSuccess }: { existing?: Category; onSuccess: () => void }) {
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(existing?.color ?? '#6366f1');
  const toast = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      existing
        ? apiFetch(`/api/categories/${existing.id}`, { method: 'PUT', body: JSON.stringify({ name, color }) })
        : apiFetch('/api/categories', { method: 'POST', body: JSON.stringify({ name, color }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast(existing ? 'Kategori oppdatert' : 'Kategori opprettet');
      onSuccess();
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Feil', 'error'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (name.trim()) mutation.mutate(); }}
      className="flex flex-col gap-3"
    >
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Navn *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Farge</label>
        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
              style={{
                backgroundColor: c,
                borderColor: color === c ? '#1d4ed8' : 'transparent',
              }}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-7 h-7 rounded-full cursor-pointer border border-gray-300"
          />
        </div>
        <div
          className="mt-2 inline-flex px-3 py-1 rounded-full text-white text-xs font-medium"
          style={{ backgroundColor: color }}
        >
          {name || 'Forhåndsvisning'}
        </div>
      </div>
      <button
        type="submit"
        disabled={mutation.isPending}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-2 rounded-xl text-sm font-semibold"
      >
        {mutation.isPending ? 'Lagrer...' : existing ? 'Oppdater' : 'Opprett'}
      </button>
    </form>
  );
}

export function AdminCategoriesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<Category[]>('/api/categories'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast('Kategori slettet');
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Feil', 'error'),
  });

  if (isLoading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Kategorier</h1>
        <button
          onClick={() => setCreating(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700"
        >
          + Ny kategori
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {categories?.map((cat) => (
          <div key={cat.id} className="flex items-center justify-between px-4 py-3 border-b last:border-0">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }} />
              <span className="text-sm font-medium">{cat.name}</span>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(cat)} className="text-xs text-blue-600 hover:underline">Rediger</button>
              <button
                onClick={() => { if (confirm(`Slett "${cat.name}"?`)) deleteMutation.mutate(cat.id); }}
                className="text-xs text-red-500 hover:underline"
              >
                Slett
              </button>
            </div>
          </div>
        ))}
        {!categories?.length && (
          <p className="text-center text-gray-400 py-8 text-sm">Ingen kategorier ennå.</p>
        )}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="Ny kategori">
        <CategoryForm onSuccess={() => setCreating(false)} />
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Rediger kategori">
        {editing && <CategoryForm existing={editing} onSuccess={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
