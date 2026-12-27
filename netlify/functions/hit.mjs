// Shoku – numëron vizitat pa cookies. IP-ja përdoret vetëm për një kod ditor që s'kthehet mbrapsht dhe nuk ruhet.
import crypto from 'node:crypto';
import { rpc } from './cart-redeem.mjs';
const PAGES = ['Ballina', 'Blerja', 'Listat', 'Historia', 'Llogaria', 'Paketat', 'Prezantimi', 'Regjistrimi', 'Kushtet', 'Privatësia'];
const SRC = [[/instagram/, 'Instagram'], [/facebook|fb\.|messenger/, 'Facebook'], [/tiktok/, 'TikTok'], [/whatsapp|wa\.me/, 'WhatsApp'], [/linkedin|lnkd/, 'LinkedIn'], [/snapchat/, 'Snapchat'], [/google/, 'Google'], [/bing/, 'Bing'], [/youtube|youtu\.be/, 'YouTube'], [/t\.co$|twitter|^x\.com/, 'X']];
export default async (req, context) => {
  const no = () => new Response(null, { status: 204 });
  const ua = req.headers.get('user-agent') || '', o = req.headers.get('origin');
  if (req.method !== 'POST' || (o && o !== 'https://shoku.al') || !ua || /bot|crawl|spider|preview|headless|lighthouse|facebookexternalhit|curl|python/i.test(ua)) return no();
  let b; try { b = JSON.parse((await req.text()).slice(0, 500)); } catch { return no(); }
  const page = PAGES.includes(b.p) ? b.p : null; if (b.p && !page) return no();
  const day = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Belgrade' });
  const visitor = crypto.createHmac('sha256', String(process.env.SUPABASE_SERVICE_ROLE_KEY)).update(day + '|' + (context?.ip || '') + '|' + ua).digest('hex').slice(0, 24);
  const app = /Instagram/.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'facebook' : /TikTok|musical_ly|Bytedance/i.test(ua) ? 'tiktok' : '';
  const raw = (app || String(b.s || '')).toLowerCase().replace(/^www\./, '').slice(0, 60), hit = SRC.find(([r]) => r.test(raw));
  const source = hit ? hit[1] : /^[a-z0-9.-]{2,60}$/.test(raw) ? raw : b.a ? 'Ikona në telefon' : null;
  const device = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : 'Kompjuter';
  try { await rpc('web_hit', { v: visitor, p: page, src: source, dev: device, ctry: context?.geo?.country?.code || null }); } catch (e) { if (!/JSON/.test(String(e))) console.log('hit', String(e).slice(0, 200)); }
  return no();
};
export const config = { path: '/api/hit', rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
