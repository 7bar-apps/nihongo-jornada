// Service worker: cache-first para funcionamento offline.
const CACHE = 'nihongo-v3';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './assets/icons/icon.svg',
  './src/main.js',
  './src/router.js',
  './src/content.js',
  './src/storage.js',
  './src/srs.js',
  './src/progress.js',
  './src/engine/exercise-factory.js',
  './src/engine/session-builder.js',
  './src/ui/home.js',
  './src/ui/aula-menu.js',
  './src/ui/settings.js',
  './src/ui/stats.js',
  './src/ui/ruby.js',
  './src/ui/speak.js',
  './src/ui/labels.js',
  './src/modes/session.js',
  './src/modes/fill-blank.js',
  './content/index.json',
  './content/aula-01.json',
  './content/aula-02.json',
  './content/aula-03.json',
  './content/kana.json',
  './content/numeros.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Cache-first; o que faltar busca na rede e guarda para a próxima.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          return res;
        }).catch(() => hit)
    )
  );
});
