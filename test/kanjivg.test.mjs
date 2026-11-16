import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseKanjiSvg } from '../scripts/kanjivg.mjs';

// Amostra no formato do KanjiVG: viewBox + <path> com kvg:type entre id e d.
const SVG = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" width="109" height="109" viewBox="0 0 109 109">
<g id="kvg:StrokePaths">
<path id="kvg:065e5-s1" kvg:type="㇑" d="M31.5,24.5c1,1,1.7,2.7,1.7,4.7"/>
<path id="kvg:065e5-s2" kvg:type="㇕a" d="M33.5,26c0.8,0,37.7,-3,40.8,-3.3"/>
</g>
<g id="kvg:StrokeNumbers"><text transform="matrix(1 0 0 1 24 20)">1</text></g>
</svg>`;

test('parseKanjiSvg lê o viewBox', () => {
  assert.equal(parseKanjiSvg(SVG).vb, '0 0 109 109');
});

test('parseKanjiSvg extrai os traços na ordem, mesmo com kvg:type antes do d', () => {
  const { tracos } = parseKanjiSvg(SVG);
  assert.equal(tracos.length, 2);
  assert.equal(tracos[0], 'M31.5,24.5c1,1,1.7,2.7,1.7,4.7');
  assert.equal(tracos[1], 'M33.5,26c0.8,0,37.7,-3,40.8,-3.3');
});

test('parseKanjiSvg ignora paths sem d e textos de numeração', () => {
  const { tracos } = parseKanjiSvg(SVG);
  assert.ok(tracos.every((d) => d.startsWith('M')));
});
