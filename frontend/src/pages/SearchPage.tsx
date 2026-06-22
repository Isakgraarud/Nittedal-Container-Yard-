import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../api/client';
import { SearchBar } from '../components/search/SearchBar';
import { ItemGrid } from '../components/items/ItemGrid';
import type { ItemsResponse } from '../types';

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';

  const { data, isLoading } = useQuery({
    queryKey: ['items', { q }],
    queryFn: () => apiFetch<ItemsResponse>(`/api/items?q=${encodeURIComponent(q)}&limit=50`),
    enabled: q.length > 0,
  });

  return (
    <div className="flex flex-col gap-4">
      <SearchBar />
      {q && (
        <p className="text-sm text-gray-500">
          {data?.results.length ?? 0} treff for <strong>"{q}"</strong>
        </p>
      )}
      <ItemGrid
        items={data?.results ?? []}
        loading={isLoading && q.length > 0}
        emptyMessage={q ? 'Ingen varer funnet.' : 'Skriv noe i søkefeltet.'}
      />
    </div>
  );
}
