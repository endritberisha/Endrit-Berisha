// Shoku – pagesa e paketave me Paysera Checkout. Skenimet shtohen vetëm kur vetë Paysera e konfirmon porosinë si "paid".
import crypto from 'node:crypto';
import { rpc, wallet } from './cart-redeem.mjs';
const LIVE = true; // false: vetëm nga shoku.al/#provo-pagesen (ndrysho edhe PAY_LIVE te index.html).
const PACKS = { a: { name: 'Shok', n: 100, cents: 149 }, b: { name: 'Shok i mirë', n: 250, cents: 299 }, c: { name: 'Shok i ngushtë', n: 400, cents: 349 } };
const API = 'https://api.paysera.com', SITE = 'https://shoku.al';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const env = (k) => String(process.env[k] || '').trim();

async function db(path, method = 'GET', body) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const r = await fetch(new URL(env('SUPABASE_URL')).origin + '/rest/v1/cart_orders' + path, { method,
    headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json', prefer: 'return=representation' }, body: body && JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) throw new Error('db ' + r.status + ' ' + t.slice(0, 200)); return t ? JSON.parse(t) : [];
}
let tok = null, until = 0;
export async function token() {
  if (tok && Date.now() < until) return tok;
  const r = await fetch(API + '/auth/realms/Paysera/protocol/openid-connect/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env('PAYSERA_CLIENT_ID'), client_secret: env('PAYSERA_CLIENT_SECRET') }) });
  if (!r.ok) throw new Error('paysera token ' + r.status);
  const j = await r.json(); tok = j.access_token; until = Date.now() + Math.max(30, (j.expires_in || 300) - 60) * 1000; return tok;
}
async function paysera(path, body) {
  const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json', accept: 'application/json' }, body: body && JSON.stringify(body) });
  const t = await r.text(); if (!r.ok) { const e = new Error('paysera ' + path.split('/').pop().slice(0, 20) + ' ' + r.status + ' ' + t.slice(0, 300)); e.status = r.status; throw e; } return JSON.parse(t);
}
// E pyet Payserën për porosinë dhe, nëse është paguar e plotë, i shton skenimet (një herë).
async function settle(o, isTest) {
  if (o.status === 'paid') return 'paid';
  if (!o.paysera_id) return 'pending';
  const p = await paysera('/merchant-order/integration/v1/orders/' + encodeURIComponent(o.paysera_id));
  if (p.status === 'paid') {
    if (p.reference !== o.ref || p.currency !== 'EUR' || Number(p.amount) !== o.cents || !(Number(p.amount_paid) >= o.cents)) { console.log('pay mismatch', o.ref, p.reference, p.amount, p.amount_paid, p.currency); return 'pending'; }
    // Pagesë prove (Test Mode te Paysera): shënohet si provë dhe jep skenime vetëm një herë për llogari.
    if (LIVE && (isTest || p.is_test === true)) {
      if (!o.test) await db('?ref=eq.' + o.ref, 'PATCH', { test: true });
      if ((await db('?user_id=eq.' + encodeURIComponent(o.user_id) + '&test=is.true&status=eq.paid&select=ref&limit=1')).length) return 'pending';
    }
    if (await rpc('cart_paid', { r: o.ref }) < 0) throw new Error('order missing');
    return 'paid';
  }
  return /^cancell?ed$/.test(p.status) ? 'canceled' : 'pending';
}
const find = async (ref) => /^SH-[A-F0-9]{16}$/.test(ref || '') ? (await db('?ref=eq.' + ref + '&limit=1'))[0] : null;

// Njoftimi nga Paysera, i nënshkruar me Client Secret.
async function hook(req, url) {
  const raw = Buffer.from(await req.arrayBuffer()), secret = env('PAYSERA_CLIENT_SECRET');
  const want = crypto.createHmac('sha256', secret).update(raw).digest(), got = Buffer.from(req.headers.get('x-paysera-signature') || '', 'hex');
  if (!secret || got.length !== want.length || !crypto.timingSafeEqual(got, want)) return json({ error: 'signature' }, 401);
  const o = await find(url.searchParams.get('ref'));
  let t = false; try { t = /"is_test"\s*:\s*true/.test(raw.toString('utf8')); } catch {}
  if (o && o.status === 'paid' && t && !o.test) await db('?ref=eq.' + o.ref, 'PATCH', { test: true });
  if (o) await settle(o, t);
  return json({ ok: true });
}
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const url = new URL(req.url);
  try {
    if (url.pathname === '/api/pay-hook') return await hook(req, url);
    let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400); }
    const w = await wallet(req, b.device);
    if (w.error) return json({ error: w.error }, w.status);
    const uid = w.id.slice(2);
    if (b.check) {
      const o = await find(String(b.check));
      if (!o || o.user_id !== uid) return json({ error: 'missing' }, 404);
      const status = await settle(o);
      return json({ status, added: o.credits, credits: status === 'paid' ? await rpc('cart_spend', { d: w.id, n: 0 }) : w.credits });
    }
    const k = Object.hasOwn(PACKS, b.pack) ? PACKS[b.pack] : null;
    if (!k) return json({ error: 'bad' }, 400);
    if (!LIVE && b.test !== true) return json({ error: 'off' }, 403);
    const ref = 'SH-' + crypto.randomBytes(8).toString('hex').toUpperCase();
    await db('', 'POST', { ref, user_id: uid, pack: b.pack, credits: k.n, cents: k.cents, test: !LIVE });
    const ord = await paysera('/merchant-order/integration/v1/orders', {
      redirect_urls: { success_url: SITE + '/?pagesa=' + ref, failure_url: SITE + '/?pagesa=' + ref + '&jo=1', callback_url: SITE + '/api/pay-hook?ref=' + ref },
      purchase: { reference: ref, amount: k.cents, currency: 'EUR' }, metadata: { referrer: SITE } });
    await db('?ref=eq.' + ref, 'PATCH', { paysera_id: ord.order_id });
    const link = (language) => paysera('/checkout-payment-link/integration/v1/payment-links', { order_id: ord.order_id, name: 'Shoku: ' + k.n + ' skenime', lifetime: 3600, experience: { language }, purchase: { amount: k.cents } });
    const l = await link('sq').catch((e) => { if (e.status === 400 || e.status === 422) return link('en'); throw e; });
    if (!/^https:\/\/([\w-]+\.)*paysera\.com\//.test(l.payment_URL || '')) throw new Error('link ' + String(l.payment_URL).slice(0, 80));
    return json({ ref, url: l.payment_URL });
  } catch (e) { console.log('pay', String(e)); return json({ error: 'server' }, 502); }
};
export const config = { path: ['/api/pay', '/api/pay-hook'], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
