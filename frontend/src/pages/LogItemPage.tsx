import { useNavigate } from 'react-router-dom';
import { ItemForm } from '../components/items/ItemForm';
import type { Item } from '../types';

export function LogItemPage() {
  const navigate = useNavigate();

  const handleSuccess = (item: Item) => {
    navigate(`/items/${item.id}`);
  };

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-4">Logg ny vare</h1>
      <ItemForm onSuccess={handleSuccess} />
    </div>
  );
}
