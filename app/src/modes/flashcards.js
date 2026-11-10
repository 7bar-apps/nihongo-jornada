// Flashcards com repetição espaçada. advance é puro; mountFlashcards monta a tela.
import { buildFlashcardQueue } from '../engine/exercise-factory.js';
import { recordResult } from '../progress.js';

const MAX_NEW = 10;

// Avança a sessão. Acerto → próximo. Erro → recoloca o card no fim da fila.
// Devolve { nextIndex, done, queue } (novo array; não muta o recebido).
export function advance(queue, index, correct) {
  const novaFila = queue.slice();
  if (!correct) novaFila.push(queue[index]);
  const nextIndex = index + 1;
  return { nextIndex, done: nextIndex >= novaFila.length, queue: novaFila };
}

// Frente e verso de um card conforme o tipo de item.
function faces(item, romajiOn) {
  // kana (char/romaji) | número (valor/kana) | vocab (kanji||kana / pt)
  if (item.char) {
    return { frente: item.char, verso: item.romaji };
  }
  if (typeof item.valor === 'number') {
    return { frente: String(item.valor), verso: `${item.kana}${romajiOn ? ` (${item.romaji})` : ''}` };
  }
  const frente = item.kanji || item.kana;
  const linhas = [item.kana !== frente ? item.kana : null, item.pt, romajiOn ? item.romaji : null]
    .filter(Boolean)
    .join(' · ');
  return { frente, verso: linhas };
}

export function mountFlashcards(container, { items, aulaId }, deps) {
  const now = Date.now();
  const fila0 = buildFlashcardQueue(items, deps.ctx.progress, now, MAX_NEW);

  if (fila0.length === 0) {
    container.innerHTML = `<p class="aviso">Nada para revisar agora. Volte mais tarde!</p>
      <p><a class="btn secundario" href="#/aula/${aulaId}">Voltar</a></p>`;
    return;
  }

  // Trabalhamos com ids; o item vem do conteúdo.
  let queue = fila0.map((c) => c.id);
  let index = 0;
  const romajiOn = deps.ctx.progress.settings.romaji;

  function tela() {
    const id = queue[index];
    const item = deps.ctx.content.byId(id);
    const { frente, verso } = faces(item, romajiOn);
    container.innerHTML = `
      <header class="topo">
        <a class="voltar" href="#/aula/${aulaId}">‹ Voltar</a>
        <p class="sub">Card ${index + 1} de ${queue.length}</p>
      </header>
      <div class="flash" id="flash">
        <div class="flash-frente">${frente}</div>
        <div class="flash-verso oculto">${verso}</div>
        <p class="dica" id="dica">toque para revelar</p>
      </div>
      <div class="acoes oculto" id="acoes">
        <button class="btn secundario" id="errei">Errei</button>
        <button class="btn" id="acertei">Acertei</button>
      </div>`;

    const flash = container.querySelector('#flash');
    const versoEl = container.querySelector('.flash-verso');
    const dica = container.querySelector('#dica');
    const acoes = container.querySelector('#acoes');

    flash.addEventListener('click', () => {
      versoEl.classList.remove('oculto');
      dica.classList.add('oculto');
      acoes.classList.remove('oculto');
    });

    const responder = (correct) => {
      deps.ctx.progress = recordResult(deps.ctx.progress, id, correct, Date.now());
      deps.ctx.save();
      const r = advance(queue, index, correct);
      queue = r.queue;
      index = r.nextIndex;
      if (r.done) fim();
      else tela();
    };
    container.querySelector('#acertei').addEventListener('click', () => responder(true));
    container.querySelector('#errei').addEventListener('click', () => responder(false));
  }

  function fim() {
    container.innerHTML = `
      <div class="fim">
        <h1>よくできました！</h1>
        <p class="sub">Sessão concluída.</p>
        <p>
          <a class="btn" href="#/exercicio/${aulaId}/flashcards">Mais uma</a>
          <a class="btn secundario" href="#/aula/${aulaId}">Voltar</a>
        </p>
      </div>`;
  }

  tela();
}
