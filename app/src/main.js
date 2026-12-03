// Ponto de entrada do app. Carrega o currículo, configura o roteador e
// registra o service worker (offline).
import { loadBundle, indexContent } from './content.js';
import { createRouter } from './router.js';
import { loadProgress, saveProgress } from './storage.js';
import { emptyProgress } from './progress.js';
import { listStops } from './engine/journey.js';
import { mergeProgress } from './engine/merge-progress.js';
import { mountMap } from './ui/map.js';
import { mountSession } from './modes/session.js';
import { mountSettings, aplicarTema } from './ui/settings.js';
import { mountStats } from './ui/stats.js';
import { montarLaterais } from './ui/laterais.js';
import { navPares } from './engine/pares-nav.js';

const app = document.getElementById('app');

// Romaji/leitura no toque (celular): tocar num hint abre/fecha o balão; tocar
// fora fecha. Delegado no #app, que persiste entre as telas.
app.addEventListener('click', (e) => {
  const alvo = e.target.closest('.romaji-hint, .leitura-hint');
  for (const el of app.querySelectorAll('.romaji-hint.mostrar, .leitura-hint.mostrar')) {
    if (el !== alvo) el.classList.remove('mostrar');
  }
  if (alvo) alvo.classList.toggle('mostrar');
});

// Teclado nas telas de opções: setas movem o foco entre as respostas; Enter
// responde; com a pergunta já respondida, Enter aciona "Continuar" (quando há).
document.addEventListener('keydown', (e) => {
  const grade = app.querySelector('#opcoes');
  if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key) && grade) {
    const ops = [...grade.querySelectorAll('.opcao')];
    if (!ops.length) return;
    const atual = ops.find((o) => o.classList.contains('focado'));
    // Sem foco ainda: a primeira opção. Com foco: a opção vizinha NA DIREÇÃO da
    // seta (pela posição na tela); se não houver vizinha, fica onde está.
    const alvo = atual ? vizinha(ops, atual, e.key) || atual : ops[0];
    ops.forEach((o) => o.classList.toggle('focado', o === alvo));
    e.preventDefault();
    return;
  }
  // Ligar pares: setas andam entre os quadrados (pela posição na tela) e Enter seleciona.
  // Com a barra de feedback aberta (pares já concluídos), NÃO trata o teclado aqui:
  // deixa o Enter cair no "Continuar" lá embaixo (senão o teclado trava nos pares).
  const pares = app.querySelector('.pares');
  if (pares && !app.querySelector('.feedback-bar') && (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key) || e.key === 'Enter')) {
    // Grade de 2 colunas (esq, dir, esq, dir…): ↑/↓ pulam os já ligados.
    const todos = [...pares.querySelectorAll('.par-item')];
    const livres = todos.map((b) => !b.disabled);
    if (!livres.includes(true)) return;
    const atual = todos.findIndex((b) => b.classList.contains('par-foco'));
    if (e.key === 'Enter') { if (atual >= 0 && livres[atual]) todos[atual].click(); e.preventDefault(); return; }
    const alvo = todos[navPares(livres, atual, e.key)];
    todos.forEach((b) => b.classList.toggle('par-foco', b === alvo));
    e.preventDefault();
    return;
  }
  // Cartão (flash): 1º Enter vira o cartão; 2º Enter continua (conta como "lembrei").
  const flash = app.querySelector('#flash');
  if (e.key === 'Enter' && flash) {
    const verso = flash.querySelector('.flash-verso');
    if (verso && verso.classList.contains('oculto')) flash.click();
    else app.querySelector('#acertei')?.click();
    e.preventDefault();
    return;
  }
  if (e.key === 'Enter' && app.querySelector('.fim')) {
    // Tela de resultado: Enter = voltar ao mapa.
    location.hash = '#/';
    e.preventDefault();
    return;
  }
  if (e.key === 'Enter') {
    // Fluxo da questão: 1º Enter seleciona (ou muda para) a opção focada;
    // com uma opção já selecionada, Enter aciona Verificar; depois, Continuar.
    if (grade && !grade.dataset.respondido) {
      const foc = grade.querySelector('.opcao.focado');
      if (foc && !foc.classList.contains('sel')) { foc.click(); e.preventDefault(); return; }
      const verificar = app.querySelector('#verificar');
      if (grade.querySelector('.opcao.sel') && verificar && !verificar.disabled) {
        verificar.click(); e.preventDefault(); return;
      }
    }
    const cont = app.querySelector('#continuar');
    if (cont && cont.offsetParent !== null) { cont.click(); e.preventDefault(); }
  }
});

// Opção mais próxima na direção da seta, pelo centro de cada botão na tela.
function vizinha(ops, de, tecla) {
  const c = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const a = c(de);
  let melhor = null, dist = Infinity;
  for (const o of ops) {
    if (o === de) continue;
    const b = c(o), dx = b.x - a.x, dy = b.y - a.y;
    const ok = tecla === 'ArrowRight' ? dx > 5 && Math.abs(dy) < Math.abs(dx)
      : tecla === 'ArrowLeft' ? dx < -5 && Math.abs(dy) < Math.abs(dx)
      : tecla === 'ArrowDown' ? dy > 5 && Math.abs(dx) < Math.abs(dy)
      : dy < -5 && Math.abs(dx) < Math.abs(dy);
    const d = dx * dx + dy * dy;
    if (ok && d < dist) { dist = d; melhor = o; }
  }
  return melhor;
}

// Estado global simples da sessão.
const ctx = {
  content: null, // índice do currículo (indexContent)
  stops: [], // todas as paradas da jornada
  progress: null, // ProgressState
  user: null, // usuário logado (ou null = visitante)
  personagem: 'samurai', // fixo: todo jogador é samurai (sem tela de escolha)
  carteira: null, // { mon, koban } quando logado; null = visitante
  save() { return salvar(); },
};

// Onde o progresso é gravado. Visitante → IndexedDB; logado → nuvem (trocado ao logar).
let salvar = async () => { await saveProgress(ctx.progress); };

const deps = { ctx, go: (path) => (location.hash = '#' + path), atualizarLaterais: () => montarLaterais(deps) };

function render(handler, params) {
  const rota = location.hash.replace(/^#/, '') || '/';
  app.className = '';
  app.innerHTML = '';
  window.scrollTo(0, 0);
  // Papel de parede por tipo de tela: mapa (ondas), sessão (sakura), demais (nuvens).
  document.body.dataset.tela = rota.startsWith('/parada/') ? 'sessao' : rota === '/' || rota === '' ? 'mapa' : 'info';
  handler(app, params, deps);
  montarLaterais(deps);
}

async function boot() {
  const [bundle, progress] = await Promise.all([loadBundle(), loadProgress()]);
  ctx.content = indexContent(bundle);
  ctx.stops = listStops(bundle.curriculo, bundle.modulos);
  // Estados salvos por versões antigas não têm todos os campos.
  ctx.progress = { ...emptyProgress(), ...progress, settings: { ...emptyProgress().settings, ...(progress.settings || {}) } };
  // Tema salvo no progresso manda (e atualiza o espelho do pré-paint).
  aplicarTema(ctx.progress.settings.tema);
  // Com o tema em "auto", acompanha a troca de tema do sistema ao vivo.
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if ((ctx.progress.settings.tema || 'auto') === 'auto') aplicarTema('auto');
    });
  } catch { /* navegador sem matchMedia/addEventListener */ }

  const router = createRouter(
    [
      { pattern: '/', handler: mountMap },
      { pattern: '/parada/:id', handler: (c, p, d) => mountSession(c, { stopId: p.id }, d) },
      { pattern: '/treino', handler: (c, p, d) => mountSession(c, { stopId: 'treino' }, d) },
      { pattern: '/simulados', handler: (c, p, d) => import('./modes/simulado.js').then((m) => m.mountSimulados(c, p, d)).catch(() => d.go('/')) },
      { pattern: '/simulado/:nivel', handler: (c, p, d) => import('./modes/simulado.js').then((m) => m.mountSimulado(c, { nivel: p.nivel }, d)).catch(() => d.go('/')) },
      { pattern: '/nivelamento', handler: (c, p, d) => import('./modes/nivelamento.js').then((m) => m.mountNivelamento(c, p, d)).catch(() => d.go('/')) },
      { pattern: '/progresso', handler: mountStats },
      { pattern: '/ajustes', handler: mountSettings },
      // Tela de conta carregada sob demanda (não pesa no boot nem depende do CDN).
      { pattern: '/entrar', handler: (c, p, d) =>
        import('./ui/auth-screen.js')
          .then((m) => m.mountAuth(c, p, d))
          .catch(() => { c.innerHTML = '<p class="aviso">Não foi possível carregar a tela de conta (sem conexão?).</p><p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>'; }) },
      { pattern: '/obrigado', handler: (c) => {
        c.innerHTML = '<header class="topo"><a class="voltar" href="#/">‹ Mapa</a></header><div class="auth"><p class="obrigado-icone">♡</p><h1 class="auth-titulo">Muito obrigado pelo apoio!</h1><p class="sub">Sua doação ajuda a manter o Nihongo no tabi no ar e a criar novas lições. どうもありがとうございます！</p><p><a class="btn" href="#/">Voltar à jornada</a></p></div>';
      } },
      { pattern: '/loja', handler: (c, p, d) => import('./ui/loja.js').then((m) => m.mountLoja(c, p, d, 'loja')).catch(() => d.go('/')) },
      { pattern: '/premium', handler: (c, p, d) => import('./ui/premium.js').then((m) => m.mountPremium(c, p, d)).catch(() => d.go('/')) },
      { pattern: '/inventario', handler: (c, p, d) => import('./ui/loja.js').then((m) => m.mountLoja(c, p, d, 'inventario')).catch(() => d.go('/')) },
    ],
    { render }
  );
  // Volta do login com Google: o token vem no endereço (#access_token=…). O
  // Supabase precisa lê-lo ANTES de o roteador trocar o endereço por #/, senão
  // o login se perde. Então, nesse caso, espera o Supabase processar primeiro.
  if (/access_token=|refresh_token=|error_description=/.test(location.hash)) {
    try {
      const { getSupabase } = await import('./auth/supabase.js');
      await getSupabase().auth.getSession();
    } catch { /* sem conexão: segue como visitante */ }
    if (/access_token=|refresh_token=|error_description=/.test(location.hash)) {
      history.replaceState(null, '', location.pathname + '#/');
    }
  }
  router.start();

  // Nuvem (opcional e sob demanda): ao logar, migra o progresso local para a conta
  // e passa a salvar na nuvem; ao sair, volta a salvar no aparelho (visitante).
  import('./auth/session.js').then(({ onSession }) => {
    let atualUid; // undefined = ainda não processou nenhuma sessão
    onSession(async (user) => {
      const uid = user ? user.id : null;
      // O Supabase avisa mais de uma vez (sessão inicial, login, renovação do
      // token): só age quando o usuário realmente muda.
      if (uid === atualUid) return;
      atualUid = uid;
      ctx.user = user || null;
      if (user) {
        try {
          // Os módulos de nuvem são independentes: carrega os três em paralelo.
          const [{ carregarNuvem, salvarNuvem }, { carregarCarteira, recompensar, carregarPremium }, { carregarCatalogo, carregarInventario }] =
            await Promise.all([
              import('./auth/cloud-progress.js'),
              import('./auth/carteira.js'),
              import('./auth/loja.js'),
            ]);
          // 1) Progresso primeiro — é o que define o mapa. Junta o local com a nuvem.
          const nuvem = await carregarNuvem(uid);
          ctx.progress = mergeProgress(ctx.progress, nuvem);
          aplicarTema(ctx.progress.settings.tema); // a conta pode ter outro tema
          // Grava o merge no aparelho (imediato, backup) e na nuvem (sem travar a tela).
          saveProgress(ctx.progress);
          salvarNuvem(uid, ctx.progress);
          // Logado: todo salvar grava JÁ no aparelho (não se perde se recarregar)
          // e, com um respiro, na nuvem. Sem o backup local, uma conclusão feita
          // segundos antes de fechar/recarregar sumia (lição não avançava).
          let t;
          salvar = () => {
            saveProgress(ctx.progress);
            clearTimeout(t);
            t = setTimeout(() => salvarNuvem(uid, ctx.progress), 1000);
            return Promise.resolve();
          };
          // Já mostra o mapa com o progresso da conta, sem esperar carteira/itens.
          if (atualUid === uid) router.start();
          // Carteira, premium, catálogo e inventário: tudo de uma vez.
          const [carteira, premium, catalogo, inventario] = await Promise.all([
            carregarCarteira(uid), carregarPremium(uid), carregarCatalogo(), carregarInventario(uid),
          ]);
          ctx.carteira = carteira; ctx.premium = premium;
          ctx.catalogo = catalogo; ctx.inventario = inventario;
          // Lição terminada como visitante logo antes de entrar: pede a recompensa agora.
          let pendente = null;
          try { pendente = JSON.parse(sessionStorage.getItem('recompensaPendente')); sessionStorage.removeItem('recompensaPendente'); } catch { /* sem storage */ }
          if (pendente) {
            const res = await recompensar(pendente);
            if (res) ctx.carteira = { mon: res.mon, koban: res.koban };
          }
        } catch (e) {
          console.warn('nuvem indisponível:', e && e.message);
        }
        if (atualUid !== uid) return; // trocou de usuário enquanto carregava
      } else {
        ctx.carteira = null;
        ctx.premium = null;
        ctx.inventario = null;
        salvar = async () => { await saveProgress(ctx.progress); };
      }
      router.start();
    });
  }).catch(() => { /* offline/sem conta: segue salvando no aparelho */ });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}

boot().catch((e) => {
  app.innerHTML = `<p class="aviso">Não foi possível carregar o app: ${e.message}</p>`;
});
