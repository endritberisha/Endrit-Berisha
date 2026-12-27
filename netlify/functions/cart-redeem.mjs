// Cart Total – gjendja e skenimeve dhe aktivizimi i kodeve me kredite
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export async function rpc(fn, args) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(new URL(String(process.env.SUPABASE_URL || '').trim()).origin + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify(args) });
  const t = await r.text(); if (!r.ok) throw new Error('rpc ' + r.status + ' ' + t.slice(0, 200)); return JSON.parse(t);
}
const origin = () => new URL(String(process.env.SUPABASE_URL || '').trim()).origin;
// Kuleta që përdoret: gjithmonë e llogarisë; telefoni shërben që 5 falas të merren një herë. Kthen {id} ose {error, status}.
export async function wallet(req, rawDevice) {
  const device = String(rawDevice || '');
  if (!/^d[a-z0-9]{7,60}$/.test(device)) return { error: 'bad', status: 400 };
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return { error: 'auth', status: 401 }; // pa llogari s'ka skenime
  const u = await fetch(origin() + '/auth/v1/user', { headers: { apikey: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: 'Bearer ' + token } });
  if (!u.ok) return { error: 'auth', status: 401 };
  const user = await u.json();
  if (!user.id) return { error: 'auth', status: 401 };
  return { id: 'u:' + user.id, credits: await rpc('cart_link', { d: device, u: user.id }) };
}
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  let w; try { w = await wallet(req, b.device); } catch (e) { console.log(String(e)); return json({ error: 'db' }, 502); }
  if (w.error) return json({ error: w.error }, w.status);
  if (!b.code) {
    try { return json({ credits: w.credits !== undefined ? w.credits : await rpc('cart_spend', { d: w.id, n: 0 }) }); }
    catch (e) { console.log(String(e)); return json({ error: 'db' }, 502); }
  }
  const code = String(b.code).trim().toUpperCase().replace(/\s+/g, '');
  if (!/^CT-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return json({ error: 'invalid' }, 400);
  const res = await rpc('cart_redeem', { c: code, d: w.id });
  if (res === -1) return json({ error: 'invalid' }, 404);
  if (res === -2) return json({ error: 'used' }, 409);
  return json({ ok: true, credits: res });
};
export const config = { path: '/api/cart-redeem', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
