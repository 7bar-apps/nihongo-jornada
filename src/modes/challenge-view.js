// Renderização de um desafio de prática (mcq / fill / flash), compartilhada
// entre a sessão de uma parada e os treinos paralelos. Só DOM; a lógica de
// montagem dos desafios vive em engine/session-builder.js.
import { renderPrompt } from './fill-blank.js';
import { ruby, escapeHtml } from '../ui/ruby.js';
import { speakSequence } from '../ui/speak.js';

const ehKana = (it) => typeof it.char === 'string';
const falarJa = (texto) => speakSequence([{ text: texto, lang: 'ja-JP' }]);

// Dado o conjunto de itens em jogo (pool), devolve a função que preenche um
// botão de opção. Opções viram cartões com figura quando correspondem a uma
// palavra com emoji. tipo: 'pt' (traduções), 'jp' (palavras) ou 'texto'.
export function makeOptionFiller(pool) {
  const readingMap = {};
  for (const it of pool) {
    if (!ehKana(it) && it.kana) readingMap[it.kanji || it.kana] = it.kana;
  }
  const rubyWord = (w) => ruby(w, readingMap[w]);

  const porPt = {};
  const porPalavra = {};
  for (const it of pool) {
    if (ehKana(it)) continue;
    porPt[it.pt] = it;
    porPalavra[it.kanji || it.kana] = it;
  }

  return function preencherOpcao(botao, op, tipo) {
    const it = tipo === 'pt' ? porPt[op] : tipo === 'jp' ? porPalavra[op] : null;
    const rotulo = tipo === 'jp' ? rubyWord(op) : escapeHtml(op);
    botao.dataset.valor = op;
    if (it && it.emoji) {
      botao.classList.add('com-figura');
      botao.innerHTML = `<span class="opcao-figura" aria-hidden="true">${it.emoji}</span><span class="opcao-rotulo">${rotulo}</span>`;
    } else {
      botao.innerHTML = `<span class="opcao-rotulo">${rotulo}</span>`;
    }
  };
}

// HTML do enunciado. Furigana aparece em cima do kanji só quando o enunciado é
// a própria palavra em japonês (jp-pt); nos demais lados, não.
function promptHtmlDe(d, byId) {
  if (d.kind === 'fill') {
    return `<div class="frase-jp" id="frase">${escapeHtml(renderPrompt(d.template))}</div>
      ${d.furigana ? `<div class="frase-furi">${escapeHtml(renderPrompt(d.furigana))}</div>` : ''}
      ${d.pt ? `<div class="frase-pt">${escapeHtml(d.pt)}</div>` : ''}`;
  }
  let promptHtml;
  if (d.lado === 'jp-pt') {
    const it = byId(d.itemId);
    promptHtml = it ? ruby(d.prompt, d.prompt !== it.kana ? it.kana : null) : escapeHtml(d.prompt);
  } else {
    // reading (a leitura é a resposta), pt-jp e kana: sem furigana no enunciado
    promptHtml = escapeHtml(d.prompt);
  }
  const grande = d.lado === 'kana-romaji' ? ' frase-kana' : '';
  return `<div class="pergunta">${escapeHtml(d.enunciado)}</div><div class="frase-jp${grande}">${promptHtml}</div>`;
}

// Renderiza um desafio no container. headerHtml é o cabeçalho (barra/progresso)
// de quem chama. onDone(correct) é chamado quando a resposta é finalizada:
// escolha (mcq/fill) após o realce de acerto/erro; flash ao tocar Lembrei/Não.
export function renderChallenge(container, d, { byId, pool, headerHtml = '', onDone }) {
  const preencherOpcao = makeOptionFiller(pool);

  if (d.kind === 'flash') {
    const it = byId(d.itemId);
    const frenteHtml = it ? ruby(d.frente, d.frente !== it.kana ? it.kana : null) : escapeHtml(d.frente);
    container.innerHTML = `
      ${headerHtml}
      <div class="flash" id="flash">
        <div class="flash-frente">${frenteHtml}</div>
        <div class="flash-verso oculto">${escapeHtml(d.verso)}</div>
        <p class="dica" id="dica">Você lembra o significado? Toque para conferir</p>
      </div>
      <div class="acoes oculto" id="acoes">
        <button class="btn secundario" id="errei">Não lembrei</button>
        <button class="btn" id="acertei">Lembrei</button>
      </div>`;

    container.querySelector('#flash').addEventListener('click', () => {
      container.querySelector('.flash-verso').classList.remove('oculto');
      container.querySelector('#dica').classList.add('oculto');
      container.querySelector('#acoes').classList.remove('oculto');
      if (it) falarJa(it.kana);
    });
    container.querySelector('#acertei').addEventListener('click', () => onDone(true));
    container.querySelector('#errei').addEventListener('click', () => onDone(false));
    return;
  }

  container.innerHTML = `
    ${headerHtml}
    <div class="enunciado">${promptHtmlDe(d, byId)}</div>
    <div class="opcoes-grade duas${d.lado === 'romaji-kana' ? ' opcoes-kana' : ''}" id="opcoes"></div>`;

  const grade = container.querySelector('#opcoes');
  const tipoOpcao = d.kind !== 'mcq' ? 'texto' : d.lado === 'pt-jp' ? 'jp' : d.lado === 'jp-pt' ? 'pt' : 'texto';

  d.opcoes.forEach((op) => {
    const b = document.createElement('button');
    b.className = 'opcao';
    preencherOpcao(b, op, tipoOpcao);
    b.addEventListener('click', () => {
      if (grade.dataset.respondido) return;
      grade.dataset.respondido = '1';
      const correct = op === d.resposta;
      if (correct) {
        b.classList.add('ok');
        if (d.kind === 'fill') {
          const fr = container.querySelector('#frase');
          if (fr) fr.textContent = renderPrompt(d.template, d.resposta);
        }
      } else {
        b.classList.add('erro');
        [...grade.children].find((el) => el.dataset.valor === d.resposta)?.classList.add('ok');
      }
      setTimeout(() => onDone(correct), correct ? 650 : 1100);
    });
    grade.appendChild(b);
  });
}
