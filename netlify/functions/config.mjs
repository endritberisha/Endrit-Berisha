// Konfigurimi publik për panelin: adresa e Supabase dhe çelësi publik (anon/publishable).
// Çelësi publik është i destinuar për shfletues; siguria vjen nga rregullat RLS në databazë.
export default async () => new Response(JSON.stringify({
  url: process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL.trim()).origin : null,
  anonKey: process.env.SUPABASE_ANON_KEY || null
}), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const config = { path: '/api/config' };
