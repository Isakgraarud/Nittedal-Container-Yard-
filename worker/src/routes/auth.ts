import { Hono } from 'hono';
import { setCookie, deleteCookie } from 'hono/cookie';
import { authMiddleware } from '../middleware/auth';
import type { Env, Variables } from '../types';

const auth = new Hono<{ Bindings: Env; Variables: Variables }>();

auth.get('/google', (c) => {
  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: c.env.REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
  });

  const isProduction = c.env.ENVIRONMENT === 'production';
  setCookie(c, 'oauth_state', state, {
    httpOnly: true,
    path: '/',
    sameSite: 'Lax',
    secure: isProduction,
    maxAge: 600,
  });

  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

auth.get('/callback', async (c) => {
  const { code, state, error } = c.req.query();
  console.log('[callback] code:', !!code, 'state:', state?.slice(0, 8), 'error:', error);

  if (error || !code || !state) {
    return c.redirect('/?error=oauth_denied');
  }

  const cookie = c.req.header('Cookie') ?? '';
  const match = cookie.match(/(?:^|;\s*)oauth_state=([^;]+)/);
  const storedState = match?.[1];
  console.log('[callback] storedState match:', storedState === state);

  if (!storedState || storedState !== state) {
    console.log('[callback] state mismatch! stored:', storedState?.slice(0, 8), 'got:', state?.slice(0, 8));
    return c.redirect('/?error=oauth_state_mismatch');
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: c.env.REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenRes.ok) {
    const body = await tokenRes.text();
    console.log('[callback] token exchange failed:', body);
    return c.redirect('/?error=token_exchange_failed');
  }

  const tokenData = await tokenRes.json<{ access_token: string }>();

  const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userInfoRes.ok) {
    return c.redirect('/?error=userinfo_failed');
  }

  const googleUser = await userInfoRes.json<{
    sub: string;
    email: string;
    name: string;
    picture: string;
  }>();

  const countRow = await c.env.DB.prepare('SELECT COUNT(*) as count FROM users').first<{ count: number }>();
  const isFirstUser = (countRow?.count ?? 0) === 0;

  await c.env.DB.prepare(
    `INSERT INTO users (google_id, email, name, picture_url, role)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(google_id) DO UPDATE SET
       email = excluded.email,
       name = excluded.name,
       picture_url = excluded.picture_url`
  )
    .bind(
      googleUser.sub,
      googleUser.email,
      googleUser.name,
      googleUser.picture ?? null,
      isFirstUser ? 'admin' : 'user'
    )
    .run();

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE google_id = ?')
    .bind(googleUser.sub)
    .first<{ id: string }>();

  if (!user) {
    return c.redirect('/?error=user_not_found');
  }

  const sessionToken = crypto.randomUUID() + '-' + crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').split('.')[0];

  await c.env.DB.prepare(
    'INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)'
  )
    .bind(user.id, sessionToken, expiresAt)
    .run();

  const isProduction = c.env.ENVIRONMENT === 'production';
  setCookie(c, 'session', sessionToken, {
    httpOnly: true,
    path: '/',
    sameSite: 'Lax',
    secure: isProduction,
    maxAge: 30 * 24 * 60 * 60,
  });
  deleteCookie(c, 'oauth_state', { path: '/' });

  const origin = c.env.ALLOWED_ORIGIN || 'http://localhost:5173';
  console.log('[callback] SUCCESS for', googleUser.email, '→ redirecting to', origin);
  return c.redirect(origin + '/');
});

auth.post('/logout', authMiddleware, async (c) => {
  const cookie = c.req.header('Cookie') ?? '';
  const match = cookie.match(/(?:^|;\s*)session=([^;]+)/);
  const token = match?.[1];

  if (token) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
  }

  deleteCookie(c, 'session', { path: '/' });
  return c.json({ ok: true });
});

auth.get('/me', authMiddleware, (c) => {
  const user = c.get('user');
  return c.json({
    id: user.id,
    email: user.email,
    name: user.name,
    picture_url: user.picture_url,
    role: user.role,
  });
});

export default auth;
