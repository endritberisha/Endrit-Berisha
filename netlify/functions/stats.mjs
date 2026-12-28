// Shoku – statistikat, vetëm për emailin te ADMIN_EMAIL (Netlify). Mund të ketë disa, të ndarë me presje.
import { rpc } from './cart-redeem.mjs';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const PER = 200;
// Lista e llogarive, më të rejat para, bashkë me skenimet. Vetëm lexim.
async function clients(page) {
  const base = new URL(String(process.env.SUPABASE_URL).trim()).origin, key = String(process.env.SUPABASE_SERVICE_ROLE_KEY).trim(), h = { apikey: key, authorization: 'Bearer ' + key };
  const r = await fetch(base + '/auth/v1/admin/users?page=' + page + '&per_page=' + PER, { headers: h }); if (!r.ok) throw new Error('users ' + r.status);
  const us = (await r.json()).users || [], w = {};
  const parts = []; for (let i = 0; i < us.length; i += 50) parts.push(us.slice(i, i + 50));
  await Promise.all(parts.map(async (p) => {
    const q = await fetch(base + '/rest/v1/cart_wallets?select=device_id,credits,used,bought&device_id=in.(' + p.map((u) => encodeURIComponent('"u:' + u.id + '"')).join(',') + ')', { headers: h }); if (!q.ok) throw new Error('wallets ' + q.status);
    for (const x of await q.json()) w[x.device_id.slice(2)] = x;
  }));
  const list = us.map((u) => { const m = u.user_metadata || {}, x = w[u.id]; return { name: String(m.full_name || m.name || '').slice(0, 60), email: u.email || '', at: u.created_at, last: u.last_sign_in_at || null, ok: !!u.email_confirmed_at, credits: x ? x.credits : null, used: x ? x.used : 0, bought: x ? x.bought : 0 }; });
  return { list: list.sort((a, b) => (a.at < b.at ? 1 : -1)), more: us.length === PER };
}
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
    if (b.clients) return json(await clients(Math.min(500, Math.max(1, Math.floor(Number(b.clients)) || 1))));
    return json(await rpc('web_stats', { d: [1, 7, 30, 90].includes(b.d) ? b.d : 30 }));
  } catch (e) { console.log('stats', String(e).slice(0, 300)); return json({ error: /rpc 404/.test(String(e)) ? 'sql' : 'server' }, 502); }
};
export const config = { path: '/api/stats', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
