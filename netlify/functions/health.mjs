import { token } from './pay.mjs';
// Kontroll i shpejtë: a është lidhur databaza? Nuk tregon të dhëna, vetëm numra.
export default async () => {
  const raw = process.env.SUPABASE_URL || '', url = raw ? new URL(raw.trim()).origin : '', key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const out = { supabase_url: !!url, service_key: !!key, anon_key: !!process.env.SUPABASE_ANON_KEY,
    paysera: Object.fromEntries(['PROJECT_ID', 'SIGN_PASSWORD', 'CLIENT_ID', 'CLIENT_SECRET'].map((k) => [k.toLowerCase(), !!(process.env['PAYSERA_' + k] || '').trim()])) };
  if (url && key) {
    try {
      const r = await fetch(url + '/rest/v1/businesses?select=id', { headers: { apikey: key, Authorization: 'Bearer ' + key, Prefer: 'count=exact', Range: '0-0' } });
      out.db = r.ok ? 'ok' : 'error ' + r.status;
      out.businesses = Number((r.headers.get('content-range') || '').split('/')[1] || 0);
      if (!r.ok) out.detail = (await r.text()).slice(0, 200);
      const c = await fetch(url + '/rest/v1/cart_wallets?select=credits&limit=1', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
      out.skenimet = c.ok ? 'ok' : 'mungon cart-total-kreditet.sql (' + c.status + ')';
      const l = await fetch(url + '/rest/v1/cart_data?select=updated_at&limit=1', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
      out.listat = l.ok ? 'ok' : 'mungon shoku-listat.sql (' + l.status + ')';
      const o = await fetch(url + '/rest/v1/cart_orders?select=status&limit=1', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
      out.pagesat = o.ok ? 'ok' : 'mungon shoku-pagesat.sql (' + o.status + ')';
      const v = await fetch(url + '/rest/v1/web_visits?select=id&limit=1', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
      out.statistikat = !v.ok ? 'mungon shoku-statistikat.sql (' + v.status + ')' : (process.env.ADMIN_EMAIL || '').trim() ? 'ok' : 'mungon ADMIN_EMAIL';
    } catch (e) { out.db = 'unreachable'; }
  }
  if (out.paysera.client_id && out.paysera.client_secret) out.paysera.lidhja = await token().then(() => 'ok', (e) => String(e.message).slice(0, 60));
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
};
export const config = { path: '/api/health' };
