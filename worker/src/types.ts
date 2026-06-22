export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN: string;
  REDIRECT_URI: string;
  R2_PUBLIC_BASE_URL: string;
  ENVIRONMENT: string;
}

export interface User {
  id: string;
  google_id: string;
  email: string;
  name: string;
  picture_url: string | null;
  role: 'admin' | 'user';
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
  created_at: string;
}

export interface Container {
  id: string;
  name: string;
  location: string;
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
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ItemWithDetails extends Item {
  tags: string[];
  container_name: string;
  category_name: string | null;
  category_color: string | null;
  photo_url: string | null;
  creator_name: string;
}

export type Variables = {
  user: User;
};
