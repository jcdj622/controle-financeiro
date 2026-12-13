// Controle Financeiro — service worker: deixa o app abrir rápido e funcionar sem internet.
// Sempre que publicar uma versão nova do app, aumente o número abaixo.
const VERSAO = 'cf-v2';
const ARQUIVOS = ['./', './index.html', './config.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const proprio = url.origin === location.origin;
  const biblioteca = url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  if (!proprio && !biblioteca) return; // dados do Firebase: sempre pela rede (o próprio Firebase guarda cópia offline)
  if (biblioteca) { // versão fixa: pode vir do cache
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(req, cp)); return res; })));
    return;
  }
  // arquivos do app: tenta a rede primeiro (para pegar atualizações) e usa o cache se estiver sem internet
  e.respondWith(fetch(req).then(res => { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(req, cp)); return res; })
    .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});
