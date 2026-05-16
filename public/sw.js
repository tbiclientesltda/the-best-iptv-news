// Service Worker básico para permitir o PWA (instalação)
const CACHE_NAME = 'tbi-v1';

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
    // Apenas passa as requisições, necessário um handler de fetch para ser instalável
    event.respondWith(fetch(event.request));
});
