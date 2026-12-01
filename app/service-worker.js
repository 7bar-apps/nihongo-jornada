// Service worker: cache-first para funcionamento offline.
const CACHE = 'nihongo-v35';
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
  './src/engine/cenarios.js',
  './src/engine/session-builder.js',
  './src/engine/stroke.js',
  './src/ui/map.js',
  './src/ui/scenery.js',
  './src/ui/samurai.js',
  './src/ui/grammar-card.js',
  './src/ui/settings.js',
  './src/ui/stats.js',
  './src/ui/ruby.js',
  './src/ui/speak.js',
  './src/ui/write-canvas.js',
  './src/modes/session.js',
  './src/modes/fill-blank.js',
  './content/curriculo.json',
  './content/kana.json',
  './content/strokes.json',
  './content/mod-hiragana.json',
  './content/mod-katakana.json',
  './content/mod-apresentacoes.json',
  './content/mod-profissoes.json',
  './content/mod-pessoas.json',
  './content/mod-familia.json',
  './content/mod-coisas.json',
  './content/mod-numeros.json',
  './content/mod-rotina.json',
  './content/mod-lugares.json',
  './content/mod-descrevendo.json',
  './content/mod-kanji-n5.json',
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

// Network-first: busca sempre a versão nova e atualiza o cache; só cai para o
// cache quando está offline. Evita servir conteúdo velho durante o uso/teste.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
