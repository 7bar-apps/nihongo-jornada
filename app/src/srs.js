// Repetição espaçada — sistema de caixas de Leitner. Lógica pura, sem DOM.
// Um "card" é { box: number, dueAt: number(ms), ... }. Caixas de 0 a 4.

const INTERVALOS_DIAS = [0, 1, 3, 7, 16];
const MAX_BOX = INTERVALOS_DIAS.length - 1;

// Intervalo em dias para uma caixa (fora da faixa → extremo mais próximo).
export function intervalForBox(box) {
  const b = Math.max(0, Math.min(MAX_BOX, box));
  return INTERVALOS_DIAS[b];
}

// Acerto sobe uma caixa (até o teto); erro volta à caixa 0.
export function nextBox(box, correct) {
  if (!correct) return 0;
  return Math.min(MAX_BOX, box + 1);
}

// Vencido quando a data de revisão já chegou (dueAt <= now).
export function isDue(card, now) {
  return card.dueAt <= now;
}

// Fila de estudo: todas as revisões vencidas (box > 0) + no máximo `maxNew`
// cards novos (box === 0). Ordena por dueAt crescente (mais atrasado primeiro).
export function dueQueue(cards, now, maxNew) {
  const vencidos = cards
    .filter((c) => isDue(c, now))
    .sort((a, b) => a.dueAt - b.dueAt);
  const revisoes = vencidos.filter((c) => c.box > 0);
  const novos = vencidos.filter((c) => c.box === 0).slice(0, maxNew);
  return [...revisoes, ...novos];
}
