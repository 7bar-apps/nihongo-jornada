// Conferência leve de traço e sequência de traços por modo. Lógica pura, sem DOM.
// Coordenadas no espaço do viewBox do kanji (KanjiVG usa 0..109).

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const range = (ini, fim) => Array.from({ length: Math.max(0, fim - ini) }, (_, i) => ini + i);

// Aceita um traço desenhado se seus extremos estão perto dos extremos do alvo
// (tolerância generosa) E a direção geral bate (produto escalar > 0). Pensado
// para ser permissivo: orienta sem punir pequenas imprecisões.
export function strokeOk(desenhado, alvo, opts = {}) {
  const tol = opts.tol ?? 22;
  if (!Array.isArray(desenhado) || desenhado.length < 2) return false;
  if (!Array.isArray(alvo) || alvo.length < 2) return false;
  const sD = desenhado[0], eD = desenhado[desenhado.length - 1];
  const sA = alvo[0], eA = alvo[alvo.length - 1];
  if (dist(sD, sA) > tol || dist(eD, eA) > tol) return false;
  const vD = { x: eD.x - sD.x, y: eD.y - sD.y };
  const vA = { x: eA.x - sA.x, y: eA.y - sA.y };
  return vD.x * vA.x + vD.y * vA.y > 0;
}

// Quais traços mostrar como já prontos (sólidos), quais como guia (fantasma) e
// qual é o traço a desenhar agora. No modo "faltantes", a primeira metade já
// vem sólida e o aluno completa o resto. `feitos` = traços já desenhados pelo aluno.
export function tracosVisiveis(total, modo, feitos) {
  const pre = modo === 'faltantes' ? Math.floor(total / 2) : 0;
  const prontos = pre + feitos;
  return {
    solidos: range(0, prontos),
    fantasmas: range(prontos, total),
    alvoAtual: prontos < total ? prontos : null,
  };
}
