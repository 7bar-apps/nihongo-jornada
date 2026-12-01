// Validador de COBERTURA de um nivel do JLPT contra a lista-padrao.
//
//   node scripts/validate-cobertura.mjs [N5|N4|N3|N2|N1] [--quiet]
//
// Le conteudo/metas/<nivel>.json e compara com o conteudo gerado
// (app/content/*.json). Reporta o que falta em gramatica, kanji e vocabulario
// e sai 1 enquanto houver lacuna. "Nivel completo" = este validador passa.
//
// Gramatica: item a item; um ponto so conta se o modulo existe, tem bloco de
//   gramatica e (quando ha "marca") a forma aparece de fato no modulo.
// Kanji: item a item contra a lista.
// Vocabulario: lista explicita (item a item) OU meta numerica (por contagem de
//   palavras unicas por leitura).
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(raiz, 'app', 'content');
const ler = (p) => JSON.parse(readFileSync(p, 'utf8'));

const nivel = (process.argv.find((a) => /^N[1-5]$/i.test(a)) || 'N5').toUpperCase();
const quiet = process.argv.includes('--quiet');
const meta = ler(join(raiz, 'conteudo', 'metas', `${nivel.toLowerCase()}.json`));
const curriculo = ler(join(dir, 'curriculo.json'));

const mods = [];
for (const m of curriculo.modulos) {
  let j; try { j = ler(join(dir, m.arquivo)); } catch { continue; }
  if (j.nivel === nivel) mods.push(j);
}

const modIds = new Set(mods.map((m) => m.id));
const comGramatica = new Set(mods.filter((m) => m.gramatica).map((m) => m.id));
const kanjiEnsinados = new Set(mods.flatMap((m) => (m.licoes || []).flatMap((l) => l.kanji || [])));
const vocabFormas = new Set();
const palavras = new Set();
for (const m of mods) for (const v of (m.vocab || [])) {
  if (v.onyomi) continue;
  if (v.kanji) vocabFormas.add(v.kanji);
  if (v.kana) { vocabFormas.add(v.kana); palavras.add(v.kana); }
}
const textoMod = new Map(mods.map((m) => [m.id, JSON.stringify(m)]));

// ---- Gramatica ----
const gramFalta = [];
for (const g of (meta.gramatica || [])) {
  const temMod = g.modulo && modIds.has(g.modulo) && comGramatica.has(g.modulo);
  const temMarca = !g.marca || (textoMod.get(g.modulo) || '').includes(g.marca);
  if (!temMod || !temMarca) gramFalta.push({ ...g, motivo: !temMod ? 'sem modulo' : `marca "${g.marca}" ausente` });
}
const gramTotal = (meta.gramatica || []).length;
const gramOk = gramTotal - gramFalta.length;

// ---- Kanji ----
const kanjiDefinido = (meta.kanji || []).length > 0;
const kanjiFalta = (meta.kanji || []).filter((k) => !kanjiEnsinados.has(k));
const kanjiAlvoNum = (meta.metas_numericas && meta.metas_numericas.kanji) || 0;
const kanjiAtual = kanjiEnsinados.size;
const kanjiContagem = !kanjiDefinido && kanjiAlvoNum > 0;
const kanjiOk = kanjiDefinido ? kanjiFalta.length === 0 : (kanjiContagem && kanjiAtual >= kanjiAlvoNum);
const faltamKanji = kanjiDefinido ? kanjiFalta.length : Math.max(0, kanjiAlvoNum - kanjiAtual);

// ---- Vocabulario ----
const vocabDefinido = (meta.vocabulario || []).length > 0;
const vocabAlvoNum = (meta.metas_numericas && meta.metas_numericas.vocabulario) || 0;
const vocabAtual = palavras.size;
const vocabFalta = vocabDefinido ? (meta.vocabulario || []).filter((w) => !vocabFormas.has(w)) : [];
const vocabContagem = !vocabDefinido && vocabAlvoNum > 0;
const vocabOk = vocabDefinido ? vocabFalta.length === 0 : (vocabContagem && vocabAtual >= vocabAlvoNum);
const faltamVocab = vocabDefinido ? vocabFalta.length : Math.max(0, vocabAlvoNum - vocabAtual);

const pct = (ok, total) => (total ? Math.round((ok / total) * 100) : 0);
console.log(`=== Cobertura JLPT ${nivel} ===`);
console.log(`Gramatica  : ${gramOk}/${gramTotal} (${pct(gramOk, gramTotal)}%)`);
if (kanjiDefinido) console.log(`Kanji      : ${meta.kanji.length - kanjiFalta.length}/${meta.kanji.length} (${pct(meta.kanji.length - kanjiFalta.length, meta.kanji.length)}%)`);
else if (kanjiContagem) console.log(`Kanji      : ${kanjiAtual}/${kanjiAlvoNum} kanji (${pct(kanjiAtual, kanjiAlvoNum)}%) — lista-alvo por contagem`);
else console.log('Kanji      : lista-alvo ainda nao definida');
if (vocabDefinido) console.log(`Vocabulario: ${meta.vocabulario.length - vocabFalta.length}/${meta.vocabulario.length} (${pct(meta.vocabulario.length - vocabFalta.length, meta.vocabulario.length)}%)`);
else if (vocabContagem) console.log(`Vocabulario: ${vocabAtual}/${vocabAlvoNum} palavras (${pct(vocabAtual, vocabAlvoNum)}%)`);
else console.log('Vocabulario: meta ainda nao definida');

if (!quiet && gramFalta.length) {
  console.log(`\n-- Gramatica faltando (${gramFalta.length}) --`);
  for (const g of gramFalta) console.log(`  [ ] ${g.id.padEnd(18)} ${g.ponto}${g.motivo !== 'sem modulo' ? `  (${g.motivo})` : ''}`);
}
if (!quiet && kanjiFalta.length) console.log(`\n-- Kanji faltando (${kanjiFalta.length}) --\n  ${kanjiFalta.join(' ')}`);

const completo = gramFalta.length === 0 && kanjiOk && vocabOk;
if (completo) { console.log(`\nOK: ${nivel} cobre 100% da lista-alvo.`); process.exit(0); }
console.log(`\nINCOMPLETO: faltam ${gramFalta.length} gramatica, ${faltamKanji} kanji, ${faltamVocab} vocab.`);
process.exit(1);
