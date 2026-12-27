// Shoku – statistikat, vetëm për emailin te ADMIN_EMAIL (Netlify). Mund të ketë disa, të ndarë me presje.
import { rpc } from './cart-redeem.mjs';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const admins = String(process.env.ADMIN_EMAIL || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  if (!admins.length) return json({ error: 'setup' }, 503);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''); if (!token) return json({ error: 'auth' }, 401);
  let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  try {
    const u = await fetch(new URL(String(process.env.SUPABASE_URL).trim()).origin + '/auth/v1/user', { headers: { apikey: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: 'Bearer ' + token } });
    if (!u.ok) return json({ error: 'auth' }, 401);
    const me = await u.json(); if (!me.email_confirmed_at || !admins.includes(String(me.email).toLowerCase())) return json({ error: 'forbidden' }, 403);
    return json(await rpc('web_stats', { d: [1, 7, 30, 90].includes(b.d) ? b.d : 30 }));
  } catch (e) { console.log('stats', String(e).slice(0, 300)); return json({ error: /rpc 404/.test(String(e)) ? 'sql' : 'server' }, 502); }
};
export const config = { path: '/api/stats', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
