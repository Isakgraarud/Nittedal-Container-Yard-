import { createMiddleware } from 'hono/factory';
import type { Env, Variables } from '../types';

export const authMiddleware = createMiddleware<{ Bindings: Env; Variables: Variables }>(
  async (c, next) => {
    const cookie = c.req.header('Cookie') ?? '';
    const match = cookie.match(/(?:^|;\s*)session=([^;]+)/);
    const token = match?.[1];

    if (!token) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const row = await c.env.DB.prepare(
      `SELECT s.*, u.id as uid, u.google_id, u.email, u.name, u.picture_url, u.role, u.created_at as user_created_at
       FROM sessions s JOIN users u ON s.user_id = u.id
       WHERE s.token = ? AND s.expires_at > datetime('now')`
    )
      .bind(token)
      .first<Record<string, unknown>>();

    if (!row) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    c.set('user', {
      id: row['uid'] as string,
      google_id: row['google_id'] as string,
      email: row['email'] as string,
      name: row['name'] as string,
      picture_url: row['picture_url'] as string | null,
      role: row['role'] as 'admin' | 'user',
      created_at: row['user_created_at'] as string,
    });

    await next();
  }
);
