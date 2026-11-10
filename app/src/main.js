// Ponto de entrada do app. Carrega o conteúdo, configura o roteador e
// registra o service worker (offline).
import { loadBundle, indexContent } from './content.js';
import { createRouter } from './router.js';
import { loadProgress, saveProgress } from './storage.js';
import { mountHome } from './ui/home.js';
import { mountAulaMenu } from './ui/aula-menu.js';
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
      { pattern: '/aula/:id', handler: mountAulaMenu },
      { pattern: '/exercicio/:aula/:tipo', handler: renderExercise },
    ],
    { render }
  );
  router.start();
}

// Despacha para o modo de exercício certo (carregado sob demanda).
async function renderExercise(container, params, d) {
  const { aula, tipo } = params;
  const items = d.ctx.content.byAula(aula);
  try {
    if (tipo === 'flashcards') {
      const { mountFlashcards } = await import('./modes/flashcards.js');
      mountFlashcards(container, { items, aulaId: aula }, d);
    } else if (tipo === 'fill-blank') {
      const { mountFill } = await import('./modes/fill-blank.js');
      mountFill(container, { aulaId: aula }, d);
    } else if (tipo === 'quiz') {
      const { mountQuiz } = await import('./modes/quiz.js');
      mountQuiz(container, { items, aulaId: aula }, d);
    } else if (tipo.startsWith('match-')) {
      const { mountMatch } = await import('./modes/match.js');
      const side = tipo.replace('match-', '');
      mountMatch(container, { items, side, aulaId: aula }, d);
    } else {
      container.innerHTML = `<p class="aviso">Tipo desconhecido: ${tipo}</p>`;
    }
  } catch (e) {
    container.innerHTML = `<p class="aviso">Este exercício ainda está em construção.</p>
      <p><a class="btn" href="#/aula/${aula}">Voltar</a></p>`;
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}

boot().catch((e) => {
  app.innerHTML = `<p class="aviso">Erro ao carregar: ${e.message}</p>`;
});
