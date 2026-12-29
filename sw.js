/* DocFácil: internet primeiro para a página, cópia guardada quando não há ligação */
const CACHE = 'docfacil-app-1';
const BASE = ['index.html', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  self.skipWaiting(); // activa logo, sem esperar que o app seja fechado
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u =>
    fetch(u, { cache: 'no-store' }).then(r => r.ok && c.put(u, r)).catch(() => {})))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => /docfacil/i.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.searchParams.has('vchk')) return; // verificação de versão: sempre pela internet

  const page = req.mode === 'navigate';
  const root = new URL('./', location).pathname;
  const key = page && (url.pathname === root || url.pathname === root + 'index.html') ? 'index.html' : req;
  const net = fetch(page ? req.url : req, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));

  const saved = () => caches.open(CACHE).then(c => c.match(key));
  // rede lenta: ao fim de 4 s usa a cópia guardada
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(saved);
  e.respondWith(Promise.race([net, slow.then(r => r || net)]).catch(async () => (await saved()) || Response.error()));
});
