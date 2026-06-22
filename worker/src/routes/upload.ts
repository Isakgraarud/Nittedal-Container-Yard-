import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';
import type { Env, Variables } from '../types';

const upload = new Hono<{ Bindings: Env; Variables: Variables }>();

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

upload.post('/', authMiddleware, async (c) => {
  const formData = await c.req.formData();
  const rawFile = formData.get('file');

  if (!rawFile || typeof rawFile === 'string') {
    return c.json({ error: 'No file provided' }, 400);
  }

  const file = rawFile as unknown as { type: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> };
  const contentType = file.type || 'image/jpeg';
  const ext = ALLOWED_TYPES[contentType];

  if (!ext) {
    return c.json({ error: 'Unsupported file type. Use JPEG, PNG, WebP, or HEIC.' }, 400);
  }

  const maxBytes = 20 * 1024 * 1024;
  if (file.size > maxBytes) {
    return c.json({ error: 'File too large (max 20 MB)' }, 400);
  }

  const key = `items/${crypto.randomUUID()}.${ext}`;
  const buffer = await file.arrayBuffer();

  await c.env.IMAGES.put(key, buffer, {
    httpMetadata: { contentType },
  });

  const url = `${c.env.R2_PUBLIC_BASE_URL}/${key}`;
  return c.json({ key, url }, 201);
});

export default upload;
