// Tela principal: o mapa da jornada. O campo, as trilhas e as paradas vêm de
// journey.js e map-layout.js; aqui só desenhamos e tratamos os toques.
import { listStops, stopStatus, nextStop, samuraiStop, paradaSeguinte } from '../engine/journey.js';
import { layoutMap } from '../engine/map-layout.js';
import { stopInfo, nivelDe, NIVEL_MAX } from '../progress.js';
import { escapeHtml } from './ruby.js';
import { personagemSvg, equipDe } from './samurai.js';
import { sceneryHtml, portalHtml } from './scenery.js';
import { curriculoComCenarios, ROTULO_NIVEL } from '../engine/cenarios.js';

const BOTAO = { disponivel: 'Começar', 'em-andamento': 'Continuar', concluida: 'Refazer', bloqueada: null };

// Raminho lateral: curva suave que SAI NA HORIZONTAL do meio da bolinha principal
// e chega na horizontal à lateral (tangentes horizontais → bezier cúbica elegante).
// A variação para cima/baixo vem da altura própria de cada lateral (no layout).
function curvaLateral(a, b) {
  const dirH = b.x >= a.x ? 1 : -1;
  const h = Math.abs(b.x - a.x) * 0.5;
  const c1x = (a.x + dirH * h).toFixed(1);
  const c2x = (b.x - dirH * h).toFixed(1);
  return `M${a.x} ${a.y} C ${c1x} ${a.y}, ${c2x} ${b.y}, ${b.x} ${b.y}`;
}

// Conteúdo do painel de uma parada. Puro.
const ROTULO_TIPO = { desafio: 'Desafio', escrita: 'Escrita', palavras: 'Palavras' };

export function stopPanelModel(stop, modulo, status, info, requerTitulo) {
  const rot = ROTULO_TIPO[stop.tipo] || `Lição ${stop.indice + 1}`;
  let aviso = '';
  if (status === 'bloqueada') {
    aviso = stop.lateral
      ? 'Conclua a lição ao lado para abrir esta prática.'
      : stop.indice === 0 && requerTitulo
        ? `Conclua o desafio de ${requerTitulo} para abrir este caminho.`
        : 'Conclua a parada anterior para abrir esta.';
  }
  const descricao = stop.tipo === 'desafio' ? 'Mistura tudo o que você viu neste módulo.'
    : stop.tipo === 'escrita' ? 'Treine escrever à mão os caracteres desta lição.'
    : stop.tipo === 'palavras' ? 'Pratique as palavras formadas com estas sílabas.'
    : stop.indice === 0 && modulo.cena ? modulo.cena
    : stop.titulo;
  return {
    titulo: `${modulo.titulo} · ${rot}`,
    descricao,
    resultado: info.tentada
      ? `Melhor resultado: ${info.melhorPct}%${info.concluida ? ` · Nível ${nivelDe(info)} de ${NIVEL_MAX}` : ''}`
      : '',
    botao: BOTAO[status] ?? null,
    aviso,
  };
}

// Quais treinos paralelos (só vocabulário / só escrita) oferecer no painel de uma
// lição. Puro. Nunca em parada bloqueada nem fora de 'licao'. Vocabulário se houver
// palavra (item com pt); Escrita se houver glifo com dados de traço em `strokes`.
export function treinoOpcoes(stop, status, itens, strokes) {
  if (status === 'bloqueada' || stop.tipo !== 'licao') return { vocab: false, escrita: false };
  const palavras = [...(itens.novos || []), ...(itens.palavras || [])];
  const ehKana = (it) => typeof it.char === 'string';
  const glifo = (it) => (ehKana(it) ? it.char : it.kanji || it.kana);
  const temTraco = (it) => {
    const g = glifo(it);
    return !!(g && strokes && strokes[g] && (strokes[g].tracos || []).length);
  };
  return {
    vocab: palavras.some((it) => it.pt && !ehKana(it)),
    escrita: palavras.some(temTraco),
  };
}

const CADEADO = `<g class="no-cadeado"><rect x="-6" y="-2" width="12" height="10" rx="2"/><path d="M-4 -2 v-3 a4 4 0 0 1 8 0 v3" fill="none"/></g>`;

function simbolo(stop, status, nivel = 0) {
  if (status === 'bloqueada') return CADEADO;
  if (stop.tipo === 'escrita') return `<text class="no-texto no-texto-lat" y="5">✍️</text>`;
  if (stop.tipo === 'palavras') return `<text class="no-texto no-texto-lat" y="5">💬</text>`;
  if (status === 'concluida' && nivel >= NIVEL_MAX) return `<text class="no-texto" y="7">👑</text>`;
  if (status === 'concluida') return `<text class="no-texto" y="6">✓</text>`;
  if (stop.tipo === 'desafio') return `<text class="no-texto" y="6">★</text>`;
  return `<text class="no-texto" y="6">${stop.indice + 1}</text>`;
}

const ROTULO_STATUS = { bloqueada: 'bloqueada', disponivel: 'disponível', 'em-andamento': 'em andamento', concluida: 'concluída' };

// Raio de uma bolinha no mapa (desafio maior; laterais menores).
const raio = (s) => (s.tipo === 'desafio' ? 27 : s.lateral ? 15 : 22);

// Sol nascente (seleção): anel fino + 12 raios triangulares pequenos.
// Anel de domínio: 5 arcos em volta da bolinha; acesos = nível atingido.
export function nivelHtml(r, nivel) {
  const R = r + 5.5, gap = 0.22, passo = (2 * Math.PI) / NIVEL_MAX;
  const p = (a) => `${(Math.cos(a) * R).toFixed(1)} ${(Math.sin(a) * R).toFixed(1)}`;
  let arcos = '';
  for (let i = 0; i < NIVEL_MAX; i++) {
    const a0 = -Math.PI / 2 + i * passo + gap / 2, a1 = a0 + passo - gap;
    arcos += `<path class="nivel-seg${i < nivel ? ' on' : ''}" d="M${p(a0)} A${R} ${R} 0 0 1 ${p(a1)}"/>`;
  }
  return `<g class="no-nivel" aria-hidden="true">${arcos}</g>`;
}

function solHtml(r) {
  const ri = r + 9, re = r + 14, meia = 0.1; // raio interno/externo e meia-largura (rad)
  const p = (a, d) => `${(Math.cos(a) * d).toFixed(1)},${(Math.sin(a) * d).toFixed(1)}`;
  let raios = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    raios += `<polygon points="${p(a - meia, ri)} ${p(a, re)} ${p(a + meia, ri)}"/>`;
  }
  return `<g class="no-sol" aria-hidden="true"><circle r="${r + 7}"/><g class="no-sol-raios">${raios}</g></g>`;
}

export function mountMap(container, _params, deps) {
  const { content, progress } = deps.ctx;
  const curriculo = content.curriculo;
  const stops = deps.ctx.stops || listStops(curriculo, content.modulos);
  const status = stopStatus(curriculo, stops, progress);
  // Cenário de cada trecho pelo nível (interior no N5, cidade no N4…).
  const mapa = layoutMap(curriculoComCenarios(curriculo, content.modulos), stops);

  const stopDe = Object.fromEntries(stops.map((s) => [s.id, s]));
  const noDe = Object.fromEntries(mapa.nodes.map((n) => [n.stopId, n]));
  const modDe = Object.fromEntries(curriculo.modulos.map((m) => [m.id, m]));

  const samuraiEm = samuraiStop(curriculo, stops, status);
  const proxima = nextStop(curriculo, stops, status);
  const primeiro = noDe[stops[0].id];

  const faixas = mapa.faixas
    .map((f) => `<rect class="faixa cen-${f.cenario}" x="0" y="${f.y0}" width="${mapa.width}" height="${f.y1 - f.y0}"/>`)
    .join('');
  // Marco no começo de cada nível do JLPT (onde o caminho entra na faixa).
  const marcos = mapa.faixas.filter((f) => f.nivel && ROTULO_NIVEL[f.nivel]).map((f) => {
    // No meio do vão livre entre a última parada do nível anterior (abaixo) e a
    // primeira deste (acima), descontando o tamanho de cada bolinha.
    const r = (n) => raio(stopDe[n.stopId]) + 7; // bolinha + halo
    const tronco = mapa.nodes.filter((n) => !stopDe[n.stopId].lateral);
    const abaixo = tronco.filter((n) => n.y >= f.y1).sort((a, b) => a.y - b.y)[0];
    const acima = tronco.filter((n) => n.y < f.y1).sort((a, b) => b.y - a.y)[0];
    const y = abaixo && acima ? Math.round((abaixo.y - r(abaixo) + acima.y + r(acima)) / 2) : f.y1;
    return `<g class="marco-nivel" transform="translate(${mapa.width / 2} ${y})">
      <rect x="-56" y="-11" width="112" height="22" rx="11" class="marco-fundo"/>
      <text x="0" y="4" text-anchor="middle" class="marco-texto">⛩ ${escapeHtml(ROTULO_NIVEL[f.nivel])}</text>
    </g>`;
  }).join('');

  // Trilhas laterais só aparecem quando a bolinha está liberada (sem cadeado).
  const trilhas = mapa.trilhas
    .filter((t) => !(t.tipo === 'lateral' && status[t.para] === 'bloqueada'))
    .map((t) => {
      const a = noDe[t.de], b = noDe[t.para];
      // Laterais: arco de verdade — ponto de controle deslocado PERPENDICULAR à
      // linha (num trecho curto a tangente vertical mal curva; este arco é visível).
      if (t.tipo === 'lateral') {
        // Começa na BORDA (meio lateral) da bolinha principal e termina na borda da lateral.
        const dirH = b.x >= a.x ? 1 : -1;
        const ini = { x: a.x + dirH * raio(stopDe[t.de]), y: a.y };
        const fim = { x: b.x - dirH * raio(stopDe[t.para]), y: b.y };
        return { borda: '', leito: `<path class="trilha trilha-lateral" fill="none" d="${curvaLateral(ini, fim)}"/>` };
      }
      // Tronco e ramos: caminho curvo (tangentes verticais) em vez de reta.
      const my = (a.y + b.y) / 2;
      const d = `M${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
      const caminho = (cls) => `<path class="${cls}" fill="none" d="${d}"/>`;
      const feita = status[t.de] === 'concluida' && status[t.para] !== 'bloqueada';
      return { borda: t.tipo === 'tronco' ? caminho('trilha-borda') : '', leito: caminho(`trilha trilha-${t.tipo}${feita ? ' trilha-feita' : ''}`) };
    });
  // Primeiro todas as bordas, depois os leitos: o caminho fica contínuo nas curvas.
  const trilhasHtml = trilhas.map((t) => t.borda).join('') + trilhas.map((t) => t.leito).join('');

  const nos = mapa.nodes
    .filter((n) => { const s = stopDe[n.stopId]; return !(s.lateral && status[n.stopId] === 'bloqueada'); })
    .map((n) => {
      const s = stopDe[n.stopId];
      const st = status[n.stopId];
      const r = raio(s);
      const rotTipo = s.tipo === 'desafio' ? 'desafio'
        : s.tipo === 'escrita' ? 'escrita'
        : s.tipo === 'palavras' ? 'palavras'
        : `lição ${s.indice + 1}`;
      const nivel = st === 'concluida' ? nivelDe(stopInfo(progress, n.stopId)) : 0;
      const nome = `${modDe[s.moduloId].titulo}, ${rotTipo}, ${ROTULO_STATUS[st]}${nivel ? `, nível ${nivel} de ${NIVEL_MAX}` : ''}`;
      return `
        <g class="no st-${st} tipo-${s.tipo}${nivel ? ` nivel-${nivel}` : ''}${n.stopId === proxima ? ' no-proxima' : ''}" data-stop="${n.stopId}"
           transform="translate(${n.x} ${n.y})" tabindex="0" role="button" aria-label="${escapeHtml(nome)}">
          <circle class="no-halo" r="${r + 7}"/>
          ${solHtml(r)}
          <circle class="no-base" r="${r}"/>
          ${nivel ? nivelHtml(r, nivel) : ''}
          ${simbolo(s, st, nivel)}
        </g>`;
    })
    .join('');

  const rotulos = mapa.rotulos
    .map((r) => {
      const m = modDe[r.moduloId];
      if (r.lado === 'topo') {
        return `<text class="rotulo rotulo-topo" x="${r.x}" y="${r.y - 36}" text-anchor="middle">${escapeHtml(m.titulo)}</text>`;
      }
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
      <button class="engrenagem so-estreito" data-lateral="esq" aria-label="Perfil e inventário">☰</button>
      <h1>${escapeHtml(curriculo.titulo || 'Nihongo')}</h1>
      <button class="engrenagem so-estreito" data-lateral="dir" aria-label="Premium e contato">♡</button>
    </header>
    <svg class="mapa" viewBox="0 0 ${mapa.width} ${mapa.height}" role="group" aria-label="Mapa da jornada">
      ${faixas}
      ${sceneryHtml(mapa.faixas, mapa.nodes, mapa.width)}
      ${portalHtml(primeiro.x, Math.min(mapa.height - 8, primeiro.y + 62))}
      ${trilhasHtml}
      ${rotulos}
      ${marcos}
      ${nos}
      <g class="samurai" id="samurai">${personagemSvg(deps.ctx.personagem, equipDe(deps.ctx.inventario, deps.ctx.catalogo))}</g>
    </svg>
    <div class="painel-parada oculto" id="painel" role="dialog" aria-live="polite"></div>`;

  container.querySelectorAll('[data-lateral]').forEach((b) =>
    b.addEventListener('click', () => document.getElementById(`lateral-${b.dataset.lateral}`)?.classList.add('aberta')));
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
    const resumo = s.tipo === 'desafio' ? `${itens.revisao.length} itens do módulo`
      : s.tipo === 'escrita' ? `${itens.novos.length} caracteres para escrever`
      : s.tipo === 'palavras' ? `${itens.novos.length} palavras`
      : `${itens.novos.length} itens novos${s.indice === 0 && m.tema ? ` · ${m.tema}` : ''}`;

    container.querySelectorAll('.no-sel').forEach((el) => el.classList.remove('no-sel'));
    container.querySelector(`[data-stop="${stopId}"]`)?.classList.add('no-sel');

    // Treinos paralelos (só vocabulário / só escrita) desta lição, quando houver material.
    const op = treinoOpcoes(s, st, itens, content.strokes);
    const treinos = op.vocab || op.escrita
      ? `<div class="painel-treinos">
          ${op.escrita ? `<a class="btn secundario" href="#/treino/escrita/${stopId}">✍️ Escrita</a>` : ''}
          ${op.vocab ? `<a class="btn secundario" href="#/treino/vocab/${stopId}">📝 Vocabulário</a>` : ''}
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

  // Ao voltar de uma lição, o personagem fica onde você parou (e não pula para
  // a próxima pendente); na primeira abertura, vai para a próxima a fazer.
  // Se a lição de onde você voltou foi concluída, ele caminha para a seguinte.
  const voltou = deps.ctx.ultimaParada;
  const seguinte = voltou && noDe[voltou] && status[voltou] === 'concluida'
    ? paradaSeguinte(curriculo, stops, status, voltou) : null;
  const caminhar = !!(seguinte && noDe[seguinte]);
  let atual = caminhar ? seguinte
    : voltou && noDe[voltou] && status[voltou] !== 'bloqueada' ? voltou : proxima || samuraiEm;
  if (caminhar) deps.ctx.ultimaParada = seguinte;
  function tocar(stopId) {
    atual = stopId;
    if (status[stopId] !== 'bloqueada') posicionar(stopId); // o samurai caminha até a parada
    abrirPainel(stopId);
  }

  // Setas: ↑/↓ andam pelo caminho principal (ordem do currículo); ←/→ vão às
  // bolinhas laterais da lição atual (e voltam dela). Sem opção nessa direção,
  // cai na bolinha visível mais próxima (ex.: ramos fora do tronco).
  const tipoMod = (s) => modDe[s.moduloId].tipo;
  const visivel = (s) => !(s.lateral && status[s.id] === 'bloqueada');
  function navegar(dir) {
    const s = stopDe[atual];
    if (!s) return;
    const base = s.lateral ? stopDe[s.parent] : s;
    let alvo = null;
    if (dir === 'up' || dir === 'down') {
      const seq = stops.filter((x) => !x.lateral && (tipoMod(base) === 'tronco'
        ? tipoMod(x) === 'tronco' : x.moduloId === base.moduloId));
      const i = seq.indexOf(base);
      if (s.lateral && dir === 'down') alvo = base.id; // da lateral, ↓ volta à lição
      else alvo = seq[i + (dir === 'up' ? 1 : -1)]?.id || null;
    } else {
      const lado = (x) => (dir === 'left' ? noDe[x.id].x < noDe[base.id].x : noDe[x.id].x > noDe[base.id].x);
      if (s.lateral) alvo = lado(s) ? null : base.id; // lado oposto → volta à lição
      else alvo = stops.find((x) => x.lateral && x.parent === base.id && visivel(x) && lado(x))?.id || null;
    }
    if (!alvo) alvo = maisProximo(dir);
    if (alvo) {
      tocar(alvo);
      container.querySelector(`[data-stop="${alvo}"]`)?.focus({ preventScroll: true });
      container.querySelector(`[data-stop="${alvo}"]`)?.scrollIntoView({ block: 'center' });
    }
  }

  function maisProximo(dir) {
    const cur = noDe[atual];
    let alvo = null, melhor = Infinity;
    for (const n of mapa.nodes) {
      const s = stopDe[n.stopId];
      if (n.stopId === atual || (s.lateral && status[n.stopId] === 'bloqueada')) continue;
      const dx = n.x - cur.x, dy = n.y - cur.y;
      let ok = false, score = 0;
      if (dir === 'up' && dy < -1) { ok = true; score = -dy + Math.abs(dx) * 2.2; }
      else if (dir === 'down' && dy > 1) { ok = true; score = dy + Math.abs(dx) * 2.2; }
      else if (dir === 'left' && dx < -1) { ok = true; score = -dx + Math.abs(dy) * 2.2; }
      else if (dir === 'right' && dx > 1) { ok = true; score = dx + Math.abs(dy) * 2.2; }
      if (ok && score < melhor) { melhor = score; alvo = n.stopId; }
    }
    return alvo;
  }

  container.querySelector('.mapa').addEventListener('click', (e) => {
    const g = e.target.closest('[data-stop]');
    if (g) tocar(g.dataset.stop);
  });
  // Teclado no documento (funciona mesmo se o foco sair do mapa). Enter entra na
  // lição onde o personagem está; numa parada bloqueada só mostra o painel.
  const svg = container.querySelector('.mapa');
  function teclas(e) {
    if (!svg.isConnected) { document.removeEventListener('keydown', teclas); return; }
    if (e.target.closest && e.target.closest('input, textarea, a, button')) return;
    const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
    if (dir) { e.preventDefault(); navegar(dir); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (status[atual] !== 'bloqueada') location.hash = `#/parada/${atual}`;
      else tocar(atual);
    }
  }
  document.addEventListener('keydown', teclas);

  // Abre já mostrando o que fazer a seguir, com o personagem em cima dela.
  const foco = atual;
  if (caminhar) {
    // Começa na lição concluída e anda até a próxima.
    samurai.style.transition = 'none';
    posicionar(voltou);
    void samurai.getBoundingClientRect();
    samurai.style.transition = '';
    setTimeout(() => posicionar(foco), 350);
  } else if (status[foco] !== 'bloqueada') posicionar(foco);
  abrirPainel(foco);
  requestAnimationFrame(() => {
    const el = container.querySelector(`[data-stop="${foco}"]`);
    el?.scrollIntoView({ block: 'center' });
    el?.focus({ preventScroll: true });
  });
}
