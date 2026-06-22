import { ItemCard } from './ItemCard';
import { Spinner } from '../ui/Spinner';
import type { Item } from '../../types';

interface ItemGridProps {
  items: Item[];
  loading?: boolean;
  emptyMessage?: string;
}

export function ItemGrid({ items, loading, emptyMessage = 'Ingen varer funnet.' }: ItemGridProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (!items.length) {
    return <p className="text-center text-gray-500 py-16">{emptyMessage}</p>;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
