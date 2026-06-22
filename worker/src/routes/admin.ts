import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth';
import { adminMiddleware } from '../middleware/admin';
import type { Env, Variables } from '../types';

const admin = new Hono<{ Bindings: Env; Variables: Variables }>();

admin.get('/users', authMiddleware, adminMiddleware, async (c) => {
  const rows = await c.env.DB.prepare(
    'SELECT id, email, name, picture_url, role, created_at FROM users ORDER BY created_at ASC'
  ).all();
  return c.json(rows.results);
});

admin.put('/users/:id/role', authMiddleware, adminMiddleware, async (c) => {
  const { id } = c.req.param();
  const { role } = await c.req.json<{ role: 'admin' | 'user' }>();

  if (role !== 'admin' && role !== 'user') {
    return c.json({ error: 'role must be "admin" or "user"' }, 400);
  }

  const currentUser = c.get('user');
  if (currentUser.id === id && role === 'user') {
    return c.json({ error: 'Cannot demote yourself' }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'User not found' }, 404);

  const updated = await c.env.DB.prepare(
    'UPDATE users SET role = ? WHERE id = ? RETURNING id, email, name, role'
  )
    .bind(role, id)
    .first();

  return c.json(updated);
});

export default admin;
