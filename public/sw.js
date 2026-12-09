// Service worker mínimo: só existe para o Android (Chrome e Samsung Internet)
// aceitar instalar o painel como aplicativo. Não guarda nada: tudo vem da rede.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  if (new URL(e.request.url).origin !== self.location.origin) return
  e.respondWith(fetch(e.request))
})
