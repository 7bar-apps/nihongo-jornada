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

async function main() {
  const mod = JSON.parse(readFileSync(join(raiz, 'app/content/mod-kanji-n5.json'), 'utf8'));
  const kanjis = [...new Set((mod.vocab || []).map((v) => v.kanji).filter(Boolean))];

  const saida = {
    _licenca: 'Traços de KanjiVG (https://kanjivg.tagaini.net), © Ulrich Apel, CC BY-SA 3.0.',
  };
  for (const k of kanjis) {
    const url = `${BASE}/${arquivoDe(k)}`;
    const svg = await fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${k}: HTTP ${r.status} (${url})`);
      return r.text();
    });
    const { vb, tracos } = parseKanjiSvg(svg);
    if (!tracos.length) throw new Error(`${k}: nenhum traço extraído`);
    saida[k] = { vb, tracos };
    console.log(`  ${k} — ${tracos.length} traços`);
  }

  // Grava com os kanji em ordem estável para diffs limpos.
  const ordenado = { _licenca: saida._licenca };
  for (const k of kanjis) ordenado[k] = saida[k];
  writeFileSync(join(raiz, 'app/content/strokes.json'), JSON.stringify(ordenado, null, 2) + '\n');
  console.log(`OK — ${kanjis.length} kanji em app/content/strokes.json`);
}

main().catch((e) => {
  console.error('FALHOU:', e.message);
  process.exit(1);
});
