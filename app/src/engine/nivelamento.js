// Teste de nivelamento (Premium) — lógica pura, sem DOM. Um amostrador leve
// (não usa o FORMATO de simulado) monta um questionário do nível-alvo; pela
// pontuação, estima até onde o aluno domina e marca unidades como concluídas.
const ORDEM = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Questionário: amostra vocabulário dos módulos até o nível-alvo e monta MCQs
// (japonês → português). Cada questão tem a resposta entre as opções.
export function montarNivelamento(content, nivelAlvo, rng = Math.random, n = 12) {
  const alvo = ORDEM[nivelAlvo] || 5;
  const mods = (content.curriculo.modulos || [])
    .map((m) => content.modulo(m.id))
    .filter((m) => m && m.nivel && ORDEM[m.nivel] <= alvo);
  const vocab = mods.flatMap((m) => (m.vocab || []).filter((v) => v.pt && (v.kanji || v.kana)));
  const questoes = shuffle(vocab, rng).slice(0, n).map((it) => {
    const distr = shuffle(vocab.filter((v) => v.pt !== it.pt), rng).slice(0, 3).map((v) => v.pt);
    const opcoes = shuffle([it.pt, ...[...new Set(distr)]], rng);
    return { kind: 'mcq', itemId: it.id, lado: 'jp-pt', enunciado: 'Qual a tradução?', prompt: it.kanji || it.kana, resposta: it.pt, opcoes };
  }).filter((q) => q.opcoes.length >= 2 && q.opcoes.includes(q.resposta));
  return { nivel: nivelAlvo, questoes };
}

// Estima a posição pela pontuação (0–100): marca as unidades ABAIXO do alvo, na
// fração correspondente, como concluídas (todas as suas paradas, inclusive o
// -desafio). Devolve os ids de parada a concluir e os ids de módulo cobertos.
export function estimarPosicao(pct, stops, modulos, nivelAlvo) {
  const alvo = ORDEM[nivelAlvo] || 5;
  const abaixo = modulos.filter((m) => m.nivel && ORDEM[m.nivel] < alvo);
  const frac = Math.max(0, Math.min(1, pct / 100));
  const nConcluir = Math.round(frac * abaixo.length);
  const concluir = abaixo.slice(0, nConcluir);
  const ids = new Set(concluir.map((m) => m.id));
  return {
    stopIdsConcluir: stops.filter((s) => ids.has(s.moduloId)).map((s) => s.id),
    moduloIdsConcluir: concluir.map((m) => m.id),
  };
}
