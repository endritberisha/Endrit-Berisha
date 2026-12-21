// Shoku – pronari i shkruan klientit nga paneli (Netlify Function)
// Kërkon hyrjen e pronarit (token-i i Supabase). Mesazhi dërgohet përmes WhatsApp Cloud API.
const GRAPH = 'https://graph.facebook.com/v21.0';
const OWNER_PAUSE_MIN = 120;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const base = () => new URL(String(process.env.SUPABASE_URL || '').trim()).origin;
async function db(path, { method = 'GET', body, prefer } = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' };
  if (prefer) headers.prefer = prefer;
  const r = await fetch(base() + '/rest/v1/' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error('db ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'auth' }, 401);
  let input; try { input = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  const text = String(input.text || '').trim().slice(0, 2000);
  if (!text || !input.conversation_id) return json({ error: 'bad' }, 400);

  // kush është pronari
  const u = await fetch(base() + '/auth/v1/user', { headers: { apikey: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: 'Bearer ' + token } });
  if (!u.ok) return json({ error: 'auth' }, 401);
  const user = await u.json();

  const conv = (await db(`conversations?id=eq.${encodeURIComponent(input.conversation_id)}&select=*`))[0];
  if (!conv) return json({ error: 'not_found' }, 404);
  const biz = (await db(`businesses?id=eq.${conv.business_id}&select=id,owner_email,whatsapp_phone_number_id`))[0];
  const member = (await db(`business_users?business_id=eq.${conv.business_id}&user_id=eq.${user.id}&select=user_id`)).length > 0;
  const owner = biz && biz.owner_email && user.email && biz.owner_email.toLowerCase() === user.email.toLowerCase();
  if (!member && !owner) return json({ error: 'forbidden' }, 403);
  if (!biz.whatsapp_phone_number_id) return json({ error: 'no_whatsapp' }, 409);

  // WhatsApp lejon mesazh të lirë vetëm brenda 24 orëve nga mesazhi i fundit i klientit
  const last = (await db(`messages?conversation_id=eq.${conv.id}&role=eq.customer&order=created_at.desc&limit=1&select=created_at`))[0];
  if (!last || Date.now() - new Date(last.created_at).getTime() > 24 * 3600000) return json({ error: 'window' }, 409);

  const r = await fetch(`${GRAPH}/${biz.whatsapp_phone_number_id}/messages`, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + process.env.WA_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: conv.customer_phone, type: 'text', text: { body: text } })
  });
  if (!r.ok) { console.log('send', r.status, (await r.text()).slice(0, 300)); return json({ error: 'whatsapp' }, 502); }

  await db('messages', { method: 'POST', body: { conversation_id: conv.id, business_id: conv.business_id, role: 'owner', body: text }, prefer: 'return=minimal' });
  await db(`conversations?id=eq.${conv.id}`, { method: 'PATCH', body: { status: 'owner', owner_until: new Date(Date.now() + OWNER_PAUSE_MIN * 60000).toISOString(), last_message_at: new Date().toISOString() } });
  return json({ ok: true });
};

export const config = { path: '/api/send' };
