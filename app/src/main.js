// Ponto de entrada do app. Carrega o currículo, configura o roteador e
// registra o service worker (offline).
import { loadBundle, indexContent } from './content.js';
import { createRouter } from './router.js';
import { loadProgress, saveProgress } from './storage.js';
import { emptyProgress } from './progress.js';
import { listStops } from './engine/journey.js';
import { mountMap } from './ui/map.js';
import { mountSession } from './modes/session.js';
import { mountSettings } from './ui/settings.js';
import { mountStats } from './ui/stats.js';

const app = document.getElementById('app');

// Romaji no toque (celular): tocar num .romaji-hint abre/fecha o balão; tocar
// fora fecha. Delegado no #app, que persiste entre as telas.
app.addEventListener('click', (e) => {
  const alvo = e.target.closest('.romaji-hint');
  for (const el of app.querySelectorAll('.romaji-hint.mostrar')) {
    if (el !== alvo) el.classList.remove('mostrar');
  }
  if (alvo) alvo.classList.toggle('mostrar');
});

// Estado global simples da sessão.
const ctx = {
  content: null, // índice do currículo (indexContent)
  stops: [], // todas as paradas da jornada
  progress: null, // ProgressState
  async save() {
    await saveProgress(this.progress);
  },
};

const deps = { ctx, go: (path) => (location.hash = '#' + path) };

function render(handler, params) {
  app.className = '';
  app.innerHTML = '';
  window.scrollTo(0, 0);
  // Papel de parede por tipo de tela: mapa (ondas), sessão (sakura), demais (nuvens).
  const rota = location.hash.replace(/^#/, '');
  document.body.dataset.tela = rota.startsWith('/parada/') ? 'sessao' : rota === '/' || rota === '' ? 'mapa' : 'info';
  handler(app, params, deps);
}

async function boot() {
  const [bundle, progress] = await Promise.all([loadBundle(), loadProgress()]);
  ctx.content = indexContent(bundle);
  ctx.stops = listStops(bundle.curriculo, bundle.modulos);
  // Estados salvos por versões antigas não têm todos os campos.
  ctx.progress = { ...emptyProgress(), ...progress, settings: { ...emptyProgress().settings, ...(progress.settings || {}) } };

  const router = createRouter(
    [
      { pattern: '/', handler: mountMap },
      { pattern: '/parada/:id', handler: (c, p, d) => mountSession(c, { stopId: p.id }, d) },
      { pattern: '/progresso', handler: mountStats },
      { pattern: '/ajustes', handler: mountSettings },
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
  app.innerHTML = `<p class="aviso">Não foi possível carregar o app: ${e.message}</p>`;
});
