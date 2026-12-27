// Konfigurimi publik për panelin: adresa e Supabase dhe çelësi publik (anon/publishable).
// Çelësi publik është i destinuar për shfletues; siguria vjen nga rregullat RLS në databazë.
// ID publike e Google-it (jo secret). Ndizet pasi https://shoku.al/ të jetë te Authorized redirect URIs.
const GOOGLE_ID = '147064231629-0nfhf6k52qbkt2tgeh5lnu3ctbap6mn4.apps.googleusercontent.com', GOOGLE_DIRECT = false;
export default async () => new Response(JSON.stringify({
  url: process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL.trim()).origin : null,
  anonKey: process.env.SUPABASE_ANON_KEY || null,
  google: GOOGLE_DIRECT ? GOOGLE_ID : null
}), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const config = { path: '/api/config' };
