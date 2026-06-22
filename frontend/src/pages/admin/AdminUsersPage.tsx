import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { User } from '../../types';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiFetch<User[]>('/api/admin/users'),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'admin' | 'user' }) =>
      apiFetch(`/api/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast('Rolle oppdatert');
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Feil', 'error'),
  });

  if (isLoading) return <div className="flex justify-center py-16"><Spinner /></div>;

  return (
    <>
      <h1 className="text-xl font-bold mb-4">Brukere</h1>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {users?.map((u) => (
          <div key={u.id} className="flex items-center justify-between px-4 py-3 border-b last:border-0">
            <div className="flex items-center gap-3">
              {u.picture_url && (
                <img src={u.picture_url} alt={u.name} className="w-8 h-8 rounded-full" />
              )}
              <div>
                <p className="text-sm font-medium">{u.name}</p>
                <p className="text-xs text-gray-400">{u.email}</p>
              </div>
            </div>
            <select
              value={u.role}
              disabled={u.id === currentUser?.id}
              onChange={(e) => roleMutation.mutate({ id: u.id, role: e.target.value as 'admin' | 'user' })}
              className="border border-gray-300 rounded-lg px-2 py-1 text-sm disabled:opacity-50"
            >
              <option value="user">Bruker</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        ))}
        {!users?.length && (
          <p className="text-center text-gray-400 py-8 text-sm">Ingen brukere ennå.</p>
        )}
      </div>
    </>
  );
}
