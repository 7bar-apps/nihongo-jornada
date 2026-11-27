// Simulados do JLPT gerados do curso — lógica pura (sem DOM).
// Uma prova diferente a cada vez (rng), no formato do exame: vocabulário,
// gramática, leitura e escuta. Kanji só os ensinados até o nível; o resto em kana.
import { escritaPalavra, aplicarEscrita } from './kanji-gate.js';

export const FORMATO = {
  N5: { minutos: 40, corte: 80, secoes: { vocabulario: 12, gramatica: 8, leitura: 6, escuta: 6 } },
  N4: { minutos: 50, corte: 90, secoes: { vocabulario: 14, gramatica: 10, leitura: 6, escuta: 6 } },
  N3: { minutos: 70, corte: 95, secoes: { vocabulario: 16, gramatica: 12, leitura: 8, escuta: 6 } },
  N2: { minutos: 105, corte: 90, secoes: { vocabulario: 18, gramatica: 12, leitura: 8, escuta: 6 } },
  N1: { minutos: 110, corte: 100, secoes: { vocabulario: 18, gramatica: 14, leitura: 8, escuta: 6 } },
};
// Ordem dos níveis, para liberar os kanji ensinados até o nível do simulado.
export const ORDEM_NIVEIS = ['N5', 'N4', 'N3', 'N2', 'N1'];
export const NOMES_SECAO = {
  vocabulario: '文字・語彙 · Vocabulário', gramatica: '文法 · Gramática', leitura: '読解 · Leitura', escuta: '聴解 · Escuta',
};
const MINIMO = { conhecimento: 38, escuta: 19 };

function embaralhar(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Resposta + 3 erradas distintas (null se não houver erradas suficientes).
function quatro(resposta, candidatos, rng) {
  const erradas = [...new Set(candidatos.filter((c) => c && c !== resposta))];
  if (erradas.length < 3) return null;
  return embaralhar([resposta, ...embaralhar(erradas, rng).slice(0, 3)], rng);
}
const frasePronta = (template, resposta) => template.replace('{0}', resposta);
const comLacuna = (template) => template.replace('{0}', '＿＿');

// Leitura (hiragana) a revelar no hover das opções em kanji de uma questão.
// `leituras` mapeia a escrita (kanji) → kana. Na questão de ESCRITA a pergunta já
// é a leitura e as opções são kanji, então revelar entregaria a resposta → {}.
// Opções em kana ganham o romaji sozinhas na UI (não entram aqui).
export function opcoesLeitura(tipo, opcoes, leituras) {
  if (tipo === 'escrita') return {};
  const out = {};
  for (const o of opcoes || []) if (leituras[o] && leituras[o] !== o) out[o] = leituras[o];
  return out;
}

export function montarSimulado(content, nivel, rng = Math.random) {
  const fmt = FORMATO[nivel];
  const niveis = [nivel];
  const ateNivel = ORDEM_NIVEIS.slice(0, ORDEM_NIVEIS.indexOf(nivel) + 1);
  const todos = content.curriculo.modulos.map((m) => content.modulos[m.id]).filter(Boolean);
  const mods = todos.filter((m) => niveis.includes(m.nivel));
  const permitidos = new Set(todos.filter((m) => ateNivel.includes(m.nivel)).flatMap((m) => (m.licoes || []).flatMap((l) => l.kanji || [])));

  // Vocabulário (sem as linhas de kanji isolado), sem repetir a forma escrita.
  const vistos = new Set();
  const vocab = mods.flatMap((m) => m.vocab || [])
    .filter((v) => !v.onyomi && v.pt && v.kana)
    .map((v) => ({ ...v, escrita: escritaPalavra(v, permitidos) }))
    .filter((v) => !vistos.has(v.escrita) && vistos.add(v.escrita));
  const comKanji = vocab.filter((v) => v.escrita !== v.kana);
  const frases = aplicarEscrita({ frases: mods.flatMap((m) => m.frases || []) }, permitidos).frases
    .filter((f) => f.template && f.resposta && f.pt);
  const original = Object.fromEntries(mods.flatMap((m) => m.frases || []).map((f) => [f.id, f]));

  const usados = new Set();
  function pegar(pool, n, montar) {
    const out = [];
    for (const x of embaralhar(pool, rng)) {
      if (out.length >= n) break;
      if (usados.has(x.id)) continue;
      const q = montar(x);
      if (!q) continue;
      usados.add(x.id);
      out.push(q);
    }
    return out;
  }
  const q = (secao, tipo, enunciado, extra) => ({ secao, tipo, enunciado, prompt: '', ...extra });

  const leituraKanji = (v) => { const op = quatro(v.kana, comKanji.map((o) => o.kana), rng); return op && q('vocabulario', 'leitura', 'Como se lê a palavra?', { prompt: v.escrita, opcoes: op, resposta: v.kana, itemId: v.id }); };
  const escrita = (v) => { const op = quatro(v.escrita, comKanji.map((o) => o.escrita), rng); return op && q('vocabulario', 'escrita', 'Como se escreve a palavra?', { prompt: v.kana, opcoes: op, resposta: v.escrita, itemId: v.id }); };
  const significado = (v) => { const op = quatro(v.pt, vocab.map((o) => o.pt), rng); return op && q('vocabulario', 'significado', 'O que significa?', { prompt: v.escrita, opcoes: op, resposta: v.pt, itemId: v.id }); };
  const lacuna = (secao, enunciado) => (f) => {
    const op = [...new Set(f.opcoes || [])];
    if (op.length !== 4 || !op.includes(f.resposta)) return null;
    return q(secao, 'lacuna', enunciado, { prompt: comLacuna(f.template), opcoes: embaralhar(op, rng), resposta: f.resposta, pt: f.pt, itemId: (f.usa || [])[0] });
  };
  const sentido = (f) => { const op = quatro(f.pt, frases.map((o) => o.pt), rng); return op && q('leitura', 'sentido', 'O que a frase quer dizer?', { prompt: frasePronta(f.template, f.resposta), opcoes: op, resposta: f.pt }); };
  const ouvirPalavra = (v) => { const op = quatro(v.pt, vocab.map((o) => o.pt), rng); return op && q('escuta', 'palavra', 'Ouça e escolha o significado.', { audio: v.kana, opcoes: op, resposta: v.pt, itemId: v.id }); };
  const ouvirFrase = (f) => {
    const o = original[f.id];
    const op = quatro(f.pt, frases.map((x) => x.pt), rng);
    return op && o && q('escuta', 'frase', 'Ouça a frase e escolha o que ela quer dizer.', { audio: frasePronta(o.template, o.resposta), opcoes: op, resposta: f.pt });
  };

  // Vocabulário: leitura de kanji, escrita, palavra na frase e significado.
  const nv = fmt.secoes.vocabulario;
  const vocQ = [
    ...pegar(comKanji, Math.ceil(nv / 4), leituraKanji),
    ...pegar(comKanji, Math.floor(nv / 4), escrita),
    ...pegar(frases.filter((f) => (f.usa || []).length), Math.ceil(nv / 4), lacuna('vocabulario', 'Qual palavra completa a frase?')),
  ];
  vocQ.push(...pegar(vocab, nv - vocQ.length, significado));

  // Gramática: frases cuja resposta é gramática (partícula, forma do verbo…).
  const ng = fmt.secoes.gramatica;
  const gramQ = pegar(frases.filter((f) => !(f.usa || []).length), ng, lacuna('gramatica', 'Qual opção completa a frase?'));
  gramQ.push(...pegar(frases, ng - gramQ.length, lacuna('gramatica', 'Qual opção completa a frase?')));

  const leitQ = pegar(frases, fmt.secoes.leitura, sentido);
  const ne = fmt.secoes.escuta;
  const escQ = [...pegar(vocab, Math.ceil(ne / 2), ouvirPalavra)];
  escQ.push(...pegar(frases, ne - escQ.length, ouvirFrase));

  // Mapa escrita(kanji) → leitura(kana), para revelar o hiragana no hover das
  // opções em kanji (ajuda a ler sem entregar a resposta — ver opcoesLeitura).
  const leituras = {};
  for (const v of vocab) if (v.escrita && v.kana && v.escrita !== v.kana) leituras[v.escrita] = v.kana;
  const questoes = [...vocQ, ...gramQ, ...leitQ, ...escQ]
    .map((q) => ({ ...q, opcoesLeitura: opcoesLeitura(q.tipo, q.opcoes, leituras) }));

  return { nivel, minutos: fmt.minutos, questoes };
}

// Corrige: acertos por seção e nota no estilo JLPT (Conhecimento+Leitura 0–120,
// Escuta 0–60). Aprovado com total ≥ corte e os mínimos de cada bloco.
export function corrigirSimulado(sim, respostas) {
  const secoes = Object.fromEntries(Object.keys(FORMATO[sim.nivel].secoes).map((s) => [s, [0, 0]]));
  sim.questoes.forEach((q, i) => {
    const s = secoes[q.secao];
    if (respostas[i] === q.resposta) s[0] += 1;
    s[1] += 1;
  });
  const soma = (ks) => ks.reduce((t, k) => [t[0] + secoes[k][0], t[1] + secoes[k][1]], [0, 0]);
  const [ac, nc] = soma(['vocabulario', 'gramatica', 'leitura']);
  const [ae, ne] = soma(['escuta']);
  const conhecimento = nc ? Math.round((120 * ac) / nc) : 0;
  const escuta = ne ? Math.round((60 * ae) / ne) : 0;
  const total = conhecimento + escuta;
  const aprovado = total >= FORMATO[sim.nivel].corte && conhecimento >= MINIMO.conhecimento && escuta >= MINIMO.escuta;
  return { secoes, conhecimento, escuta, total, aprovado };
}
