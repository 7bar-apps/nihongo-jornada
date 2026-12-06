// Monta a sessão de prática MISTURADA de uma parada da jornada (pergunta a
// pergunta), re-sorteada a cada chamada. Lógica pura, sem DOM.

function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const ehKana = (it) => typeof it.char === 'string';
const palavra = (it) => it.kanji || it.kana;

// Numa opção de resposta, esconder a dica de leitura (hover) só quando ela seria
// a própria resposta: em 'romaji-kana' a pergunta é o romaji e as opções são
// kana, então revelar o romaji das opções entregaria a resposta. Nos demais
// lados a leitura só ajuda a ler (kanji→hiragana, kana→romaji) sem entregar nada.
export function escondeLeituraOpcao(lado) {
  return lado === 'romaji-kana';
}

// Monta um desafio de múltipla escolha a partir de um item e de um "lado".
// Vocabulário: jp-pt, pt-jp, reading (só com kanji). Kana: kana-romaji, romaji-kana.
const LADOS = {
  'jp-pt': { prompt: palavra, resposta: (o) => o.pt, rotulo: 'Qual a tradução?' },
  'pt-jp': { prompt: (o) => o.pt, resposta: palavra, rotulo: 'Como se diz em japonês?' },
  reading: { prompt: (o) => o.kanji, resposta: (o) => o.kana, rotulo: 'Qual a leitura (hiragana)?' },
  'kana-romaji': { prompt: (o) => o.char, resposta: (o) => o.romaji, rotulo: 'Que som é este?' },
  'romaji-kana': { prompt: (o) => o.romaji, resposta: (o) => o.char, rotulo: 'Qual é o caractere?' },
};

function mcqChallenge(item, pool, lado, rng, nOpcoes = 4) {
  const def = LADOS[lado];
  const prompt = def.prompt(item);
  const resposta = def.resposta(item);
  if (!prompt || !resposta) return null;
  // Distratores vêm de itens do mesmo tipo (kana com kana, palavra com palavra).
  const distratores = shuffle(
    pool
      .filter((o) => o.id !== item.id && ehKana(o) === ehKana(item))
      .map(def.resposta)
      .filter((v) => v && v !== resposta),
    rng
  );
  const opcoes = shuffle([resposta, ...[...new Set(distratores)].slice(0, nOpcoes - 1)], rng);
  if (opcoes.length < 2) return null;
  return { kind: 'mcq', itemId: item.id, lado, enunciado: def.rotulo, prompt, resposta, opcoes };
}

// Digitar em japonês: mostra a tradução em português e o aluno TECLA a palavra
// (romaji → hiragana ao vivo). A leitura em kana é a resposta; se a palavra tem
// kanji próprio, ele é revelado ao acertar. Só para palavras (não kana solto).
export function digitarChallenge(item) {
  if (ehKana(item) || !item || !item.kana || !item.pt) return null;
  return {
    kind: 'digitar', itemId: item.id, lado: 'pt-digitar',
    enunciado: 'Escreva em japonês', prompt: item.pt, resposta: item.kana,
    kanji: item.kanji && item.kanji !== item.kana && /[一-鿿々]/.test(item.kanji) ? item.kanji : '',
    aceita: [],
  };
}

function flashChallenge(item) {
  const frente = palavra(item);
  const verso = [item.kana !== frente ? item.kana : null, item.pt].filter(Boolean).join(' · ');
  return { kind: 'flash', itemId: item.id, frente, verso };
}

// Caractere a desenhar: o kana (char) ou o kanji da palavra.
const glifoDe = (item) => (ehKana(item) ? item.char : item.kanji);

// Desafio de escrita: traçar o caractere (sombra ou traços faltantes). Só para
// caracteres (kana ou kanji) com dados de traço em `strokes`.
function escreverChallenge(item, strokes, rng) {
  const glifo = glifoDe(item);
  const s = glifo && strokes && strokes[glifo];
  if (!s || !Array.isArray(s.tracos) || !s.tracos.length) return null;
  const modo = rng() < 0.5 ? 'sombra' : 'faltantes';
  return { kind: 'escrever', itemId: item.id, kanji: glifo, vb: s.vb, tracos: s.tracos, modo };
}

// Escrever uma PALAVRA letra por letra (kana, ou o kanji se já ensinado). Letra
// sem dados de traço (ex.: っ, ー) vem pronta; sem nenhuma letra com traço → null.
export function escreverPalavraChallenge(item, strokes, rng) {
  const palavra = item.kanji || item.kana;
  if (!palavra) return null;
  const modo = rng() < 0.5 ? 'sombra' : 'faltantes';
  const glifos = [...palavra].map((g) => {
    const s = strokes && strokes[g];
    return s && Array.isArray(s.tracos) && s.tracos.length ? { glifo: g, vb: s.vb, tracos: s.tracos } : { glifo: g, livre: true };
  });
  if (!glifos.some((g) => !g.livre)) return null;
  return { kind: 'escrever-palavra', itemId: item.id, palavra, kana: item.kana, pt: item.pt, glifos, modo };
}

// Ligar pares: kana ↔ romaji ou palavra ↔ tradução (3 a 5 pares). As duas
// colunas vêm embaralhadas de forma independente.
export function paresChallenge(items, rng = Math.random) {
  const lado = (it) => (ehKana(it) ? [it.char, it.romaji] : [palavra(it), it.pt]);
  const vistosEsq = new Set(), vistosDir = new Set();
  const pares = [];
  for (const it of shuffle(items, rng)) {
    const [esq, dir] = lado(it);
    if (!esq || !dir || vistosEsq.has(esq) || vistosDir.has(dir)) continue;
    vistosEsq.add(esq); vistosDir.add(dir);
    pares.push({ id: it.id, esq, dir });
    if (pares.length === 5) break;
  }
  if (pares.length < 3) return null;
  return {
    kind: 'pares', itemId: pares[0].id, pares,
    esquerda: shuffle(pares.map((p) => p.id), rng),
    direita: shuffle(pares.map((p) => p.id), rng),
  };
}

// Ligar KANJI ↔ leitura (hiragana): esquerda = forma com kanji, direita = a
// leitura em kana. Sem dica no hover (a leitura É a resposta). 3 a 5 pares.
export function paresKanjiChallenge(items, rng = Math.random) {
  const vistos = new Set();
  const pares = [];
  for (const it of shuffle(items, rng)) {
    const kanji = it.kanji, kana = it.kana;
    if (!kanji || !kana || kanji === kana || vistos.has(kanji) || vistos.has(kana)) continue;
    vistos.add(kanji); vistos.add(kana);
    pares.push({ id: it.id, esq: kanji, dir: kana });
    if (pares.length === 5) break;
  }
  if (pares.length < 3) return null;
  return {
    kind: 'pares', itemId: pares[0].id, pares, enunciado: 'Ligue o kanji à leitura', dica: false,
    esquerda: shuffle(pares.map((p) => p.id), rng),
    direita: shuffle(pares.map((p) => p.id), rng),
  };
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

// Tipos de desafio possíveis para um item (um é sorteado).
function tiposPara(item, strokes, perm) {
  return tiposTodos(item, strokes).filter((t) => !perm || perm.has(t));
}
function tiposTodos(item, strokes) {
  const glifo = glifoDe(item);
  const temTracos = !!(glifo && strokes && strokes[glifo] && (strokes[glifo].tracos || []).length);
  if (ehKana(item)) return temTracos ? ['kana-romaji', 'romaji-kana', 'escrever'] : ['kana-romaji', 'romaji-kana'];
  const t = ['jp-pt', 'pt-jp', 'flash', 'digitar']; // 'digitar' = produção (teclar em japonês)
  if (item.kanji && item.kanji !== item.kana && /[一-鿿]/.test(item.kanji)) t.push('reading'); // só se houver kanji para ler
  if (temTracos) t.push('escrever');
  return t;
}

// Um desafio para o item, tentando os tipos em ordem sorteada.
function desafioPara(item, pool, rng, strokes, perm, nOp = 4) {
  for (const t of shuffle(tiposPara(item, strokes, perm), rng)) {
    const d = t === 'flash' ? flashChallenge(item)
      : t === 'escrever' ? escreverChallenge(item, strokes, rng)
      : t === 'digitar' ? digitarChallenge(item)
      : mcqChallenge(item, pool, t, rng, nOp);
    if (d) return d;
  }
  return null;
}

// Opções do card de ensino: a correta + até 3 distratores.
// Vocabulário → traduções; kana → romaji.
export function teachOptions(item, pool, rng = Math.random, fallback = []) {
  const valor = ehKana(item) ? (o) => o.romaji : (o) => o.pt;
  const correct = valor(item);
  // Distratores do mesmo tipo (kana↔romaji ou palavra↔tradução), sem repetir.
  const tira = (lista) => lista
    .filter((o) => o.id !== item.id && ehKana(o) === ehKana(item))
    .map(valor)
    .filter((x) => x && x !== correct);
  let distratores = [...new Set(shuffle(tira(pool), rng))];
  // Se a parada tem poucos itens, completa com o resto do módulo para sempre
  // oferecer 4 alternativas.
  if (distratores.length < 3) {
    distratores = [...new Set([...distratores, ...shuffle(tira(fallback), rng)])];
  }
  return shuffle([correct, ...distratores.slice(0, 3)], rng);
}

// Itens nunca estudados (sem card no progresso), para a fase de ensino.
export function selectNewItems(items, state, cap) {
  return items.filter((it) => (it.pt || ehKana(it)) && !state.cards[it.id]).slice(0, cap);
}

// Percentual inteiro de acerto (0–100). Sem perguntas → 0.
export function sessionPct(acertos, total) {
  return total > 0 ? Math.round((acertos / total) * 100) : 0;
}

// ---- Treinos paralelos (só vocabulário / só escrita) ----
// Treinos avulsos e repetíveis de uma lição. Reaproveitam os MESMOS construtores
// da sessão, restritos a um tipo. Não gravam progressão (quem chama cuida disso).

// SÓ vocabulário: múltipla escolha / flash / digitar / pares de palavras (nunca
// escrita). Junta novos + palavras (módulos de kana guardam as palavras aqui) +
// revisão; só palavras (tem pt, não é kana); dedup por id; ordena por SRS.
const TIPOS_VOCAB = new Set(['jp-pt', 'pt-jp', 'reading', 'flash', 'digitar']);
export function buildVocabDrill(itens, state, { length = 12, rng = Math.random } = {}) {
  const { novos = [], revisao = [], palavras = [] } = itens || {};
  const vistos = new Set();
  const pool = [...novos, ...palavras, ...revisao]
    .filter((it) => it && it.pt && !ehKana(it))
    .filter((it) => (vistos.has(it.id) ? false : (vistos.add(it.id), true)));
  if (!pool.length) return [];
  // strokes null em desafioPara já impede o tipo 'escrever'.
  const desafios = ordenarPorSrs(pool, state)
    .map((it) => desafioPara(it, pool, rng, null, TIPOS_VOCAB))
    .filter(Boolean);
  if (length >= 6) {
    const par = paresChallenge(pool.slice(0, 5), rng);
    if (par) desafios.push(par);
  }
  return desafios.slice(0, length);
}

// SÓ escrita: traçar cada caractere/palavra da lição que tenha dados de traço.
// Kana → escreverChallenge; palavra → escreverPalavraChallenge. Sem traços → [].
export function buildEscritaDrill(itens, strokes, { rng = Math.random } = {}) {
  const { novos = [], palavras = [] } = itens || {};
  return [...novos, ...palavras]
    .map((it) => (ehKana(it) ? escreverChallenge(it, strokes, rng) : escreverPalavraChallenge(it, strokes, rng)))
    .filter(Boolean);
}

// Dificuldade por nível de domínio da parada (0 = 1ª vez). Sem nível informado,
// vale o comportamento completo (todos os tipos, 4 alternativas).
const TIPOS_NIVEL = [
  ['jp-pt', 'kana-romaji', 'flash'],
  ['pt-jp', 'romaji-kana'],
  ['escrever', 'digitar'], // produção: escrever à mão e TECLAR a palavra em japonês
  ['reading'],
];
export function configNivel(nivel) {
  if (nivel === undefined || nivel === null) return null;
  const n = Math.max(0, Math.min(3, nivel));
  return {
    tipos: new Set(TIPOS_NIVEL.slice(0, n + 1).flat()),
    nOpcoes: 4, // sempre 4 alternativas
    length: [8, 10, 12, 14][n],
    frases: n >= 1,
  };
}

// Montar a frase: linha de resposta (blocos na ordem) + banco embaralhado
// (blocos corretos + distratores). item = { id, direcao, prompt, blocos, extras }.
// Sem blocos → null. Não grava SRS (é composto; conta só na nota da sessão).
export function montarChallenge(item, rng = Math.random) {
  if (!item || !Array.isArray(item.blocos) || !item.blocos.length) return null;
  const banco = shuffle([...item.blocos, ...(item.extras || [])], rng);
  return { kind: 'montar', itemId: item.id, direcao: item.direcao, prompt: item.prompt, blocos: item.blocos, banco };
}

// Leitura: uma múltipla escolha por pergunta, reexibindo o texto. Descarta
// pergunta cuja resposta não esteja nas opções. Opções embaralhadas.
export function leituraChallenge(item, rng = Math.random) {
  if (!item || !Array.isArray(item.perguntas)) return [];
  return item.perguntas
    .filter((p) => Array.isArray(p.opcoes) && p.opcoes.includes(p.resposta))
    .map((p) => ({ kind: 'leitura', itemId: item.id, texto: item.texto, furigana: item.furigana, pergunta: p.pergunta, resposta: p.resposta, opcoes: shuffle(p.opcoes, rng) }));
}

// Sessão de uma parada. Recebe { novos, revisao, frases } (de content.stopItems):
// entram primeiro os itens novos da parada, depois a revisão por SRS, e algumas
// frases (até 1/4). opts.apenas restringe os novos a certos ids — usado quando a
// lição é grande e só parte dela foi ensinada nesta sessão.
// Inclui, quando houver, 1 desafio de montar (substituindo 1 item, para respeitar
// o tamanho) e as perguntas de 1 leitura, CONTÍGUAS no fim (não entram no shuffle).
function integrarMontarLeitura(principal, montarItens, leituraItens, rng) {
  const base = principal.slice();
  if (montarItens.length) {
    const mc = montarChallenge(montarItens[Math.floor(rng() * montarItens.length)], rng);
    if (mc) { if (base.length) base[Math.floor(rng() * base.length)] = mc; else base.push(mc); }
  }
  const leit = leituraItens.length ? leituraChallenge(leituraItens[0], rng) : [];
  return [...base, ...leit];
}

export function buildStopSession({ novos, revisao, frases, palavras = [], montar: montarItens = [], leitura: leituraItens = [] }, state, now, { length: lengthOpt = 12, rng = Math.random, apenas, strokes = {}, kanaLicao = false, nivel, desafio = false } = {}) {
  const cfg = configNivel(nivel);
  const length = cfg ? cfg.length : lengthOpt;
  const perm = cfg ? cfg.tipos : null;
  const nOp = cfg ? cfg.nOpcoes : 4;
  const pode = (t) => !perm || perm.has(t);
  const valido = (it) => ehKana(it) || (it.pt && palavra(it));

  const foco = novos.filter(valido).filter((it) => !apenas || apenas.includes(it.id));
  const resto = revisao.filter(valido);
  const pool = [...novos, ...revisao].filter(valido);

  // Lição de kana na trilha: teste mais longo — cada kana novo nos DOIS sentidos
  // (kana→romaji e romaji→kana) + revisão dos já aprendidos, para não acabar rápido.
  // Lição de kana na trilha: mista. O foco continua nas letras (cada kana novo
  // nos dois sentidos), mas entram também: ligar pares, escrita de 2 kana novos e
  // palavras formadas só com sílabas já estudadas (desta lição e das anteriores).
  if (kanaLicao) {
    const novosK = ordenarPorSrs(foco.filter(ehKana), state);
    const extras = [];
    const parK = paresChallenge(novosK.length >= 3 ? novosK : [...novosK, ...resto.filter(ehKana)], rng);
    if (parK) extras.push(parK);
    if (pode('escrever')) extras.push(...shuffle(novosK, rng).slice(0, 2).map((it) => escreverChallenge(it, strokes, rng)).filter(Boolean));
    // Só palavras já ensinadas (com card): nunca pedir o significado do que não foi visto.
    const ws = palavras.filter(valido).filter((it) => state.cards[it.id]);
    if (ws.length) {
      const poolW = [...ws, ...pool.filter((o) => !ehKana(o))];
      extras.push(...shuffle(ws, rng).slice(0, 3).map((it) => mcqChallenge(it, poolW, pode('pt-jp') && rng() < 0.5 ? 'pt-jp' : 'jp-pt', rng, nOp)).filter(Boolean));
      const parW = paresChallenge(ws, rng);
      if (parW) extras.push(parW);
    }
    const ambos = novosK.flatMap((it) => [
      mcqChallenge(it, pool, 'kana-romaji', rng, nOp),
      pode('romaji-kana') ? mcqChallenge(it, pool, 'romaji-kana', rng, nOp) : null,
    ]).filter(Boolean);
    const rev = ordenarPorSrs(resto.filter(ehKana), state)
      .map((it) => mcqChallenge(it, pool, pode('romaji-kana') && rng() < 0.5 ? 'romaji-kana' : 'kana-romaji', rng, nOp)).filter(Boolean);
    const letras = [...ambos, ...rev].slice(0, Math.max(0, length - extras.length));
    return shuffle([...letras, ...extras], rng);
  }

  // No Desafio a gramática (frases) entra sempre, mesmo na 1ª vez.
  // Frases (gramática): 1 já na 1ª vez; depois ~1/4 da sessão + 1. No Desafio, sempre o normal.
  const fills = shuffle(frases, rng).map((f) => fillChallenge(f, rng)).filter(Boolean);
  const capFill = cfg && !cfg.frases && !desafio ? 1 : Math.max(1, Math.round(length / 4)) + 1;
  const nFill = Math.min(fills.length, capFill);
  const base = [...ordenarPorSrs(foco, state), ...ordenarPorSrs(resto, state)].slice(0, length - nFill);
  // Em sessões de bom tamanho, um exercício de ligar pares com as palavras já
  // escolhidas (as mais prioritárias), no lugar de uma pergunta.
  const par = length >= 6 ? paresChallenge(base.filter((it) => !ehKana(it)).slice(0, 5), rng) : null;
  // Ligar kanji ↔ leitura, quando há palavras com kanji na sessão.
  const parKanji = length >= 8 ? paresKanjiChallenge(base.filter((it) => it.kanji && it.kana && it.kanji !== it.kana), rng) : null;
  const corta = (par ? 1 : 0) + (parKanji ? 1 : 0);
  const escolhidos = corta ? base.slice(0, Math.max(0, base.length - corta)) : base;

  const desafios = escolhidos.map((it) => desafioPara(it, pool, rng, strokes, perm, nOp)).filter(Boolean);
  // Reforço: garante ESCRITA dentro da lição quando o nível permite (2+) e há
  // traços — a prática de escrita foi incorporada aqui (não há mais bolinha lateral).
  if (pode('escrever') && !desafios.some((d) => d.kind === 'escrever' || d.kind === 'escrever-palavra')) {
    for (const it of escolhidos) {
      const esc = escreverPalavraChallenge(it, strokes, rng);
      if (esc) { if (desafios.length) desafios[0] = esc; else desafios.push(esc); break; }
    }
  }
  const principal = shuffle([...desafios, ...fills.slice(0, nFill), ...(par ? [par] : []), ...(parKanji ? [parKanji] : [])], rng);
  return integrarMontarLeitura(principal, montarItens, leituraItens, rng);
}
