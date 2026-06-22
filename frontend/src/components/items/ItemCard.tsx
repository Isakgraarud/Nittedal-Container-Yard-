import { Link } from 'react-router-dom';
import { Badge } from '../ui/Badge';
import type { Item } from '../../types';

export function ItemCard({ item }: { item: Item }) {
  return (
    <Link
      to={`/items/${item.id}`}
      className="block bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden border border-gray-100"
    >
      {item.photo_url ? (
        <img
          src={item.photo_url}
          alt={item.name}
          loading="lazy"
          className="w-full h-40 object-cover"
        />
      ) : (
        <div className="w-full h-40 bg-gray-100 flex items-center justify-center text-sm text-gray-400">
          Ingen bilde
        </div>
      )}
      <div className="p-3">
        <p className="font-semibold text-gray-900 truncate">{item.name}</p>
        <p className="text-xs text-gray-500 mt-0.5 truncate">
          {item.container_name}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {item.category_name && (
            <Badge label={item.category_name} color={item.category_color ?? '#6366f1'} />
          )}
          {item.tags.slice(0, 2).map((tag) => (
            <Badge key={tag} label={tag} color="#64748b" />
          ))}
          {item.tags.length > 2 && (
            <span className="text-xs text-gray-400">+{item.tags.length - 2}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
