// Monta uma sessão de prática MISTURADA (pergunta a pergunta), re-sorteada a
// cada chamada. Lógica pura, sem DOM. Reusa a ideia de SRS para priorizar.

function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const palavra = (it) => it.kanji || it.kana;

// Monta um desafio de múltipla escolha a partir de um item e de um "lado".
// lados possíveis para o item: jp-pt, pt-jp, reading (só com kanji).
function mcqChallenge(item, pool, lado, rng) {
  let prompt, resposta, extrair;
  if (lado === 'jp-pt') {
    prompt = palavra(item); resposta = item.pt; extrair = (o) => o.pt;
  } else if (lado === 'pt-jp') {
    prompt = item.pt; resposta = palavra(item); extrair = (o) => palavra(o);
  } else {
    prompt = item.kanji; resposta = item.kana; extrair = (o) => o.kana;
  }
  const distratores = shuffle(
    pool.filter((o) => o.id !== item.id).map(extrair).filter((v) => v && v !== resposta),
    rng
  ).slice(0, 3);
  const opcoes = shuffle([resposta, ...new Set(distratores)], rng);
  if (opcoes.length < 2) return null;
  const rotulo = lado === 'jp-pt' ? 'Qual a tradução?'
    : lado === 'pt-jp' ? 'Como se diz em japonês?'
    : 'Qual a leitura (hiragana)?';
  return { kind: 'mcq', itemId: item.id, lado, enunciado: rotulo, prompt, resposta, opcoes };
}

function flashChallenge(item) {
  const frente = palavra(item);
  const verso = [item.kana !== frente ? item.kana : null, item.pt].filter(Boolean).join(' · ');
  return { kind: 'flash', itemId: item.id, frente, verso };
}

function fillChallenge(f, rng) {
  if (!Array.isArray(f.opcoes) || !f.opcoes.includes(f.resposta)) return null;
  return {
    kind: 'fill', itemId: f.id,
    template: f.template, furigana: f.furigana, resposta: f.resposta,
    opcoes: shuffle(f.opcoes, rng), pt: f.pt,
  };
}

// Prioriza por SRS: caixa menor (menos sabido) e vencido primeiro.
function ordenarPorSrs(items, state) {
  return items
    .map((it) => ({ it, card: state.cards[it.id] || { box: 0, dueAt: 0 } }))
    .sort((a, b) => a.card.box - b.card.box || a.card.dueAt - b.card.dueAt)
    .map((s) => s.it);
}

// Tipos de desafio possíveis para um item (sorteia um).
function tiposPara(item) {
  const t = ['jp-pt', 'pt-jp', 'flash'];
  if (item.kanji) t.push('reading');
  return t;
}

// 4 opções de tradução (PT) para o card de ensino: a correta + até 3 distratores.
export function teachOptions(item, pool, rng = Math.random) {
  const correct = item.pt;
  const distratores = shuffle(
    pool.filter((o) => o.id !== item.id && o.pt && o.pt !== correct).map((o) => o.pt),
    rng
  );
  const uniq = [...new Set(distratores)].slice(0, 3);
  return shuffle([correct, ...uniq], rng);
}

// Itens nunca estudados (sem card no progresso), para a fase de ensino. Puro.
export function selectNewItems(items, state, cap) {
  return items.filter((it) => it.pt && !state.cards[it.id]).slice(0, cap);
}

export function buildSession(items, frases, state, now, { length = 12, rng = Math.random } = {}) {
  const validos = items.filter((it) => it.pt && palavra(it));
  const priorizados = ordenarPorSrs(validos, state).slice(0, length);

  const desafios = [];
  for (const item of priorizados) {
    const tipos = shuffle(tiposPara(item), rng);
    let d = null;
    for (const t of tipos) {
      d = t === 'flash' ? flashChallenge(item) : mcqChallenge(item, validos, t, rng);
      if (d) break;
    }
    if (d) desafios.push(d);
  }

  // Intercala alguns desafios de frase (até ~1/4 da sessão).
  const maxFill = Math.max(1, Math.round(length / 4));
  for (const f of shuffle(frases, rng).slice(0, maxFill)) {
    const d = fillChallenge(f, rng);
    if (d) desafios.push(d);
  }

  return shuffle(desafios, rng).slice(0, length);
}
