// Validador de COBERTURA do N5 contra a lista-padrao do JLPT.
//
// "N5 completo" = este validador passa. Ele compara a lista-alvo
// (conteudo/metas/n5.json) com o conteudo gerado (app/content/*.json) e
// reporta tudo que falta: pontos de gramatica, kanji e vocabulario.
//
//   node scripts/validate-cobertura-n5.mjs          -> relatorio + sai 1 se faltar algo
//   node scripts/validate-cobertura-n5.mjs --quiet   -> so o resumo
//
// Secoes vazias na meta (kanji: [], vocabulario: []) sao tratadas como
// "lista ainda nao definida" e nao derrubam o validador (apenas avisam).
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(raiz, 'app', 'content');
const ler = (p) => JSON.parse(readFileSync(p, 'utf8'));

const meta = ler(join(raiz, 'conteudo', 'metas', 'n5.json'));
const curriculo = ler(join(dir, 'curriculo.json'));

// Modulos do nivel N5 (le cada mod-*.json e filtra por nivel).
const modsN5 = [];
for (const m of curriculo.modulos) {
  let j;
  try { j = ler(join(dir, m.arquivo)); } catch { continue; }
  if (j.nivel === 'N5') modsN5.push(j);
}

// ---- Cobertura disponivel no conteudo ----
const modIds = new Set(modsN5.map((m) => m.id));
const comGramatica = new Set(modsN5.filter((m) => m.gramatica).map((m) => m.id));
// Kanji ensinados = uniao de licoes[].kanji de todos os modulos N5.
const kanjiEnsinados = new Set(modsN5.flatMap((m) => (m.licoes || []).flatMap((l) => l.kanji || [])));
// Vocabulario = formas escritas (kanji se houver, senao kana) e tambem a kana.
const vocabFormas = new Set();
for (const m of modsN5) for (const v of (m.vocab || [])) {
  if (v.onyomi) continue; // linhas de kanji isolado nao contam como palavra
  if (v.kanji) vocabFormas.add(v.kanji);
  if (v.kana) vocabFormas.add(v.kana);
}

// Texto completo de um modulo (gramatica + frases), para checar a "marca".
const textoMod = new Map(modsN5.map((m) => [m.id, JSON.stringify(m)]));

// ---- Checagem gramatica ----
// Um ponto so conta como coberto se: o modulo existe, tem bloco de gramatica
// e (quando ha "marca") a forma aparece de fato no modulo — nao basta mapear.
const gramFalta = [];
for (const g of meta.gramatica) {
  const temMod = g.modulo && modIds.has(g.modulo) && comGramatica.has(g.modulo);
  const temMarca = !g.marca || (textoMod.get(g.modulo) || '').includes(g.marca);
  if (!temMod || !temMarca) {
    gramFalta.push({ ...g, motivo: !temMod ? 'sem modulo' : `marca "${g.marca}" ausente no modulo` });
  }
}
const gramTotal = meta.gramatica.length;
const gramOk = gramTotal - gramFalta.length;

// ---- Checagem kanji ----
const kanjiFalta = (meta.kanji || []).filter((k) => !kanjiEnsinados.has(k));
const kanjiDefinido = (meta.kanji || []).length > 0;

// ---- Checagem vocabulario ----
const vocabFalta = (meta.vocabulario || []).filter((w) => !vocabFormas.has(w));
const vocabDefinido = (meta.vocabulario || []).length > 0;

// ---- Relatorio ----
const quiet = process.argv.includes('--quiet');
const pct = (ok, total) => (total ? Math.round((ok / total) * 100) : 0);

console.log('=== Cobertura JLPT N5 ===');
console.log(`Gramatica : ${gramOk}/${gramTotal} (${pct(gramOk, gramTotal)}%)`);
if (kanjiDefinido) console.log(`Kanji     : ${meta.kanji.length - kanjiFalta.length}/${meta.kanji.length} (${pct(meta.kanji.length - kanjiFalta.length, meta.kanji.length)}%)`);
else console.log('Kanji     : lista-alvo ainda nao definida (secao vazia)');
if (vocabDefinido) console.log(`Vocabulario: ${meta.vocabulario.length - vocabFalta.length}/${meta.vocabulario.length} (${pct(meta.vocabulario.length - vocabFalta.length, meta.vocabulario.length)}%)`);
else console.log('Vocabulario: lista-alvo ainda nao definida (secao vazia)');

if (!quiet) {
  if (gramFalta.length) {
    console.log(`\n-- Gramatica faltando (${gramFalta.length}) --`);
    for (const g of gramFalta) console.log(`  [ ] ${g.id.padEnd(16)} ${g.ponto}${g.motivo && g.motivo !== 'sem modulo' ? `  (${g.motivo})` : ''}`);
  }
  if (kanjiFalta.length) console.log(`\n-- Kanji faltando (${kanjiFalta.length}) --\n  ${kanjiFalta.join(' ')}`);
  if (vocabFalta.length) console.log(`\n-- Vocabulario faltando (${vocabFalta.length}) --\n  ${vocabFalta.slice(0, 50).join(' ')}${vocabFalta.length > 50 ? ' ...' : ''}`);
}

const faltaTotal = gramFalta.length + kanjiFalta.length + vocabFalta.length;
if (faltaTotal === 0 && kanjiDefinido && vocabDefinido) {
  console.log('\nOK: N5 cobre 100% da lista-alvo.');
  process.exit(0);
} else {
  console.log(`\nINCOMPLETO: faltam ${gramFalta.length} gramatica, ${kanjiFalta.length} kanji, ${vocabFalta.length} vocab` +
    `${kanjiDefinido ? '' : ' (+ lista de kanji pendente)'}${vocabDefinido ? '' : ' (+ lista de vocab pendente)'}.`);
  process.exit(1);
}
