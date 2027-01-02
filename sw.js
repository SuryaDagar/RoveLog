/* Lets RoveLog be added to the Home Screen and open without internet.
   The page always comes from the website first, so a new version shows at once; the copy kept here is only for when
   there is no connection. Nothing from other websites (maps, fonts, searches) and none of your files is kept. */
const KEEP = 'rovelog-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(KEEP).then((c) => Promise.all(FILES.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('rovelog-') && k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL('./', self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== home.origin) return;
  const page = url.pathname === home.pathname || url.pathname === home.pathname + 'index.html';
  // A language file (lang/hi.js) is kept once it has been used
  const own = url.pathname.startsWith(home.pathname) ? url.pathname.slice(home.pathname.length) : '';
  const kept = page ? home.href : FILES.slice(1).includes(own) || /^lang\/[a-z]{2}\.js$/.test(own) ? home.origin + url.pathname : '';
  if (!kept) return;
  e.respondWith(fetch(e.request).then((answer) => {
    if (answer.ok) { const copy = answer.clone(); e.waitUntil(caches.open(KEEP).then((c) => c.put(kept, copy)).catch(() => {})); }
    return answer;
  }).catch(() => caches.match(kept).then((copy) => copy || Response.error())));
});