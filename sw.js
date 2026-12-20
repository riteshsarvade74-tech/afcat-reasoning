// Network first, so new questions show up on the next open; saved copy when offline.
const CACHE = 'afcat-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'questions.json', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(SHELL);
  const data = await (await fetch('questions.json', {cache:'no-cache'})).json();
  await Promise.allSettled(data.questions.filter(q => q.image).map(q => c.add(q.image)));
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, {cache:'no-cache'});
      if (res.ok) c.put(e.request, res.clone());
      return res;
    } catch {
      return (await c.match(e.request, {ignoreSearch:true})) || Response.error();
    }
  })());
});
