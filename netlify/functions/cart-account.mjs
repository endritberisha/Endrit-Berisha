// Shoku – fshirja e llogarisë nga vetë përdoruesi
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  if (!token) return json({ error: 'auth' }, 401);
  if (b.delete !== true) return json({ error: 'bad' }, 400);
  const base = new URL(String(process.env.SUPABASE_URL || '').trim()).origin, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const admin = { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' };
  try {
    const u = await fetch(base + '/auth/v1/user', { headers: { apikey: process.env.SUPABASE_ANON_KEY || key, authorization: 'Bearer ' + token } });
    if (!u.ok) return json({ error: 'auth' }, 401);
    const user = await u.json(); if (!user.id) return json({ error: 'auth' }, 401);
    // llogaritë që menaxhojnë një biznes në panel s'fshihen nga këtu
    const get = async (p) => { const r = await fetch(base + '/rest/v1/' + p, { headers: admin }); if (!r.ok) throw new Error('db ' + r.status); return r.json(); };
    const biz = (await get(`business_users?user_id=eq.${user.id}&select=user_id&limit=1`)).length || (user.email && (await get(`businesses?owner_email=ilike.${encodeURIComponent(user.email.replace(/[%_*\\]/g, '\\$&'))}&select=id&limit=1`)).length);
    if (biz) return json({ error: 'business' }, 409);
    const d = await fetch(base + '/auth/v1/admin/users/' + user.id, { method: 'DELETE', headers: admin });
    if (!d.ok) throw new Error('auth delete ' + d.status);
    await fetch(base + '/rest/v1/cart_wallets?device_id=eq.' + encodeURIComponent('u:' + user.id), { method: 'DELETE', headers: admin });
    return json({ ok: true });
  } catch (e) { console.log(String(e)); return json({ error: 'server' }, 502); }
};
export const config = { path: '/api/cart-account', rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
