// Cart Total – gjendja e skenimeve dhe aktivizimi i kodeve me kredite
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export async function rpc(fn, args) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(new URL(String(process.env.SUPABASE_URL || '').trim()).origin + '/rest/v1/rpc/' + fn, {
    method: 'POST', headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify(args) });
  const t = await r.text(); if (!r.ok) throw new Error('rpc ' + r.status + ' ' + t.slice(0, 200)); return JSON.parse(t);
}
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  const device = String(b.device || '').slice(0, 64);
  if (device.length < 8) return json({ error: 'bad' }, 400);
  if (!b.code) return json({ credits: await rpc('cart_spend', { d: device, n: 0 }) });
  const code = String(b.code).trim().toUpperCase().replace(/\s+/g, '');
  if (!/^CT-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return json({ error: 'invalid' }, 400);
  const res = await rpc('cart_redeem', { c: code, d: device });
  if (res === -1) return json({ error: 'invalid' }, 404);
  if (res === -2) return json({ error: 'used' }, 409);
  return json({ ok: true, credits: res });
};
export const config = { path: '/api/cart-redeem', rateLimit: { windowLimit: 20, windowSize: 300, aggregateBy: ['ip', 'domain'] } };
