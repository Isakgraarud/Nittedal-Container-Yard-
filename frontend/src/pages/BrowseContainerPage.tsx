import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../api/client';
import { ItemGrid } from '../components/items/ItemGrid';
import { Spinner } from '../components/ui/Spinner';
import type { Container, ItemsResponse } from '../types';

export function BrowseContainerPage() {
  const [selected, setSelected] = useState<string | null>(null);

  const { data: containers, isLoading: loadingContainers } = useQuery({
    queryKey: ['containers'],
    queryFn: () => apiFetch<Container[]>('/api/containers'),
  });

  const { data: items, isLoading: loadingItems } = useQuery({
    queryKey: ['items', { container_id: selected }],
    queryFn: () => apiFetch<ItemsResponse>(`/api/items?container_id=${selected}&limit=100`),
    enabled: !!selected,
  });

  if (loadingContainers) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Bla etter container</h1>

      <div className="flex flex-wrap gap-2">
        {containers?.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelected(c.id === selected ? null : c.id)}
            className={`px-4 py-2 rounded-xl border text-sm font-medium transition-colors ${
              selected === c.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
            }`}
          >
            {c.name}
            {c.item_count != null && (
              <span className="ml-1.5 text-xs opacity-70">({c.item_count})</span>
            )}
          </button>
        ))}
      </div>

      {selected && (
        <>
          <p className="text-sm text-gray-500">
            {containers?.find((c) => c.id === selected)?.location}
          </p>
          <ItemGrid items={items?.results ?? []} loading={loadingItems} />
        </>
      )}

      {!selected && (
        <p className="text-center text-gray-400 py-12">Velg en container ovenfor</p>
      )}
    </div>
  );
}
