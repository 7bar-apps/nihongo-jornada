// Montagem de rodadas de exercício — lógica pura, sem DOM.
import { dueQueue } from '../srs.js';

// Embaralhamento Fisher-Yates com rng injetável (padrão Math.random) para testes.
function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Itens elegíveis e o par (left/right) conforme o lado do exercício.
function paraPar(item, side) {
  const word = item.kanji || item.kana;
  switch (side) {
    case 'word-pt':
      return { id: item.id, left: word, right: item.pt };
    case 'kanji-pt':
      return item.kanji ? { id: item.id, left: item.kanji, right: item.pt } : null;
    case 'kanji-kana':
      return item.kanji ? { id: item.id, left: item.kanji, right: item.kana } : null;
    default:
      return null;
  }
}

// Monta uma rodada de parear: filtra elegíveis, embaralha, pega até `size`.
// options: { side, size, rng? }
export function buildMatchRound(items, { side, size, rng } = {}) {
  const elegiveis = items.map((it) => paraPar(it, side)).filter(Boolean);
  const escolhidos = shuffle(elegiveis, rng).slice(0, Math.min(size, elegiveis.length));
  return { pairs: escolhidos };
}

// Fila de flashcards: mapeia itens para cards de progresso e aplica a lógica de SRS.
export function buildFlashcardQueue(items, state, now, maxNew) {
  const cards = items.map((it) => {
    const c = state.cards[it.id] || { box: 0, dueAt: 0 };
    return { id: it.id, box: c.box, dueAt: c.dueAt };
  });
  return dueQueue(cards, now, maxNew);
}
