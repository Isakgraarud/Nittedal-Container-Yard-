import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';
import type { Env, Variables } from '../types';

const containers = new Hono<{ Bindings: Env; Variables: Variables }>();

containers.get('/', authMiddleware, async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT c.*, COUNT(i.id) as item_count
     FROM containers c
     LEFT JOIN items i ON i.container_id = c.id
     GROUP BY c.id
     ORDER BY c.name ASC`
  ).all();
  return c.json(rows.results);
});

containers.get('/:id', authMiddleware, async (c) => {
  const { id } = c.req.param();
  const container = await c.env.DB.prepare('SELECT * FROM containers WHERE id = ?').bind(id).first();
  if (!container) return c.json({ error: 'Not found' }, 404);

  const items = await c.env.DB.prepare(
    `SELECT i.*, GROUP_CONCAT(t.tag, ',') as tags,
            cat.name as category_name, cat.color as category_color
     FROM items i
     LEFT JOIN item_tags t ON t.item_id = i.id
     LEFT JOIN categories cat ON cat.id = i.category_id
     WHERE i.container_id = ?
     GROUP BY i.id
     ORDER BY i.created_at DESC`
  )
    .bind(id)
    .all();

  const r2Base = c.env.R2_PUBLIC_BASE_URL;
  const itemsWithUrls = items.results.map((item: Record<string, unknown>) => ({
    ...item,
    tags: item['tags'] ? String(item['tags']).split(',') : [],
    photo_url: item['photo_key'] ? `${r2Base}/${item['photo_key']}` : null,
  }));

  return c.json({ ...container, items: itemsWithUrls });
});

containers.post('/', authMiddleware, adminMiddleware, async (c) => {
  const { name, location } = await c.req.json<{ name: string; location: string }>();
  if (!name?.trim() || !location?.trim()) {
    return c.json({ error: 'name and location are required' }, 400);
  }

  const result = await c.env.DB.prepare(
    'INSERT INTO containers (name, location) VALUES (?, ?) RETURNING *'
  )
    .bind(name.trim(), location.trim())
    .first();

  return c.json(result, 201);
});

containers.put('/:id', authMiddleware, adminMiddleware, async (c) => {
  const { id } = c.req.param();
  const { name, location } = await c.req.json<{ name?: string; location?: string }>();

  const existing = await c.env.DB.prepare('SELECT id FROM containers WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Not found' }, 404);

  const result = await c.env.DB.prepare(
    `UPDATE containers SET
       name = COALESCE(?, name),
       location = COALESCE(?, location),
       updated_at = datetime('now')
     WHERE id = ? RETURNING *`
  )
    .bind(name?.trim() ?? null, location?.trim() ?? null, id)
    .first();

  return c.json(result);
});

containers.delete('/:id', authMiddleware, adminMiddleware, async (c) => {
  const { id } = c.req.param();

  const count = await c.env.DB.prepare('SELECT COUNT(*) as count FROM items WHERE container_id = ?')
    .bind(id)
    .first<{ count: number }>();

  if ((count?.count ?? 0) > 0) {
    return c.json({ error: 'Cannot delete container with items in it' }, 409);
  }

  await c.env.DB.prepare('DELETE FROM containers WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

export default containers;
