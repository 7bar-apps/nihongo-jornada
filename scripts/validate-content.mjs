// Validador de conteúdo do currículo — lógica pura, sem dependências.
//
//   bundle = {
//     curriculo: { modulos: [{ id, titulo, tipo, requer?, lado?, cenario, arquivo }] },
//     modulos:   { "<id>": modulo },   // temático ou de kana
//     kana:      [{ id, char, romaji, tipo, grupo }],
//   }
//
// Módulo temático: { id, gramatica?, licoes: [{ id, titulo, vocab: [ids], frases: [ids] }], vocab: [], frases: [] }
// Módulo de kana:  { id, fonte: "kana", tipoKana, licoes: [{ id, titulo, grupos: [] }] }

// Hiragana (U+3040–309F) + Katakana (U+30A0–30FF, inclui ー e ・) + espaço.
const KANA_RE = /^[぀-ヿ\s]+$/;
const texto = (v) => typeof v === 'string' && v.trim().length > 0;

// Cadeia de pré-requisitos de um módulo (ele mesmo incluído). Devolve null se houver ciclo.
function cadeia(id, porId) {
  const vistos = [];
  let atual = id;
  while (atual) {
    if (vistos.includes(atual)) return null;
    vistos.push(atual);
    atual = porId[atual] && porId[atual].requer;
  }
  return vistos;
}

export function validateContent(bundle, { parcial = false } = {}) {
  const errors = [];
  const alvo = bundle.kanjiAlvo || null;
  const ensinados = new Set();
  const LIMITE = { N5: 2, N4: 3 };
  const TOFUGU = 'https://www.tofugu.com/japanese-grammar/';
  const lista = (bundle.curriculo && bundle.curriculo.modulos) || [];
  const modulos = bundle.modulos || {};
  const kana = bundle.kana || [];
  const strokes = bundle.strokes || {};
  const porId = Object.fromEntries(lista.map((m) => [m.id, m]));

  // ---- kana ----
  for (const k of kana) {
    const ctx = `kana "${k.id}"`;
    if (!texto(k.char) || !KANA_RE.test(k.char)) errors.push(`${ctx}: "char" não é kana válido`);
    if (!texto(k.romaji)) errors.push(`${ctx}: "romaji" obrigatório`);
    if (k.tipo !== 'hiragana' && k.tipo !== 'katakana') errors.push(`${ctx}: "tipo" inválido`);
  }

  // ---- currículo ----
  for (const m of lista) {
    const ctx = `módulo "${m.id}"`;
    if (!texto(m.id) || !texto(m.titulo)) errors.push(`${ctx}: "id" e "titulo" obrigatórios`);
    if (m.tipo !== 'tronco' && m.tipo !== 'ramo') errors.push(`${ctx}: "tipo" deve ser tronco ou ramo`);
    if (m.requer && !porId[m.requer]) errors.push(`${ctx}: "requer" aponta para módulo inexistente "${m.requer}"`);
    if (m.tipo === 'ramo') {
      if (!m.requer) errors.push(`${ctx}: ramo precisa de "requer"`);
      if (m.lado !== 'esquerda' && m.lado !== 'direita') errors.push(`${ctx}: ramo precisa de "lado" (esquerda|direita)`);
    }
    if (cadeia(m.id, porId) === null) errors.push(`${ctx}: ciclo em "requer"`);
    if (!modulos[m.id]) errors.push(`${ctx}: arquivo do módulo não foi carregado`);
  }

  // ---- ids únicos no conteúdo inteiro ----
  const donoDoId = {}; // id -> módulo
  const registrar = (id, moduloId, origem) => {
    if (!texto(id)) return errors.push(`${origem}: item sem "id"`);
    if (donoDoId[id]) errors.push(`id duplicado: "${id}" (em ${origem})`);
    donoDoId[id] = moduloId;
  };
  for (const [mid, mod] of Object.entries(modulos)) {
    for (const v of mod.vocab || []) registrar(v.id, mid, `${mid}.vocab`);
    for (const f of mod.frases || []) registrar(f.id, mid, `${mid}.frases`);
  }
  for (const k of kana) registrar(k.id, '__kana__', 'kana');

  // ---- cada módulo ----
  for (const [mid, mod] of Object.entries(modulos)) {
    const ctx = `módulo "${mid}"`;
    const licoes = mod.licoes || [];

    if (mod.fonte === 'kana') {
      if (mod.tipoKana !== 'hiragana' && mod.tipoKana !== 'katakana') errors.push(`${ctx}: "tipoKana" inválido`);
      if (licoes.length < 3) errors.push(`${ctx}: precisa de ao menos 3 lições`);
      const grupos = new Set(kana.filter((k) => k.tipo === mod.tipoKana).map((k) => k.grupo));
      licoes.forEach((l, i) => {
        if (l.id !== `${mid}-${i + 1}`) errors.push(`${ctx}: lição ${i + 1} deve ter id "${mid}-${i + 1}"`);
        for (const g of l.grupos || []) {
          if (!grupos.has(g)) errors.push(`${ctx}: lição "${l.id}" cita grupo de kana inexistente "${g}"`);
        }
        if (!(l.grupos || []).length) errors.push(`${ctx}: lição "${l.id}" sem grupos`);
      });

      // Palavras das lições: só podem usar kana já ensinados até a lição (progressão).
      const permitidos = new Set(['っ', 'ッ', 'ー', '・']);
      licoes.forEach((l) => {
        for (const g of l.grupos || []) {
          for (const kk of kana.filter((x) => x.tipo === mod.tipoKana && x.grupo === g)) {
            for (const cp of kk.char) permitidos.add(cp);
          }
        }
        for (const id of l.palavras || []) {
          const w = (mod.vocab || []).find((v) => v.id === id);
          if (!w) { errors.push(`${ctx}: lição "${l.id}" cita palavra fora do módulo: "${id}"`); continue; }
          if (!texto(w.kana)) { errors.push(`palavra "${id}": "kana" obrigatório`); continue; }
          if (!texto(w.pt)) errors.push(`palavra "${id}": "pt" obrigatório`);
          for (const cp of w.kana) {
            if (!permitidos.has(cp)) {
              errors.push(`${ctx}: palavra "${id}" (${w.kana}) usa "${cp}" ainda não ensinado até "${l.id}"`);
            }
          }
        }
      });
      continue;
    }

    if (licoes.length < 3 || licoes.length > 12) errors.push(`${ctx}: precisa de 3 a 12 lições (tem ${licoes.length})`);

    // Todo item de kanji (com on'yomi) precisa de traços em strokes.json.
    for (const v of mod.vocab || []) {
      if (!(v.onyomi && v.kanji)) continue;
      const t = strokes[v.kanji] && strokes[v.kanji].tracos;
      if (!(Array.isArray(t) && t.length)) errors.push(`${ctx}: kanji "${v.kanji}" (${v.id}) sem traços em strokes.json`);
    }

    // montar/leitura (Etapa 3): estrutura mínima — blocos não vazios; resposta nas opções.
    for (const l of licoes) {
      for (const mo of l.montar || []) {
        if (!Array.isArray(mo.blocos) || !mo.blocos.length) errors.push(`${ctx}: montar "${mo.id || '?'}" sem blocos`);
      }
      for (const le of l.leitura || []) {
        for (const q of le.perguntas || []) {
          if (!Array.isArray(q.opcoes) || !q.opcoes.includes(q.resposta)) {
            errors.push(`${ctx}: leitura "${le.id || '?'}" tem pergunta cuja resposta não está nas opções`);
          }
        }
      }
    }

    // Trilha nova: limite de kanji por aula, meta do nível e link de gramática.
    // N5/N4 exigem o índice do Tofugu; N3+ aceitam qualquer URL (gramática de outra fonte).
    if (mod.nivel) {
      const link = mod.gramatica && mod.gramatica.link;
      const linkOk = (mod.nivel === 'N5' || mod.nivel === 'N4')
        ? (typeof link === 'string' && link.startsWith(TOFUGU))
        : (typeof link === 'string' && /^https?:\/\//.test(link));
      if (!mod.gramatica || !linkOk) {
        errors.push(`${ctx}: módulo da trilha precisa de gramática com link (${mod.nivel === 'N5' || mod.nivel === 'N4' ? `Tofugu ${TOFUGU}…` : 'URL válida'})`);
      }
      for (const l of licoes) {
        const ks = l.kanji || [];
        ks.forEach((k) => ensinados.add(k));
        const lim = LIMITE[mod.nivel];
        if (lim !== undefined && ks.length > lim) errors.push(`${ctx}: aula "${l.id}" tem mais de ${lim} kanji novos (${ks.join('')})`);
        if (mod.nivel === 'N5' && alvo) for (const k of ks) if (!alvo.N5.includes(k)) errors.push(`${ctx}: aula "${l.id}" ensina ${k}, fora da meta N5`);
      }
    }

    const vocabIds = new Set((mod.vocab || []).map((v) => v.id));
    const fraseIds = new Set((mod.frases || []).map((f) => f.id));

    for (const v of mod.vocab || []) {
      const c = `vocab "${v.id}"`;
      if (!texto(v.kana)) errors.push(`${c}: "kana" obrigatório`);
      else if (!KANA_RE.test(v.kana)) errors.push(`${c}: "kana" contém caractere fora do silabário: "${v.kana}"`);
      if (!texto(v.pt)) errors.push(`${c}: "pt" obrigatório`);
    }

    const permitidos = cadeia(mid, porId) || [mid];
    for (const f of mod.frases || []) {
      const c = `frase "${f.id}"`;
      if (!texto(f.template) || !f.template.includes('{0}')) errors.push(`${c}: "template" precisa da lacuna {0}`);
      if (!Array.isArray(f.opcoes) || !f.opcoes.includes(f.resposta)) {
        errors.push(`${c}: "resposta" (${f.resposta}) não está em "opcoes"`);
      }
      // Regra de progressão: vocabulário declarado em "usa" só do módulo ou de pré-requisitos.
      for (const id of f.usa || []) {
        if (!permitidos.includes(donoDoId[id])) {
          errors.push(`${c}: usa "${id}", que não pertence ao módulo nem a um pré-requisito`);
        }
      }
    }

    licoes.forEach((l, i) => {
      if (l.id !== `${mid}-${i + 1}`) errors.push(`${ctx}: lição ${i + 1} deve ter id "${mid}-${i + 1}"`);
      if (!(l.vocab || []).length) errors.push(`${ctx}: lição "${l.id}" sem vocabulário`);
      for (const id of l.vocab || []) {
        if (!vocabIds.has(id)) errors.push(`${ctx}: lição "${l.id}" cita vocab fora do módulo: "${id}"`);
      }
      for (const id of l.frases || []) {
        if (!fraseIds.has(id)) errors.push(`${ctx}: lição "${l.id}" cita frase fora do módulo: "${id}"`);
      }
    });

    const emLicao = new Set(licoes.flatMap((l) => l.vocab || []));
    for (const id of vocabIds) {
      if (!emLicao.has(id)) errors.push(`${ctx}: vocab "${id}" não está em nenhuma lição`);
    }

    if (mod.gramatica) {
      if (!texto(mod.gramatica.titulo) || !texto(mod.gramatica.explicacao_pt)) {
        errors.push(`${ctx}: gramática precisa de "titulo" e "explicacao_pt"`);
      }
      for (const id of mod.gramatica.exemplos || []) {
        if (!fraseIds.has(id)) errors.push(`${ctx}: gramática cita frase inexistente "${id}"`);
      }
    }
  }

  if (alvo && !parcial) {
    for (const nivel of ['N5', 'N4']) for (const k of alvo[nivel] || []) {
      if (!ensinados.has(k)) errors.push(`kanji ${k} da meta ${nivel} nunca é ensinado`);
    }
  }
  return { ok: errors.length === 0, errors };
}

// ---- CLI: `node scripts/validate-content.mjs app/content` ----
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function loadBundleFromDir(dir) {
  const ler = (nome) => JSON.parse(readFileSync(join(dir, nome), 'utf8'));
  const curriculo = ler('curriculo.json');
  const modulos = {};
  for (const m of curriculo.modulos) {
    try {
      modulos[m.id] = ler(m.arquivo);
    } catch {
      /* ausência é reportada pelo validador */
    }
  }
  let strokes = {};
  try {
    strokes = ler('strokes.json');
  } catch {
    /* sem strokes.json → {} (a regra só vale para kanji-n5) */
  }
  let kanjiAlvo = null;
  try {
    kanjiAlvo = JSON.parse(readFileSync(join(dir, '..', '..', 'conteudo', 'kanji-alvo.json'), 'utf8'));
  } catch { /* sem meta → regra de meta desligada */ }
  // A meta só vale quando a trilha nova (módulos com nivel) existe.
  if (!Object.values(modulos).some((m) => m && m.nivel)) kanjiAlvo = null;
  return { curriculo, modulos, kana: ler('kana.json'), strokes, kanjiAlvo };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const dir = process.argv[2] || 'app/content';
  const result = validateContent(loadBundleFromDir(dir), { parcial: process.argv.includes('--parcial') });
  if (result.ok) {
    console.log(`OK — conteúdo válido em ${dir}`);
  } else {
    console.error(`FALHOU — ${result.errors.length} erro(s):`);
    for (const e of result.errors) console.error('  - ' + e);
    process.exit(1);
  }
}
