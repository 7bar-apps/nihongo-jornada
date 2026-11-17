// Une dois estados de progresso (local e nuvem). Lógica pura.
// Por card mantém o mais avançado (maior box); por parada, concluída se qualquer
// lado concluiu e o maior melhorPct; settings da nuvem prevalecem.

function melhorCard(a, b) {
  if (!a) return b;
  if (!b) return a;
  const ba = a.box || 0, bb = b.box || 0;
  if (bb > ba) return b;
  if (ba > bb) return a;
  return (b.acertos || 0) >= (a.acertos || 0) ? b : a;
}

export function mergeProgress(local = {}, nuvem = {}) {
  local = local || {};
  nuvem = nuvem || {};
  const lc = local.cards || {}, nc = nuvem.cards || {};
  const cards = {};
  for (const id of new Set([...Object.keys(lc), ...Object.keys(nc)])) {
    cards[id] = melhorCard(lc[id], nc[id]);
  }

  const lp = local.paradas || {}, np = nuvem.paradas || {};
  const paradas = {};
  for (const id of new Set([...Object.keys(lp), ...Object.keys(np)])) {
    const a = lp[id] || {}, b = np[id] || {};
    paradas[id] = {
      concluida: !!(a.concluida || b.concluida),
      melhorPct: Math.max(a.melhorPct || 0, b.melhorPct || 0),
      vezes: Math.max(a.vezes || 0, b.vezes || 0),
    };
  }

  const settings = { ...(local.settings || {}), ...(nuvem.settings || {}) };

  // Registro de uso: sessões e simulados unidos por instante (t), sem repetir;
  // tempo por dia fica com o maior valor dos dois lados.
  const unir = (xs, ys, max) => {
    const porT = new Map();
    for (const x of [...(xs || []), ...(ys || [])]) if (x && !porT.has(x.t)) porT.set(x.t, x);
    return [...porT.values()].sort((a, b) => a.t - b.t).slice(-max);
  };
  const tempo = { ...(local.tempo || {}) };
  for (const [dia, seg] of Object.entries(nuvem.tempo || {})) tempo[dia] = Math.max(tempo[dia] || 0, seg);

  return {
    cards, paradas, settings, tempo,
    sessoes: unir(local.sessoes, nuvem.sessoes, 1000),
    simulados: unir(local.simulados, nuvem.simulados, 200),
  };
}
