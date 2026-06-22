import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { ItemForm } from '../components/items/ItemForm';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import type { Item } from '../types';

export function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data: item, isLoading } = useQuery({
    queryKey: ['items', id],
    queryFn: () => apiFetch<Item>(`/api/items/${id}`),
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch(`/api/items/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      toast('Vare slettet');
      navigate('/');
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Feil ved sletting', 'error'),
  });

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  if (!item) return <p className="text-center py-16 text-gray-500">Vare ikke funnet.</p>;

  const canEdit = !!user;
  const canDelete = !!user;

  return (
    <>
      <div className="max-w-lg mx-auto flex flex-col gap-4">
        {item.photo_url && (
          <img src={item.photo_url} alt={item.name} className="w-full rounded-xl object-cover max-h-80" />
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col gap-3">
          <h1 className="text-2xl font-bold">{item.name}</h1>

          {item.description && <p className="text-gray-600 text-sm">{item.description}</p>}

          <div className="flex flex-wrap gap-1">
            {item.category_name && (
              <Badge label={item.category_name} color={item.category_color ?? '#6366f1'} />
            )}
            {item.tags.map((tag) => (
              <Badge key={tag} label={tag} color="#64748b" />
            ))}
          </div>

          <div className="text-sm text-gray-500 flex flex-col gap-1">
            <span>Container: {item.container_name}</span>
            <span>Logget av {item.creator_name}</span>
            <span>{new Date(item.created_at).toLocaleDateString('no-NO')}</span>
          </div>

          <div className="flex gap-2 pt-1">
            {canEdit && (
              <button
                onClick={() => setEditing(true)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl text-sm font-medium transition-colors"
              >
                Rediger
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => { if (confirm('Slett denne varen?')) deleteMutation.mutate(); }}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-sm font-medium transition-colors"
              >
                Slett
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Rediger vare">
        <ItemForm existing={item} onSuccess={() => { setEditing(false); queryClient.invalidateQueries({ queryKey: ['items', id] }); }} />
      </Modal>
    </>
  );
}
