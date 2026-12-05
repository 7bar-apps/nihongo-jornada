// Treino paralelo de ESCRITA (traçado) de uma lição. Um item por vez: o
// caractere/palavra aparece esmaecido ao fundo como guia e o usuário desenha
// por cima (dedo ou mouse). Prática livre: não grava SRS nem progressão.
import { speakSequence } from '../ui/speak.js';
import { escapeHtml } from '../ui/ruby.js';

// Forma escrevível de um item (puro). guia = o que se desenha; leitura = kana
// (quando difere do guia); som = o que o áudio fala. null se não há o que
// escrever. Vocabulário: kanji ou kana; kana puro: char.
export function writableForm(item) {
  const guia = item.kanji || item.kana || item.char;
  if (!guia) return null;
  const leitura = item.kana && item.kana !== guia ? item.kana : undefined;
  return { guia, leitura, pt: item.pt, som: item.kana || item.char };
}

const falarJa = (texto) => texto && speakSequence([{ text: texto, lang: 'ja-JP' }]);

export function mountEscritaDrill(container, { stopId }, deps) {
  const { content, stops } = deps.ctx;
  const stop = stops.find((s) => s.id === stopId);
  if (!stop) {
    container.innerHTML = `<p class="aviso">Parada não encontrada.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }

  const modulo = content.curriculo.modulos.find((m) => m.id === stop.moduloId);
  const itens = content.stopItems(stop).novos.map(writableForm).filter(Boolean);
  const tituloParada = `${modulo.titulo} · Lição ${stop.indice + 1} · Escrita`;

  if (itens.length === 0) {
    container.innerHTML = `
      <p class="aviso">Esta lição não tem nada para escrever.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }

  let index = 0;
  let feitos = 0;

  function cabecalho() {
    const pct = Math.round((index / itens.length) * 100);
    return `
      <header class="topo">
        <a class="voltar" href="#/">‹ Mapa</a>
        <div class="barra barra-sessao"><div class="barra-fill" style="width:${pct}%"></div></div>
        <p class="sub">${escapeHtml(tituloParada)} · ${index + 1} de ${itens.length}</p>
      </header>`;
  }

  function proximo(consegui) {
    if (consegui) feitos += 1;
    index += 1;
    if (index >= itens.length) fim();
    else tela();
  }

  function tela() {
    const it = itens[index];
    const legenda = [it.leitura, it.pt].filter(Boolean).join(' · ');
    container.innerHTML = `
      ${cabecalho()}
      <p class="sub escrita-instr">Escreva por cima do traço esmaecido.</p>
      <div class="escrita-area">
        <div class="escrita-guia" aria-hidden="true">${escapeHtml(it.guia)}</div>
        <canvas class="escrita-canvas" id="canvas"></canvas>
      </div>
      ${legenda ? `<p class="escrita-legenda">${escapeHtml(legenda)}</p>` : ''}
      <div class="escrita-barra">
        <button class="btn secundario" id="limpar">Limpar</button>
        <button class="btn secundario" id="ouvir">🔊 Ouvir</button>
      </div>
      <div class="acoes" id="acoes">
        <button class="btn secundario" id="nao">Não consegui</button>
        <button class="btn" id="sim">Consegui</button>
      </div>`;

    const canvas = container.querySelector('#canvas');
    const ctx2d = canvas.getContext('2d');
    // O canvas precisa de tamanho em pixels; casa com o tamanho renderizado.
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    ctx2d.lineWidth = 10;
    ctx2d.lineCap = 'round';
    ctx2d.lineJoin = 'round';
    ctx2d.strokeStyle = '#1f2a44';

    let desenhando = false;
    const ponto = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    canvas.addEventListener('pointerdown', (e) => {
      desenhando = true;
      canvas.setPointerCapture(e.pointerId);
      const [x, y] = ponto(e);
      ctx2d.beginPath();
      ctx2d.moveTo(x, y);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!desenhando) return;
      const [x, y] = ponto(e);
      ctx2d.lineTo(x, y);
      ctx2d.stroke();
    });
    const soltar = () => { desenhando = false; };
    canvas.addEventListener('pointerup', soltar);
    canvas.addEventListener('pointercancel', soltar);
    canvas.addEventListener('pointerleave', soltar);

    container.querySelector('#limpar').addEventListener('click', () => {
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    });
    container.querySelector('#ouvir').addEventListener('click', () => falarJa(it.som));
    container.querySelector('#sim').addEventListener('click', () => proximo(true));
    container.querySelector('#nao').addEventListener('click', () => proximo(false));

    falarJa(it.som);
  }

  function fim() {
    container.innerHTML = `
      <div class="fim">
        <h1>Treino de escrita</h1>
        <p class="sub">Você desenhou ${feitos} de ${itens.length}. Quanto mais traçar, mais a mão lembra.</p>
        <p>
          <a class="btn" href="#/">Voltar ao mapa</a>
          <button class="btn secundario" id="denovo">Treinar de novo</button>
        </p>
      </div>`;
    container.querySelector('#denovo').addEventListener('click', () => {
      container.innerHTML = '';
      mountEscritaDrill(container, { stopId }, deps);
    });
  }

  tela();
}
