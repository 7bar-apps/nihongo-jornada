import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escreverPalavraChallenge, buildStopSession } from '../app/src/engine/session-builder.js';

const st = { ね: { vb: '0 0 109 109', tracos: ['M1', 'M2'] }, こ: { vb: '0 0 109 109', tracos: ['M1'] }, 魚: { vb: '0 0 109 109', tracos: ['M1'] } };
const rng = () => 0.1;

test('escrever palavra: um glifo por letra, na ordem', () => {
  const d = escreverPalavraChallenge({ id: 'w', kana: 'ねこ', pt: 'gato' }, st, rng);
  assert.equal(d.kind, 'escrever-palavra');
  assert.equal(d.palavra, 'ねこ');
  assert.deepEqual(d.glifos.map((g) => [g.glifo, !!g.livre]), [['ね', false], ['こ', false]]);
});
test('com kanji já ensinado, escreve o kanji; letra sem traços vem pronta', () => {
  const d = escreverPalavraChallenge({ id: 'w', kanji: '魚', kana: 'さかな', pt: 'peixe' }, st, rng);
  assert.deepEqual(d.glifos.map((g) => g.glifo), ['魚']);
  const e = escreverPalavraChallenge({ id: 'w', kana: 'ねっこ', pt: 'raiz' }, st, rng);
  assert.deepEqual(e.glifos.map((g) => [g.glifo, !!g.livre]), [['ね', false], ['っ', true], ['こ', false]]);
});
test('palavra sem nenhum traço disponível não vira exercício', () => {
  assert.equal(escreverPalavraChallenge({ id: 'w', kana: 'ーー', pt: 'x' }, st, rng), null);
});
test('sessão só de escrita com palavras usa escrever-palavra', () => {
  const s = buildStopSession({ novos: [{ id: 'w', kana: 'ねこ', pt: 'gato' }], revisao: [], frases: [] }, { cards: {} }, 0, { soEscrever: true, strokes: st, rng });
  assert.deepEqual(s.map((d) => d.kind), ['escrever-palavra']);
});
