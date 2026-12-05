// Service worker: cache-first para funcionamento offline.
const CACHE = 'nihongo-v10';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './assets/icons/icon.svg',
  './assets/bg/seigaiha.svg',
  './assets/bg/sakura.svg',
  './assets/bg/kumo.svg',
  './src/main.js',
  './src/router.js',
  './src/content.js',
  './src/storage.js',
  './src/srs.js',
  './src/progress.js',
  './src/engine/journey.js',
  './src/engine/map-layout.js',
  './src/engine/session-builder.js',
  './src/ui/map.js',
  './src/ui/samurai.js',
  './src/ui/scenery.js',
  './src/ui/grammar-card.js',
  './src/ui/settings.js',
  './src/ui/stats.js',
  './src/ui/ruby.js',
  './src/ui/speak.js',
  './src/modes/session.js',
  './src/modes/challenge-view.js',
  './src/modes/vocab-drill.js',
  './src/modes/escrita-drill.js',
  './src/modes/fill-blank.js',
  './content/curriculo.json',
  './content/kana.json',
  './content/mod-hiragana.json',
  './content/mod-katakana.json',
  './content/mod-apresentacoes.json',
  './content/mod-profissoes.json',
  './content/mod-pessoas.json',
  './content/mod-familia.json',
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
