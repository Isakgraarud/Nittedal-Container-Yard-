import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { SearchBar } from '../components/search/SearchBar';
import { ItemGrid } from '../components/items/ItemGrid';
import type { ItemsResponse } from '../types';

export function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ['items', { page: 1, limit: 12 }],
    queryFn: () => apiFetch<ItemsResponse>('/api/items?limit=12'),
  });

  return (
    <div className="flex flex-col gap-6">
      <SearchBar />

      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/browse/containers"
          className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center hover:bg-blue-100 transition-colors"
        >
          <div className="text-sm font-medium text-blue-800">Bla etter container</div>
        </Link>
        <Link
          to="/browse/categories"
          className="bg-purple-50 border border-purple-100 rounded-xl p-4 text-center hover:bg-purple-100 transition-colors"
        >
          <div className="text-sm font-medium text-purple-800">Bla etter kategori</div>
        </Link>
      </div>

      <Link
        to="/log"
        className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors"
      >
        <span className="text-xl leading-none">+</span>
        Legg til vare
      </Link>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Siste varer</h2>
          <Link to="/search" className="text-sm text-blue-600 hover:underline">
            Se alle
          </Link>
        </div>
        <ItemGrid items={data?.results ?? []} loading={isLoading} />
      </div>
    </div>
  );
}
