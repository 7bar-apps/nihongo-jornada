// Estado de progresso do estudo — funções puras e imutáveis.
// Depende só de srs.js. `now` é timestamp em ms.
import { nextBox, intervalForBox } from './srs.js';

const DIA_MS = 86400000;
const MASTER_BOX = 4;

export function emptyProgress() {
  return { cards: {}, settings: { romaji: true } };
}

// Registra um resultado para um item e devolve um NOVO estado (não muta o anterior).
export function recordResult(state, itemId, correct, now) {
  const atual = state.cards[itemId] || { box: 0, dueAt: 0, acertos: 0, erros: 0 };
  const box = nextBox(atual.box, correct);
  const card = {
    box,
    dueAt: now + intervalForBox(box) * DIA_MS,
    acertos: atual.acertos + (correct ? 1 : 0),
    erros: atual.erros + (correct ? 0 : 1),
    ultimaVez: now,
  };
  return {
    ...state,
    cards: { ...state.cards, [itemId]: card },
  };
}

export function isMastered(state, itemId) {
  const card = state.cards[itemId];
  return !!card && card.box >= MASTER_BOX;
}

// Fração (0..1) de itens dominados numa lista. Lista vazia → 0.
export function aulaProgress(state, itemIds) {
  if (itemIds.length === 0) return 0;
  const dominados = itemIds.filter((id) => isMastered(state, id)).length;
  return dominados / itemIds.length;
}
