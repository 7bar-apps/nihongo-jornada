import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kanjiDe, escritaPalavra, escritaFrase, kanjiPermitidos } from '../app/src/engine/kanji-gate.js';

test('kanjiDe lista os kanji na ordem, sem repetir', () => {
  assert.deepEqual(kanjiDe('食べ物'), ['食', '物']);
  assert.deepEqual(kanjiDe('人々と人'), ['人', '々']);
  assert.deepEqual(kanjiDe('ねこ'), []);
});

test('escritaPalavra: kanji só quando todos já foram ensinados', () => {
  const w = { kanji: '学生', kana: 'がくせい' };
  assert.equal(escritaPalavra(w, new Set(['学'])), 'がくせい');
  assert.equal(escritaPalavra(w, new Set(['学', '生'])), '学生');
  assert.equal(escritaPalavra({ kana: 'ねこ' }, new Set()), 'ねこ');
});

test('escritaFrase troca por kana só os grupos com kanji não ensinado', () => {
  assert.equal(escritaFrase('私（わたし）は学生（がくせい）です。', new Set(['私'])), '私はがくせいです。');
  assert.equal(escritaFrase('{0}を食（た）べます。', new Set()), '{0}をたべます。');
  assert.equal(escritaFrase('ねこです。', new Set()), 'ねこです。');
  assert.equal(escritaFrase('降（お）りる', new Set(['降'])), '降りる');
});

test('kanjiPermitidos acumula as aulas do tronco até a parada', () => {
  const curriculo = { modulos: [{ id: 'k', tipo: 'tronco' }, { id: 'a', tipo: 'tronco' }, { id: 'b', tipo: 'tronco' }] };
  const modulos = {
    k: { fonte: 'kana', licoes: [{ grupos: ['vogais'] }] },
    a: { licoes: [{ kanji: [] }, { kanji: ['人'] }] },
    b: { licoes: [{ kanji: ['日'] }, { kanji: ['月'] }] },
  };
  assert.deepEqual([...kanjiPermitidos(curriculo, modulos, { moduloId: 'b', tipo: 'licao', indice: 0 })].sort(), ['人', '日'].sort());
  assert.deepEqual([...kanjiPermitidos(curriculo, modulos, { moduloId: 'b', tipo: 'desafio', indice: 2 })].sort(), ['人', '日', '月'].sort());
  assert.deepEqual([...kanjiPermitidos(curriculo, modulos, { moduloId: 'k', tipo: 'licao', indice: 0 })], []);
});
