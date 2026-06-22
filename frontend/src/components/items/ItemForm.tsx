import { useState, useRef, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../api/client';
import { Badge } from '../ui/Badge';
import { Spinner } from '../ui/Spinner';
import { useToast } from '../ui/Toast';
import type { Container, Category, Item } from '../../types';

interface ItemFormProps {
  existing?: Item;
  onSuccess?: (item: Item) => void;
}

export function ItemForm({ existing, onSuccess }: ItemFormProps) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [containerId, setContainerId] = useState(existing?.container_id ?? '');
  const [categoryId, setCategoryId] = useState(existing?.category_id ?? '');
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [photoKey, setPhotoKey] = useState(existing?.photo_key ?? '');
  const [preview, setPreview] = useState(existing?.photo_url ?? '');
  const [uploading, setUploading] = useState(false);

  const { data: containers } = useQuery({
    queryKey: ['containers'],
    queryFn: () => apiFetch<Container[]>('/api/containers'),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<Category[]>('/api/categories'),
  });

  const mutation = useMutation({
    mutationFn: (body: object) =>
      existing
        ? apiFetch<Item>(`/api/items/${existing.id}`, { method: 'PUT', body: JSON.stringify(body) })
        : apiFetch<Item>('/api/items', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: (item) => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      toast(existing ? 'Vare oppdatert' : 'Vare lagt til');
      onSuccess?.(item);
    },
    onError: (err) => {
      toast(err instanceof Error ? err.message : 'Noe gikk galt', 'error');
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ key: string; url: string }>('/api/upload', {
        method: 'POST',
        body: fd,
      });
      setPhotoKey(res.key);
      setPreview(res.url);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Opplasting feilet', 'error');
      setPreview('');
    } finally {
      setUploading(false);
    }
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((prev) => [...prev, t]);
    setTagInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast('Navn er påkrevd', 'error');
    if (!containerId) return toast('Velg en container', 'error');

    mutation.mutate({
      name: name.trim(),
      description: description.trim() || null,
      container_id: containerId,
      category_id: categoryId || null,
      photo_key: photoKey || null,
      tags,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Photo */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Bilde</label>
        {preview && (
          <img src={preview} alt="Preview" className="w-full h-48 object-cover rounded-lg mb-2" />
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full border-2 border-dashed border-gray-300 rounded-lg py-3 text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors flex items-center justify-center gap-2"
          disabled={uploading}
        >
          {uploading ? <Spinner className="w-4 h-4" /> : null}
          {uploading ? 'Laster opp...' : preview ? 'Bytt bilde' : 'Ta eller velg bilde'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Navn *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Hva er dette?"
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Beskrivelse</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Valgfri beskrivelse..."
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      {/* Container */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Container *</label>
        <select
          value={containerId}
          onChange={(e) => setContainerId(e.target.value)}
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Velg container...</option>
          {containers?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.location}
            </option>
          ))}
        </select>
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Ingen kategori</option>
          {categories?.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
            placeholder="Legg til tag..."
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={addTag}
            className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
          >
            Legg til
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <Badge key={tag} label={tag} color="#64748b" onRemove={() => setTags((t) => t.filter((x) => x !== tag))} />
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={mutation.isPending || uploading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {mutation.isPending ? <Spinner className="w-4 h-4 border-white border-t-transparent" /> : null}
        {existing ? 'Oppdater vare' : 'Logg vare'}
      </button>
    </form>
  );
}
