import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { Modal } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import type { Container } from '../../types';

function ContainerForm({
  existing,
  onSuccess,
}: {
  existing?: Container;
  onSuccess: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? '');
  const [location, setLocation] = useState(existing?.location ?? '');
  const toast = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      existing
        ? apiFetch(`/api/containers/${existing.id}`, { method: 'PUT', body: JSON.stringify({ name, location }) })
        : apiFetch('/api/containers', { method: 'POST', body: JSON.stringify({ name, location }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] });
      toast(existing ? 'Container oppdatert' : 'Container opprettet');
      onSuccess();
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Feil', 'error'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (name.trim() && location.trim()) mutation.mutate(); }}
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
        <label className="block text-sm font-medium text-gray-700 mb-1">Lokasjon *</label>
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="F.eks. Rad A, plass 3"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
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

export function AdminContainersPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Container | null>(null);

  const { data: containers, isLoading } = useQuery({
    queryKey: ['containers'],
    queryFn: () => apiFetch<Container[]>('/api/containers'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/containers/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['containers'] });
      toast('Container slettet');
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Kan ikke slette', 'error'),
  });

  if (isLoading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Containere</h1>
        <button
          onClick={() => setCreating(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700"
        >
          + Ny container
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {containers?.map((c) => (
          <div key={c.id} className="flex items-center justify-between px-4 py-3 border-b last:border-0">
            <div>
              <p className="font-medium text-sm">{c.name}</p>
              <p className="text-xs text-gray-400">{c.location}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(c)}
                className="text-xs text-blue-600 hover:underline"
              >
                Rediger
              </button>
              <button
                onClick={() => { if (confirm(`Slett "${c.name}"?`)) deleteMutation.mutate(c.id); }}
                className="text-xs text-red-500 hover:underline"
              >
                Slett
              </button>
            </div>
          </div>
        ))}
        {!containers?.length && (
          <p className="text-center text-gray-400 py-8 text-sm">Ingen containere ennå.</p>
        )}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="Ny container">
        <ContainerForm onSuccess={() => setCreating(false)} />
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Rediger container">
        {editing && <ContainerForm existing={editing} onSuccess={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
