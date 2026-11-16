// Área de desenho de kanji (SVG). Desenha o guia (sombra ou traços sólidos) a
// partir dos caminhos do KanjiVG, captura o traço do ponteiro, confere com o
// motor puro (stroke.js) e avança traço a traço. Ao concluir, chama onConcluido.
import { strokeOk, tracosVisiveis } from '../engine/stroke.js';
import { escapeHtml } from './ruby.js';

const SVGNS = 'http://www.w3.org/2000/svg';

export function renderWrite(container, d, it, { cabecalho = '', onConcluido } = {}) {
  const total = d.tracos.length;
  let feitos = 0;
  let verOrdem = false;

  const [, , wStr, hStr] = (d.vb || '0 0 109 109').split(/\s+/);
  const W = Number(wStr) || 109;
  const H = Number(hStr) || 109;

  const dica = it ? `${escapeHtml(it.pt || '')}${it.kana ? ' · ' + escapeHtml(it.kana) : ''}` : '';
  const instr = d.modo === 'faltantes'
    ? 'Complete os traços que faltam, na ordem.'
    : 'Trace por cima da sombra, seguindo a ordem.';

  container.innerHTML = `
    ${cabecalho}
    <div class="escrita">
      <p class="escrita-dica"><span class="escrita-kanji">${escapeHtml(d.kanji)}</span> ${dica}</p>
      <p class="sub">${instr}</p>
      <svg class="escrita-area" viewBox="${escapeHtml(d.vb || '0 0 109 109')}" xmlns="${SVGNS}" aria-label="Área de escrita de kanji">
        <rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" class="escrita-moldura"/>
        <line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" class="escrita-grade"/>
        <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" class="escrita-grade"/>
        <g class="escrita-guia"></g>
        <g class="escrita-num"></g>
        <path class="escrita-vivo" fill="none"/>
      </svg>
      <div class="escrita-leitura oculto" id="escrita-leitura" aria-live="polite"></div>
      <div class="escrita-acoes">
        <button class="btn secundario" id="ver-ordem">Ver ordem</button>
      </div>
    </div>`;

  const svg = container.querySelector('.escrita-area');
  const gGuia = svg.querySelector('.escrita-guia');
  const gNum = svg.querySelector('.escrita-num');
  const vivo = svg.querySelector('.escrita-vivo');

  // Redesenha o guia conforme os traços já feitos; devolve o índice do traço atual.
  function pinta() {
    const { solidos, fantasmas, alvoAtual } = tracosVisiveis(total, d.modo, feitos);
    const partes = [];
    for (const i of solidos) partes.push(`<path d="${escapeHtml(d.tracos[i])}" class="escrita-feito"/>`);
    for (const i of fantasmas) {
      partes.push(`<path d="${escapeHtml(d.tracos[i])}" class="${i === alvoAtual ? 'escrita-alvo' : 'escrita-fantasma'}"/>`);
    }
    gGuia.innerHTML = partes.join('');
    gNum.innerHTML = verOrdem
      ? d.tracos.map((dd, i) => {
          const p = inicioDoPath(dd);
          return p ? `<text x="${p.x}" y="${p.y}" class="escrita-numero">${i + 1}</text>` : '';
        }).join('')
      : '';
    return alvoAtual;
  }

  // Primeiro ponto de um caminho "M x,y …".
  function inicioDoPath(dStr) {
    const m = dStr.match(/^M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/);
    return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
  }

  function pontoViewBox(ev) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    const loc = pt.matrixTransform(m.inverse());
    return { x: loc.x, y: loc.y };
  }

  let desenhando = false;
  let pts = [];

  svg.addEventListener('pointerdown', (ev) => {
    if (tracosVisiveis(total, d.modo, feitos).alvoAtual === null) return;
    desenhando = true;
    pts = [pontoViewBox(ev)];
    vivo.setAttribute('d', '');
    try { svg.setPointerCapture(ev.pointerId); } catch { /* ok */ }
    ev.preventDefault();
  });

  svg.addEventListener('pointermove', (ev) => {
    if (!desenhando) return;
    pts.push(pontoViewBox(ev));
    vivo.setAttribute('d', 'M' + pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L'));
    ev.preventDefault();
  });

  function finaliza(ev) {
    if (!desenhando) return;
    desenhando = false;
    ev.preventDefault();
    const alvoIdx = tracosVisiveis(total, d.modo, feitos).alvoAtual;
    const alvoEl = gGuia.querySelector('.escrita-alvo');
    if (alvoIdx != null && alvoEl && pts.length >= 2) {
      const L = alvoEl.getTotalLength();
      if (L > 0) {
        const a = alvoEl.getPointAtLength(0);
        const b = alvoEl.getPointAtLength(L);
        if (strokeOk(pts, [{ x: a.x, y: a.y }, { x: b.x, y: b.y }])) feitos += 1;
      }
    }
    vivo.setAttribute('d', '');
    if (pinta() === null) {
      // Concluído: mostra a leitura — kana → romaji; kanji → hiragana.
      const leitura = it ? (it.char ? it.romaji : it.kana) : '';
      const el = container.querySelector('#escrita-leitura');
      if (leitura && el) { el.textContent = leitura; el.classList.remove('oculto'); }
      if (onConcluido) onConcluido();
    }
  }

  svg.addEventListener('pointerup', finaliza);
  svg.addEventListener('pointercancel', finaliza);

  container.querySelector('#ver-ordem').addEventListener('click', () => {
    verOrdem = !verOrdem;
    pinta();
  });

  pinta();
}
