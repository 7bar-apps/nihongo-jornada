// Ponto de entrada do app. Carrega o conteúdo, configura o roteador e
// registra o service worker (offline).
import { loadBundle, indexContent } from './content.js';
import { createRouter } from './router.js';
import { loadProgress, saveProgress } from './storage.js';
import { mountHome } from './ui/home.js';
import { mountSession } from './modes/session.js';
import { mountSettings } from './ui/settings.js';
import { mountStats } from './ui/stats.js';

const app = document.getElementById('app');

// Estado global simples da sessão.
const ctx = {
  content: null,
  index: null,
  progress: null,
  async save() {
    await saveProgress(this.progress);
  },
};

const deps = { ctx, go: (path) => (location.hash = '#' + path) };

function render(handler, params) {
  app.innerHTML = '';
  handler(app, params, deps);
}

async function boot() {
  const [bundle, progress] = await Promise.all([loadBundle(), loadProgress()]);
  ctx.content = indexContent(bundle);
  ctx.index = bundle.index;
  ctx.progress = progress;

  const router = createRouter(
    [
      { pattern: '/', handler: mountHome },
      { pattern: '/ajustes', handler: mountSettings },
      { pattern: '/progresso', handler: mountStats },
      { pattern: '/sessao/:id', handler: (c, p, d) => mountSession(c, { aulaId: p.id }, d) },
    ],
    { render }
  );
  router.start();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}

boot().catch((e) => {
  app.innerHTML = `<p class="aviso">Erro ao carregar: ${e.message}</p>`;
});
