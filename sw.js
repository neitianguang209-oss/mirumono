// みるものは ふたじまく に移した(2026-12-25)。前に入れた控えを片づけて、この仕組みは外れる
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('mirumono-')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((cs) => Promise.all(cs.map((c) => c.navigate(c.url).catch(() => {}))))
));
