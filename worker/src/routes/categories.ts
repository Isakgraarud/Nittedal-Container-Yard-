import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';
import type { Env, Variables } from '../types';

const categories = new Hono<{ Bindings: Env; Variables: Variables }>();

categories.get('/', authMiddleware, async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM categories ORDER BY name ASC').all();
  return c.json(rows.results);
});

categories.post('/', authMiddleware, adminMiddleware, async (c) => {
  const { name, color } = await c.req.json<{ name: string; color?: string }>();
  if (!name?.trim()) return c.json({ error: 'name is required' }, 400);

  const result = await c.env.DB.prepare(
    'INSERT INTO categories (name, color) VALUES (?, ?) RETURNING *'
  )
    .bind(name.trim(), color ?? '#6366f1')
    .first();

  return c.json(result, 201);
});

categories.put('/:id', authMiddleware, adminMiddleware, async (c) => {
  const { id } = c.req.param();
  const { name, color } = await c.req.json<{ name?: string; color?: string }>();

  const existing = await c.env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Not found' }, 404);

  const result = await c.env.DB.prepare(
    `UPDATE categories SET
       name = COALESCE(?, name),
       color = COALESCE(?, color)
     WHERE id = ? RETURNING *`
  )
    .bind(name?.trim() ?? null, color ?? null, id)
    .first();

  return c.json(result);
});

categories.delete('/:id', authMiddleware, adminMiddleware, async (c) => {
  const { id } = c.req.param();
  await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

export default categories;
