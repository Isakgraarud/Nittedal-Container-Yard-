import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';
import type { Env, Variables } from '../types';

const items = new Hono<{ Bindings: Env; Variables: Variables }>();

items.get('/', authMiddleware, async (c) => {
  const { q, container_id, category_id, page, limit } = c.req.query();
  const pageNum = Math.max(1, parseInt(page ?? '1', 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit ?? '20', 10)));
  const offset = (pageNum - 1) * limitNum;
  const r2Base = c.env.R2_PUBLIC_BASE_URL;

  const conditions: string[] = [];
  const bindings: (string | number)[] = [];

  if (q?.trim()) {
    conditions.push(
      `(i.id IN (SELECT item_id FROM item_tags WHERE tag LIKE '%' || ? || '%') OR i.name LIKE '%' || ? || '%')`
    );
    bindings.push(q.trim(), q.trim());
  }

  if (container_id) {
    conditions.push('i.container_id = ?');
    bindings.push(container_id);
  }

  if (category_id) {
    conditions.push('i.category_id = ?');
    bindings.push(category_id);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await c.env.DB.prepare(
    `SELECT i.*,
            GROUP_CONCAT(t.tag, ',') as tags,
            con.name as container_name,
            cat.name as category_name,
            cat.color as category_color,
            u.name as creator_name
     FROM items i
     LEFT JOIN item_tags t ON t.item_id = i.id
     LEFT JOIN containers con ON con.id = i.container_id
     LEFT JOIN categories cat ON cat.id = i.category_id
     LEFT JOIN users u ON u.id = i.created_by
     ${where}
     GROUP BY i.id
     ORDER BY i.created_at DESC
     LIMIT ? OFFSET ?`
  )
    .bind(...bindings, limitNum, offset)
    .all();

  const results = rows.results.map((item: Record<string, unknown>) => ({
    ...item,
    tags: item['tags'] ? String(item['tags']).split(',') : [],
    photo_url: item['photo_key'] ? `${r2Base}/${item['photo_key']}` : null,
  }));

  return c.json({ results, page: pageNum, limit: limitNum });
});

items.get('/:id', authMiddleware, async (c) => {
  const { id } = c.req.param();
  const r2Base = c.env.R2_PUBLIC_BASE_URL;

  const item = await c.env.DB.prepare(
    `SELECT i.*,
            GROUP_CONCAT(t.tag, ',') as tags,
            con.name as container_name,
            cat.name as category_name,
            cat.color as category_color,
            u.name as creator_name
     FROM items i
     LEFT JOIN item_tags t ON t.item_id = i.id
     LEFT JOIN containers con ON con.id = i.container_id
     LEFT JOIN categories cat ON cat.id = i.category_id
     LEFT JOIN users u ON u.id = i.created_by
     WHERE i.id = ?
     GROUP BY i.id`
  )
    .bind(id)
    .first<Record<string, unknown>>();

  if (!item) return c.json({ error: 'Not found' }, 404);

  return c.json({
    ...item,
    tags: item['tags'] ? String(item['tags']).split(',') : [],
    photo_url: item['photo_key'] ? `${r2Base}/${item['photo_key']}` : null,
  });
});

items.post('/', authMiddleware, async (c) => {
  const user = c.get('user');
  const body = await c.req.json<{
    name: string;
    description?: string;
    container_id: string;
    category_id?: string;
    photo_key?: string;
    tags?: string[];
  }>();

  if (!body.name?.trim()) return c.json({ error: 'name is required' }, 400);
  if (!body.container_id) return c.json({ error: 'container_id is required' }, 400);

  const container = await c.env.DB.prepare('SELECT id FROM containers WHERE id = ?')
    .bind(body.container_id)
    .first();
  if (!container) return c.json({ error: 'Container not found' }, 400);

  const item = await c.env.DB.prepare(
    `INSERT INTO items (name, description, container_id, category_id, photo_key, created_by)
     VALUES (?, ?, ?, ?, ?, ?) RETURNING *`
  )
    .bind(
      body.name.trim(),
      body.description?.trim() ?? null,
      body.container_id,
      body.category_id ?? null,
      body.photo_key ?? null,
      user.id
    )
    .first<{ id: string }>();

  if (!item) return c.json({ error: 'Insert failed' }, 500);

  if (body.tags?.length) {
    const tagValues = body.tags
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .map((tag) => c.env.DB.prepare('INSERT OR IGNORE INTO item_tags (item_id, tag) VALUES (?, ?)').bind(item.id, tag));

    await c.env.DB.batch(tagValues);
  }

  return c.json(item, 201);
});

items.put('/:id', authMiddleware, async (c) => {
  const { id } = c.req.param();
  const user = c.get('user');
  const body = await c.req.json<{
    name?: string;
    description?: string;
    container_id?: string;
    category_id?: string | null;
    photo_key?: string | null;
    tags?: string[];
  }>();

  const existing = await c.env.DB.prepare('SELECT * FROM items WHERE id = ?')
    .bind(id)
    .first<{ created_by: string }>();
  if (!existing) return c.json({ error: 'Not found' }, 404);

  await c.env.DB.prepare(
    `UPDATE items SET
       name = COALESCE(?, name),
       description = CASE WHEN ? IS NOT NULL THEN ? ELSE description END,
       container_id = COALESCE(?, container_id),
       category_id = CASE WHEN ? IS NOT NULL THEN ? ELSE category_id END,
       photo_key = CASE WHEN ? IS NOT NULL THEN ? ELSE photo_key END,
       updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      body.name?.trim() ?? null,
      body.description !== undefined ? 1 : null, body.description?.trim() ?? null,
      body.container_id ?? null,
      body.category_id !== undefined ? 1 : null, body.category_id ?? null,
      body.photo_key !== undefined ? 1 : null, body.photo_key ?? null,
      id
    )
    .run();

  if (body.tags !== undefined) {
    await c.env.DB.prepare('DELETE FROM item_tags WHERE item_id = ?').bind(id).run();
    if (body.tags.length) {
      const tagInserts = body.tags
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .map((tag) => c.env.DB.prepare('INSERT OR IGNORE INTO item_tags (item_id, tag) VALUES (?, ?)').bind(id, tag));
      await c.env.DB.batch(tagInserts);
    }
  }

  const updated = await c.env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(id).first();
  return c.json(updated);
});

items.delete('/:id', authMiddleware, async (c) => {
  const { id } = c.req.param();

  const item = await c.env.DB.prepare('SELECT photo_key FROM items WHERE id = ?')
    .bind(id)
    .first<{ photo_key: string | null }>();
  if (!item) return c.json({ error: 'Not found' }, 404);

  if (item.photo_key) {
    await c.env.IMAGES.delete(item.photo_key);
  }

  await c.env.DB.prepare('DELETE FROM items WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

export default items;
