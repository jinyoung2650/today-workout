// Opens from the copy on the phone first, so a weak gym signal never blocks it.
// N changes with every build (tools/build.mjs); a new build is fetched in the background and used the next time the app opens.
const N = 'today-workout-4b4d953a3f', F = ['./', 'icon.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(N).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('today-workout') && x !== N).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(N).then(c => c.match(key, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
