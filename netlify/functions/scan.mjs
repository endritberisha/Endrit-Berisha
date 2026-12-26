// Cart Total – lexon çmimin nga fotoja e etiketës në raft (Netlify Function)
// Përdor ANTHROPIC_API_KEY që është vendosur te Netlify.
import { rpc, wallet } from './cart-redeem.mjs';
const MODEL = process.env.SCAN_MODEL || 'claude-haiku-5-5';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const tool = {
  name: 'etiketa',
  description: 'Të dhënat e lexuara nga etiketa e çmimit në raft.',
  input_schema: {
    type: 'object',
    properties: {
      found: { type: 'boolean', description: 'false nëse në foto s\'ka etiketë çmimi të lexueshme.' },
      name: { type: 'string', description: 'Emri i produktit, i shkurtër dhe i qartë, p.sh. "Qumësht Vita 1L".' },
      price: { type: 'number', description: 'Çmimi që paguhet për njësinë/copën, në euro. Nëse ka aksion, çmimi i aksionit.' },
      old_price: { type: 'number', description: 'Çmimi i vjetër/i rregullt nëse etiketa tregon aksion.' },
      by_weight: { type: 'boolean', description: 'true nëse çmimi është për kg/litër dhe produkti peshohet (fruta, perime, mish, djathë në peshë).' },
      unit: { type: 'string', enum: ['copë', 'kg', 'l'], description: 'Për çka vlen çmimi.' },
      confidence: { type: 'number', description: '0–1: sa i sigurt je për çmimin.' }
    },
    required: ['found']
  }
};

const PROMPT = `Kjo është foto e etiketës së çmimit në raftin e një marketi në Kosovë (çmimet janë në euro, me presje dhjetore, p.sh. 1,29 €).
Lexo emrin e produktit dhe çmimin. Rregulla:
- Nëse ka çmim për copë dhe çmim për kg/l, merr çmimin për copë, përveç kur produkti shitet me peshë.
- Nëse ka aksion, "price" është çmimi i aksionit dhe "old_price" i vjetri.
- Mos shpik. Nëse çmimi s'lexohet, found=false.
- Emrin shkruaje shkurt, në shqip si në etiketë, pa kode.`;

const rtool = {
  name: 'kuponi',
  description: 'Të dhënat e lexuara nga kuponi fiskal.',
  input_schema: {
    type: 'object',
    properties: {
      found: { type: 'boolean' },
      store: { type: 'string', description: 'Emri i marketit, nëse lexohet.' },
      total: { type: 'number', description: 'Totali për pagesë në euro.' },
      items: { type: 'array', items: { type: 'object', properties: {
        name: { type: 'string' }, qty: { type: 'number', description: 'Sasia ose pesha.' },
        unit_price: { type: 'number' }, line_total: { type: 'number' } }, required: ['name', 'line_total'] } }
    },
    required: ['found']
  }
};
const RPROMPT = `Kjo është foto e një kuponi fiskal nga një market në Kosovë (euro, presje dhjetore). Lexo emrin e marketit, çdo artikull (emri, sasia, çmimi për njësi, totali i rreshtit) dhe totalin për pagesë. Mos shpik: nëse s'lexohet, found=false. Emrat shkruaji si në kupon.`;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: 'config' }, 500);
  let body; try { body = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  const img = String(body.image || '');
  const m = img.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return json({ error: 'bad_image' }, 400);
  if (m[2].length > 2_400_000) return json({ error: 'too_big' }, 413);

  const receipt = body.kind === 'receipt';
  let w; try { w = await wallet(req, body.device); } catch (e) { console.log(String(e)); return json({ error: 'db' }, 502); }
  if (w.error) return json({ error: w.error }, w.status);
  const device = w.id;
  const cost = receipt ? 5 : 1;
  let credits;
  try { credits = await rpc('cart_spend', { d: device, n: cost }); } catch (e) { console.log(String(e)); return json({ error: 'db' }, 502); }
  if (credits < 0) return json({ error: 'no_credits', credits: await rpc('cart_spend', { d: device, n: 0 }).catch(() => 0) }, 402);
  const refund = () => rpc('cart_spend', { d: device, n: -cost }).catch(() => null);
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL, max_tokens: receipt ? 2500 : 300,
      tools: [receipt ? rtool : tool], tool_choice: { type: 'tool', name: receipt ? 'kuponi' : 'etiketa' },
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } },
        { type: 'text', text: receipt ? RPROMPT : PROMPT }
      ] }]
    })
  });
  if (!r.ok) { console.log('scan ai', r.status, (await r.text()).slice(0, 200)); await refund(); return json({ error: 'ai' }, 502); }
  const d = await r.json();
  const out = (d.content || []).find((c) => c.type === 'tool_use');
  const x = out && out.input;
  if (receipt) {
    if (!x || !x.found) { await refund(); return json({ found: false, credits: credits + cost }); }
    const r2 = (n) => (typeof n === 'number' && isFinite(n) ? Math.round(n * 100) / 100 : null);
    return json({ credits, found: true, store: x.store ? String(x.store).slice(0, 60) : null, total: r2(x.total),
      items: (Array.isArray(x.items) ? x.items : []).slice(0, 120).map((i) => ({ name: String(i.name || '').slice(0, 80), qty: r2(i.qty) || 1, unit_price: r2(i.unit_price), line_total: r2(i.line_total) })) });
  }
  if (!x || !x.found || !(x.price > 0)) { await refund(); return json({ found: false, credits: credits + cost }); }
  return json({
    credits,
    found: true,
    name: String(x.name || 'Produkt').slice(0, 80),
    price: Math.round(x.price * 100) / 100,
    old_price: x.old_price > x.price ? Math.round(x.old_price * 100) / 100 : null,
    by_weight: !!x.by_weight,
    unit: ['copë', 'kg', 'l'].includes(x.unit) ? x.unit : 'copë',
    confidence: typeof x.confidence === 'number' ? x.confidence : null
  });
};

export const config = {
  path: '/api/scan',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
