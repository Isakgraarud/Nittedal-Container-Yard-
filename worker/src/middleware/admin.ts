import { createMiddleware } from 'hono/factory';
import type { Env, Variables } from '../types';

export const adminMiddleware = createMiddleware<{ Bindings: Env; Variables: Variables }>(
  async (c, next) => {
    const user = c.get('user');
    if (user.role !== 'admin') {
      return c.json({ error: 'Forbidden' }, 403);
    }
    await next();
  }
);
