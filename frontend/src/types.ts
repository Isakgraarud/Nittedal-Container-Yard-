export interface User {
  id: string;
  email: string;
  name: string;
  picture_url: string | null;
  role: 'admin' | 'user';
}

export interface Container {
  id: string;
  name: string;
  location: string;
  item_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Item {
  id: string;
  name: string;
  description: string | null;
  container_id: string;
  category_id: string | null;
  photo_key: string | null;
  photo_url: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  tags: string[];
  container_name: string;
  category_name: string | null;
  category_color: string | null;
  creator_name: string;
}

export interface ItemsResponse {
  results: Item[];
  page: number;
  limit: number;
}
