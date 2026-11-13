// Baixa do KanjiVG os traços dos kanji usados no módulo kanji-n5 e grava
// app/content/strokes.json. Script de DESENVOLVIMENTO (usa rede); o app em si
// é offline e lê apenas o strokes.json versionado.
//
// Uso: node scripts/fetch-strokes.mjs
// Fonte: https://github.com/KanjiVG/kanjivg (CC BY-SA, Ulrich Apel).

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseKanjiSvg } from './kanjivg.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji';

const arquivoDe = (kanji) => `${kanji.codePointAt(0).toString(16).padStart(5, '0')}.svg`;

const umCodepoint = (ch) => [...ch].length === 1;

async function main() {
  const mod = JSON.parse(readFileSync(join(raiz, 'app/content/mod-kanji-n5.json'), 'utf8'));
  const kanjis = (mod.vocab || []).map((v) => v.kanji).filter(Boolean);
  // Kana de 1 codepoint (os combos きゃ etc. são 2 caracteres e não têm arquivo único).
  const kana = JSON.parse(readFileSync(join(raiz, 'app/content/kana.json'), 'utf8'))
    .map((k) => k.char)
    .filter(umCodepoint);

  const chars = [...new Set([...kanjis, ...kana])];
  const saida = {
    _licenca: 'Traços de KanjiVG (https://kanjivg.tagaini.net), © Ulrich Apel, CC BY-SA 3.0.',
  };
  let ok = 0;
  for (const c of chars) {
    const url = `${BASE}/${arquivoDe(c)}`;
    const res = await fetch(url);
    if (!res.ok) { console.warn(`  (pulado) ${c} — HTTP ${res.status}`); continue; }
    const { vb, tracos } = parseKanjiSvg(await res.text());
    if (!tracos.length) { console.warn(`  (pulado) ${c} — sem traços`); continue; }
    saida[c] = { vb, tracos };
    ok += 1;
  }

  writeFileSync(join(raiz, 'app/content/strokes.json'), JSON.stringify(saida, null, 2) + '\n');
  console.log(`OK — ${ok} caracteres (kanji + kana) em app/content/strokes.json`);
}

main().catch((e) => {
  console.error('FALHOU:', e.message);
  process.exit(1);
});
