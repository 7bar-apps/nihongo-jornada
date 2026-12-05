// Tela principal: o mapa da jornada. O campo, as trilhas e as paradas vêm de
// journey.js e map-layout.js; aqui só desenhamos e tratamos os toques.
import { listStops, stopStatus, nextStop, samuraiStop } from '../engine/journey.js';
import { layoutMap } from '../engine/map-layout.js';
import { stopInfo } from '../progress.js';
import { escapeHtml } from './ruby.js';
import { samuraiSvg } from './samurai.js';
import { sceneryHtml, portalHtml } from './scenery.js';

const BOTAO = { disponivel: 'Começar', 'em-andamento': 'Continuar', concluida: 'Refazer', bloqueada: null };

// Conteúdo do painel de uma parada. Puro.
export function stopPanelModel(stop, modulo, status, info, requerTitulo) {
  const ehDesafio = stop.tipo === 'desafio';
  let aviso = '';
  if (status === 'bloqueada') {
    aviso = stop.indice === 0 && requerTitulo
      ? `Conclua o desafio de ${requerTitulo} para abrir este caminho.`
      : 'Conclua a parada anterior para abrir esta.';
  }
  return {
    titulo: `${modulo.titulo} · ${ehDesafio ? 'Desafio' : `Lição ${stop.indice + 1}`}`,
    descricao: ehDesafio ? 'Mistura tudo o que você viu neste módulo.' : stop.titulo,
    resultado: info.tentada ? `Melhor resultado: ${info.melhorPct}%` : '',
    botao: BOTAO[status] ?? null,
    aviso,
  };
}

// Quais treinos paralelos oferecer no painel de uma parada. Puro.
// Nunca em parada bloqueada nem no Desafio. Vocabulário só se houver palavra
// (item com pt); Escrita só se houver forma escrevível (kanji, kana ou char).
export function treinoOpcoes(stop, status, itens) {
  if (status === 'bloqueada' || stop.tipo !== 'licao') return { vocab: false, escrita: false };
  return {
    vocab: itens.some((it) => it.pt),
    escrita: itens.some((it) => it.kanji || it.kana || it.char),
  };
}

const CADEADO = `<g class="no-cadeado"><rect x="-6" y="-2" width="12" height="10" rx="2"/><path d="M-4 -2 v-3 a4 4 0 0 1 8 0 v3" fill="none"/></g>`;

function simbolo(stop, status) {
  if (status === 'bloqueada') return CADEADO;
  if (status === 'concluida') return `<text class="no-texto" y="6">✓</text>`;
  if (stop.tipo === 'desafio') return `<text class="no-texto" y="6">★</text>`;
  return `<text class="no-texto" y="6">${stop.indice + 1}</text>`;
}

const ROTULO_STATUS = { bloqueada: 'bloqueada', disponivel: 'disponível', 'em-andamento': 'em andamento', concluida: 'concluída' };

export function mountMap(container, _params, deps) {
  const { content, progress } = deps.ctx;
  const curriculo = content.curriculo;
  const stops = deps.ctx.stops || listStops(curriculo, content.modulos);
  const status = stopStatus(curriculo, stops, progress);
  const mapa = layoutMap(curriculo, stops);

  const stopDe = Object.fromEntries(stops.map((s) => [s.id, s]));
  const noDe = Object.fromEntries(mapa.nodes.map((n) => [n.stopId, n]));
  const modDe = Object.fromEntries(curriculo.modulos.map((m) => [m.id, m]));

  const samuraiEm = samuraiStop(curriculo, stops, status);
  const proxima = nextStop(curriculo, stops, status);
  const primeiro = noDe[stops[0].id];

  const faixas = mapa.faixas
    .map((f) => `<rect class="faixa cen-${f.cenario}" x="0" y="${f.y0}" width="${mapa.width}" height="${f.y1 - f.y0}"/>`)
    .join('');

  const trilhas = mapa.trilhas
    .map((t) => {
      const a = noDe[t.de], b = noDe[t.para];
      const feita = status[t.de] === 'concluida' && status[t.para] !== 'bloqueada';
      const linha = (cls) => `<line class="${cls}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      return { borda: t.tipo === 'tronco' ? linha('trilha-borda') : '', leito: linha(`trilha trilha-${t.tipo}${feita ? ' trilha-feita' : ''}`) };
    });
  // Primeiro todas as bordas, depois os leitos: o caminho fica contínuo nas curvas.
  const trilhasHtml = trilhas.map((t) => t.borda).join('') + trilhas.map((t) => t.leito).join('');

  const nos = mapa.nodes
    .map((n) => {
      const s = stopDe[n.stopId];
      const st = status[n.stopId];
      const r = s.tipo === 'desafio' ? 27 : 22;
      const nome = `${modDe[s.moduloId].titulo}, ${s.tipo === 'desafio' ? 'desafio' : `lição ${s.indice + 1}`}, ${ROTULO_STATUS[st]}`;
      return `
        <g class="no st-${st} tipo-${s.tipo}${n.stopId === proxima ? ' no-proxima' : ''}" data-stop="${n.stopId}"
           transform="translate(${n.x} ${n.y})" tabindex="0" role="button" aria-label="${escapeHtml(nome)}">
          <circle class="no-halo" r="${r + 7}"/>
          <circle class="no-base" r="${r}"/>
          ${simbolo(s, st)}
        </g>`;
    })
    .join('');

  const rotulos = mapa.rotulos
    .map((r) => {
      const m = modDe[r.moduloId];
      if (r.lado === 'acima') {
        const naDireita = r.x > mapa.width / 2;
        return `<text class="rotulo rotulo-ramo" x="${naDireita ? mapa.width - 8 : 8}" y="${r.y + 46}"
          text-anchor="${naDireita ? 'end' : 'start'}">${escapeHtml(m.titulo)}</text>`;
      }
      const esq = r.lado === 'esquerda';
      return `<text class="rotulo" x="${esq ? r.x - 36 : r.x + 36}" y="${r.y + 5}"
        text-anchor="${esq ? 'end' : 'start'}">${escapeHtml(m.titulo)}</text>`;
    })
    .join('');

  container.classList.add('tela-mapa');
  container.innerHTML = `
    <header class="mapa-topo">
      <h1>${escapeHtml(curriculo.titulo || 'Nihongo')}</h1>
      <nav class="topo-acoes">
        <a class="engrenagem" href="#/progresso" aria-label="Progresso">📊</a>
        <a class="engrenagem" href="#/ajustes" aria-label="Ajustes">⚙</a>
      </nav>
    </header>
    <svg class="mapa" viewBox="0 0 ${mapa.width} ${mapa.height}" role="group" aria-label="Mapa da jornada">
      ${faixas}
      ${sceneryHtml(mapa.faixas, mapa.nodes, mapa.width)}
      ${portalHtml(primeiro.x, Math.min(mapa.height - 8, primeiro.y + 62))}
      ${trilhasHtml}
      ${rotulos}
      ${nos}
      <g class="samurai" id="samurai">${samuraiSvg()}</g>
    </svg>
    <div class="painel-parada oculto" id="painel" role="dialog" aria-live="polite"></div>`;

  const samurai = container.querySelector('#samurai');
  const painel = container.querySelector('#painel');
  const posicionar = (stopId) => {
    const n = noDe[stopId];
    samurai.style.transform = `translate(${n.x}px, ${n.y - 14}px)`;
  };
  posicionar(samuraiEm);

  function abrirPainel(stopId) {
    const s = stopDe[stopId];
    const m = modDe[s.moduloId];
    const st = status[stopId];
    const requer = m.requer ? modDe[m.requer].titulo : null;
    const modelo = stopPanelModel(s, m, st, stopInfo(deps.ctx.progress, stopId), requer);
    const itens = content.stopItems(s);
    const resumo = s.tipo === 'desafio'
      ? `${itens.revisao.length} itens do módulo`
      : `${itens.novos.length} itens novos${s.indice === 0 && m.tema ? ` · ${m.tema}` : ''}`;

    container.querySelectorAll('.no-sel').forEach((el) => el.classList.remove('no-sel'));
    container.querySelector(`[data-stop="${stopId}"]`)?.classList.add('no-sel');

    const op = treinoOpcoes(s, st, itens.novos);
    const treinos = op.vocab || op.escrita
      ? `<div class="painel-treinos">
          ${op.escrita ? `<a class="btn secundario treino" href="#/treino/escrita/${stopId}">✍️ Escrita</a>` : ''}
          ${op.vocab ? `<a class="btn secundario treino" href="#/treino/vocab/${stopId}">📝 Vocabulário</a>` : ''}
        </div>`
      : '';

    painel.innerHTML = `
      <button class="painel-fechar" id="fechar" aria-label="Fechar">×</button>
      <h2>${escapeHtml(modelo.titulo)}</h2>
      <p class="painel-desc">${escapeHtml(modelo.descricao)}</p>
      <p class="sub">${escapeHtml(resumo)}${modelo.resultado ? ` · ${escapeHtml(modelo.resultado)}` : ''}</p>
      ${modelo.aviso ? `<p class="painel-aviso">🔒 ${escapeHtml(modelo.aviso)}</p>` : ''}
      ${modelo.botao ? `<a class="btn painel-btn" href="#/parada/${stopId}">${modelo.botao}</a>` : ''}
      ${treinos}`;
    painel.classList.remove('oculto');
    painel.querySelector('#fechar').addEventListener('click', () => {
      painel.classList.add('oculto');
      container.querySelectorAll('.no-sel').forEach((el) => el.classList.remove('no-sel'));
    });
  }

  function tocar(stopId) {
    if (status[stopId] !== 'bloqueada') posicionar(stopId); // o samurai caminha até a parada
    abrirPainel(stopId);
  }

  container.querySelector('.mapa').addEventListener('click', (e) => {
    const g = e.target.closest('[data-stop]');
    if (g) tocar(g.dataset.stop);
  });
  container.querySelector('.mapa').addEventListener('keydown', (e) => {
    const g = e.target.closest('[data-stop]');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      tocar(g.dataset.stop);
    }
  });

  // Abre já mostrando o que fazer a seguir e rola até lá.
  const foco = proxima || samuraiEm;
  if (proxima) abrirPainel(proxima);
  requestAnimationFrame(() => {
    container.querySelector(`[data-stop="${foco}"]`)?.scrollIntoView({ block: 'center' });
  });
}
