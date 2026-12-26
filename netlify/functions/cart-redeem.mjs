// Cart Total – aktivizon një kod Plus/Familja për një pajisje
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const base = () => new URL(String(process.env.SUPABASE_URL || '').trim()).origin + '/rest/v1/';
async function db(path, opt = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(base() + path, { method: opt.method || 'GET', headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json', prefer: 'return=representation' }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const t = await r.text(); if (!r.ok) throw new Error('db ' + r.status + ' ' + t.slice(0, 200)); return t ? JSON.parse(t) : null;
}
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  const code = String(b.code || '').trim().toUpperCase().replace(/\s+/g, '');
  const device = String(b.device || '').slice(0, 64);
  if (!/^CT-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code) || device.length < 8) return json({ error: 'invalid' }, 400);
  const row = (await db(`cart_codes?code=eq.${encodeURIComponent(code)}&select=*`))[0];
  if (!row) return json({ error: 'invalid' }, 404);
  const devs = Array.isArray(row.devices) ? row.devices : (row.device_id ? [row.device_id] : []);
  if (devs.includes(device)) return json({ ok: true, plan: row.plan, expires_at: row.expires_at });
  const max = row.plan === 'familja' ? 5 : 1;
  if (devs.length >= max) return json({ error: 'used' }, 409);
  const exp = row.expires_at || new Date(Date.now() + row.days * 86400000).toISOString();
  const up = await db(`cart_codes?code=eq.${encodeURIComponent(code)}${devs.length ? '' : '&redeemed_at=is.null'}`, { method: 'PATCH', body: { redeemed_at: row.redeemed_at || new Date().toISOString(), device_id: row.device_id || device, devices: [...devs, device], expires_at: exp } });
  if (!up || !up.length) return json({ error: 'used' }, 409);
  return json({ ok: true, plan: row.plan, expires_at: exp });
};
export const config = { path: '/api/cart-redeem', rateLimit: { windowLimit: 10, windowSize: 300, aggregateBy: ['ip', 'domain'] } };
