import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../api/client';
import { ItemGrid } from '../components/items/ItemGrid';
import { Spinner } from '../components/ui/Spinner';
import type { Category, ItemsResponse } from '../types';

export function BrowseCategoryPage() {
  const [selected, setSelected] = useState<string | null>(null);

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<Category[]>('/api/categories'),
  });

  const { data: items, isLoading: loadingItems } = useQuery({
    queryKey: ['items', { category_id: selected }],
    queryFn: () => apiFetch<ItemsResponse>(`/api/items?category_id=${selected}&limit=100`),
    enabled: !!selected,
  });

  if (isLoading) {
    return <div className="flex justify-center py-16"><Spinner /></div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Bla etter kategori</h1>

      <div className="flex flex-wrap gap-2">
        {categories?.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelected(cat.id === selected ? null : cat.id)}
            className="px-4 py-2 rounded-xl text-sm font-medium text-white transition-opacity"
            style={{
              backgroundColor: cat.color,
              opacity: selected && selected !== cat.id ? 0.5 : 1,
            }}
          >
            {cat.name}
          </button>
        ))}
        {!categories?.length && (
          <p className="text-gray-400 text-sm">Ingen kategorier opprettet ennå.</p>
        )}
      </div>

      {selected && <ItemGrid items={items?.results ?? []} loading={loadingItems} />}
      {!selected && <p className="text-center text-gray-400 py-12">Velg en kategori ovenfor</p>}
    </div>
  );
}
