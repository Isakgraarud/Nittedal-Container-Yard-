import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env, Variables } from './types';
import auth from './routes/auth';
import containers from './routes/containers';
import categories from './routes/categories';
import items from './routes/items';
import upload from './routes/upload';
import admin from './routes/admin';

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

app.use('*', async (c, next) => {
  const allowedOrigins = [
    c.env.ALLOWED_ORIGIN,
    'http://localhost:5173',
    'http://localhost:4173',
  ].filter(Boolean);

  const origin = c.req.header('Origin') ?? '';
  const isAllowed = allowedOrigins.includes(origin);

  return cors({
    origin: isAllowed ? origin : allowedOrigins[0],
    credentials: true,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    maxAge: 86400,
  })(c, next);
});

app.route('/auth', auth);
app.route('/api/containers', containers);
app.route('/api/categories', categories);
app.route('/api/items', items);
app.route('/api/upload', upload);
app.route('/api/admin', admin);

app.get('/', (c) => c.json({ name: 'NittedalLagerLog API', status: 'ok' }));

// Local dev only: serve R2 objects so uploaded photos are visible
app.get('/__r2/*', async (c) => {
  const key = c.req.path.replace('/__r2/', '');
  const obj = await c.env.IMAGES.get(key);
  if (!obj) return c.text('Not found', 404);
  return new Response(obj.body, {
    headers: { 'Content-Type': obj.httpMetadata?.contentType ?? 'application/octet-stream' },
  });
});

export default app;
