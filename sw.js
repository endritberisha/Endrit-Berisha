// Shoku: aplikacioni hapet edhe me rrjet të dobët në market. Rrjeti i pari, kopja e ruajtur vetëm kur s'ka lidhje.
const C = 'shoku-2';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(['/', '/shoku-app-180.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
const save = (key, r) => { if (r.ok) { const k = r.clone(); caches.open(C).then((c) => c.put(key, k)); } return r; };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Vetëm kryefaqja; paneli, privatësia dhe /api shkojnë gjithmonë në rrjet.
  if (e.request.mode === 'navigate' && u.origin === location.origin && u.pathname === '/') {
    const net = fetch(e.request).then((r) => save('/', r));
    const slow = new Promise((res) => setTimeout(res, 4000)).then(() => caches.match('/'));
    e.respondWith(Promise.race([net, slow]).then((r) => r || net).catch(() => caches.match('/')));
  } else if (u.origin === 'https://fonts.gstatic.com' || u.origin === 'https://fonts.googleapis.com' || (u.origin === 'https://cdn.jsdelivr.net' && u.pathname.includes('supabase-js'))) {
    e.respondWith(caches.match(e.request).then((hit) => { const net = fetch(e.request).then((r) => save(e.request, r)); if (hit) { net.catch(() => {}); return hit; } return net; }));
  }
});
