// Tela principal: a TRILHA VERTICAL da jornada (coluna em zig-zag, sem cabeçalhos
// e sem bolinhas laterais). As paradas e estados vêm de journey.js; o roteiro de
// linhas (offset do zig-zag, estado, desafio, atual) vem de engine/trilha.js. O
// nome do nível/unidade/lição aparece no painel ao tocar um nó.
import { listStops, stopStatus, nextStop, samuraiStop } from '../engine/journey.js';
import { trilhaModel } from '../engine/trilha.js';
import { stopInfo, nivelDe, NIVEL_MAX } from '../progress.js';
import { escapeHtml } from './ruby.js';

const ROTULO_STATUS = { bloqueada: 'bloqueada', disponivel: 'disponível', 'em-andamento': 'em andamento', concluida: 'concluída' };
const ROTULO_TIPO = { desafio: 'Desafio' };

// Conteúdo do painel de uma parada. Puro (testado em test/map.test.mjs).
export function stopPanelModel(stop, modulo, status, info, requerTitulo) {
  const rot = ROTULO_TIPO[stop.tipo] || `Lição ${stop.indice + 1}`;
  let aviso = '';
  if (status === 'bloqueada') {
    aviso = stop.indice === 0 && requerTitulo
      ? `Conclua o desafio de ${requerTitulo} para abrir este caminho.`
      : 'Conclua a parada anterior para abrir esta.';
  }
  const descricao = stop.tipo === 'desafio' ? 'Mistura tudo o que você viu neste módulo.'
    : stop.indice === 0 && modulo.cena ? modulo.cena
    : stop.titulo;
  return {
    titulo: `${modulo.titulo} · ${rot}`,
    descricao,
    resultado: info.tentada
      ? `Melhor resultado: ${info.melhorPct}%${info.concluida ? ` · Nível ${nivelDe(info)} de ${NIVEL_MAX}` : ''}`
      : '',
    botao: { disponivel: 'Começar', 'em-andamento': 'Continuar', concluida: 'Refazer', bloqueada: null }[status] ?? null,
    aviso,
  };
}

// Ícone do nó por estado/tipo.
function iconeNo(row, stop, nivel) {
  if (row.ehDesafio) return '🏯';
  if (row.estado === 'concluida') return nivel >= NIVEL_MAX ? '👑' : '✓';
  if (row.estado === 'bloqueada') return '🔒';
  if (row.atual) return '★';
  return String(stop.indice + 1);
}

export function mountMap(container, _params, deps) {
  const { content, progress } = deps.ctx;
  const curriculo = content.curriculo;
  const stops = deps.ctx.stops || listStops(curriculo, content.modulos);
  const status = stopStatus(curriculo, stops, progress);
  const stopDe = Object.fromEntries(stops.map((s) => [s.id, s]));
  const modDe = Object.fromEntries(curriculo.modulos.map((m) => [m.id, m]));

  // Parada em foco: a próxima a fazer; sem nenhuma pendente, a última concluída.
  const atual = nextStop(curriculo, stops, status) || samuraiStop(curriculo, stops, status);
  const linhas = trilhaModel(stops, status, atual);

  const noHtml = (row) => {
    const s = stopDe[row.stopId];
    const nivel = row.estado === 'concluida' ? nivelDe(stopInfo(progress, row.stopId)) : 0;
    const rot = ROTULO_TIPO[s.tipo] || `Lição ${s.indice + 1}`;
    const nome = `${modDe[s.moduloId].titulo}, ${rot}, ${ROTULO_STATUS[row.estado]}${nivel ? `, nível ${nivel} de ${NIVEL_MAX}` : ''}`;
    return `<div class="linha off-${row.offset}">
      <button class="no st-${row.estado}${row.ehDesafio ? ' no-desafio' : ''}${row.atual ? ' no-atual' : ''}"
        data-stop="${row.stopId}" aria-label="${escapeHtml(nome)}">
        <span class="no-icone" aria-hidden="true">${iconeNo(row, s, nivel)}</span>
        ${row.atual ? '<span class="balao">Começar</span>' : ''}
      </button>
    </div>`;
  };

  container.classList.add('tela-mapa');
  container.innerHTML = `
    <header class="mapa-topo">
      <button class="engrenagem so-estreito" data-lateral="esq" aria-label="Perfil e inventário">☰</button>
      <h1>${escapeHtml(curriculo.titulo || 'Nihongo')}</h1>
      <button class="engrenagem so-estreito" data-lateral="dir" aria-label="Premium e contato">♡</button>
    </header>
    <div class="trilha" role="list">${linhas.map(noHtml).join('')}</div>
    <div class="painel-parada oculto" id="painel" role="dialog" aria-live="polite"></div>`;

  container.querySelectorAll('[data-lateral]').forEach((b) =>
    b.addEventListener('click', () => document.getElementById(`lateral-${b.dataset.lateral}`)?.classList.add('aberta')));

  const painel = container.querySelector('#painel');
  let foco = atual;

  function abrirPainel(stopId) {
    const s = stopDe[stopId];
    const m = modDe[s.moduloId];
    const st = status[stopId];
    const requer = m.requer ? modDe[m.requer].titulo : null;
    const modelo = stopPanelModel(s, m, st, stopInfo(progress, stopId), requer);
    const itens = content.stopItems(s);
    const resumo = s.tipo === 'desafio' ? `${itens.revisao.length} itens do módulo`
      : `${itens.novos.length} itens novos${s.indice === 0 && m.tema ? ` · ${m.tema}` : ''}`;

    container.querySelectorAll('.no-sel').forEach((el) => el.classList.remove('no-sel'));
    container.querySelector(`[data-stop="${stopId}"]`)?.classList.add('no-sel');

    painel.innerHTML = `
      <button class="painel-fechar" id="fechar" aria-label="Fechar">×</button>
      <h2>${escapeHtml(modelo.titulo)}</h2>
      <p class="painel-desc">${escapeHtml(modelo.descricao)}</p>
      <p class="sub">${escapeHtml(resumo)}${modelo.resultado ? ` · ${escapeHtml(modelo.resultado)}` : ''}</p>
      ${modelo.aviso ? `<p class="painel-aviso">🔒 ${escapeHtml(modelo.aviso)}</p>` : ''}
      ${modelo.botao ? `<a class="btn painel-btn" href="#/parada/${stopId}">${modelo.botao}</a>` : ''}`;
    painel.classList.remove('oculto');
    painel.querySelector('#fechar').addEventListener('click', () => {
      painel.classList.add('oculto');
      container.querySelectorAll('.no-sel').forEach((el) => el.classList.remove('no-sel'));
    });
  }

  function focar(stopId) {
    foco = stopId;
    const el = container.querySelector(`[data-stop="${stopId}"]`);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'center' });
    abrirPainel(stopId);
  }

  container.querySelector('.trilha').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stop]');
    if (b) focar(b.dataset.stop);
  });

  // Teclado: ↑/↓ andam pela trilha (ordem do currículo); Enter entra na lição
  // (ou só abre o painel se estiver bloqueada).
  const trilhaEl = container.querySelector('.trilha');
  function teclas(e) {
    if (!trilhaEl.isConnected) { document.removeEventListener('keydown', teclas); return; }
    if (e.target.closest && e.target.closest('input, textarea, a')) return;
    const passo = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (passo) {
      e.preventDefault();
      const i = stops.findIndex((s) => s.id === foco);
      const prox = stops[i + passo];
      if (prox) focar(prox.id);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (status[foco] !== 'bloqueada') location.hash = `#/parada/${foco}`;
      else focar(foco);
    }
  }
  document.addEventListener('keydown', teclas);

  // Abre já no nó em foco, centralizado, com o painel do que fazer a seguir.
  requestAnimationFrame(() => focar(atual));
}
