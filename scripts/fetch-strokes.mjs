// Baixa do KanjiVG os traços dos kanji ensinados nas aulas (itens com on'yomi) e dos kana e grava
// app/content/strokes.json. Script de DESENVOLVIMENTO (usa rede); o app em si
// é offline e lê apenas o strokes.json versionado.
//
// Uso: node scripts/fetch-strokes.mjs
// Fonte: https://github.com/KanjiVG/kanjivg (CC BY-SA, Ulrich Apel).

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseKanjiSvg } from './kanjivg.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji';

const arquivoDe = (kanji) => `${kanji.codePointAt(0).toString(16).padStart(5, '0')}.svg`;

const umCodepoint = (ch) => [...ch].length === 1;

async function main() {
  const dir = join(raiz, 'app/content');
  // Kanji ensinados nas aulas: itens com on'yomi, em qualquer módulo.
  const kanjis = readdirSync(dir).filter((n) => /^mod-.*.json$/.test(n))
    .flatMap((n) => JSON.parse(readFileSync(join(dir, n), 'utf8')).vocab || [])
    .filter((v) => v.onyomi).map((v) => v.kanji).filter((k) => k && umCodepoint(k));
  // Kana de 1 codepoint (os combos きゃ etc. são 2 caracteres e não têm arquivo único).
  const kana = JSON.parse(readFileSync(join(raiz, 'app/content/kana.json'), 'utf8'))
    .map((k) => k.char)
    .filter(umCodepoint);

  // Toda letra kana usada nas palavras (inclui as pequenas ゃ っ e o ー), para escrever palavras.
  const letras = readdirSync(dir).filter((n) => /^mod-.*.json$/.test(n))
    .flatMap((n) => JSON.parse(readFileSync(join(dir, n), 'utf8')).vocab || [])
    .flatMap((v) => [...(v.kana || '')]).filter((c) => /[ぁ-ヿ]/.test(c));
  const chars = [...new Set([...kanjis, ...kana, ...letras])];
  // Mantém o que já foi baixado; só busca os que faltam.
  let saida;
  try { saida = JSON.parse(readFileSync(join(dir, 'strokes.json'), 'utf8')); } catch { saida = {}; }
  saida._licenca = 'Traços de KanjiVG (https://kanjivg.tagaini.net), © Ulrich Apel, CC BY-SA 3.0.';
  let ok = 0;
  for (const c of chars) {
    if (saida[c]) continue;
    const url = `${BASE}/${arquivoDe(c)}`;
    const res = await fetch(url);
    if (!res.ok) { console.warn(`  (pulado) ${c} — HTTP ${res.status}`); continue; }
    const { vb, tracos } = parseKanjiSvg(await res.text());
    if (!tracos.length) { console.warn(`  (pulado) ${c} — sem traços`); continue; }
    saida[c] = { vb, tracos };
    ok += 1;
  }

  writeFileSync(join(raiz, 'app/content/strokes.json'), JSON.stringify(saida, null, 2) + '\n');
  console.log(`OK — ${ok} caracteres novos; total ${Object.keys(saida).length - 1} em app/content/strokes.json`);
}

main().catch((e) => {
  console.error('FALHOU:', e.message);
  process.exit(1);
});
