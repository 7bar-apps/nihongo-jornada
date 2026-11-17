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

import { aplicarEscrita } from '../app/src/engine/kanji-gate.js';

test('aplicarEscrita: frase e alternativas viram kana quando o kanji não foi ensinado', () => {
  const frase = { id: 'f', furigana: '駅（えき）で{0}。', template: '駅で{0}。', resposta: '降（お）りる', opcoes: ['降（お）りる', '乗（の）る', '急ぐ'], leituras: { 急ぐ: 'いそぐ' } };
  const r = aplicarEscrita({ novos: [], revisao: [], frases: [frase], palavras: [] }, new Set());
  const f = r.frases[0];
  assert.equal(f.template, 'えきで{0}。');
  assert.equal(f.resposta, 'おりる');
  assert.deepEqual(f.opcoes, ['おりる', 'のる', 'いそぐ']);
  assert.ok(f.opcoes.includes(f.resposta));
  assert.equal(frase.resposta, '降（お）りる', 'não altera o original');
});

test('aplicarEscrita: com o kanji ensinado, mantém o kanji sem furigana', () => {
  const frase = { id: 'f', furigana: '駅（えき）で{0}。', resposta: '降（お）りる', opcoes: ['降（お）りる'], leituras: {} };
  const f = aplicarEscrita({ novos: [], revisao: [], frases: [frase] }, new Set(['駅', '降'])).frases[0];
  assert.equal(f.template, '駅で{0}。');
  assert.equal(f.resposta, '降りる');
});

test('aplicarEscrita: palavra com kanji não ensinado perde o kanji (sem pergunta de leitura)', () => {
  const r = aplicarEscrita({ novos: [{ id: 'n', kanji: '猫', kana: 'ねこ', pt: 'gato' }], revisao: [{ id: 'k', char: 'か', romaji: 'ka' }], frases: [] }, new Set());
  assert.equal(r.novos[0].kanji, undefined);
  assert.equal(r.novos[0].kana, 'ねこ');
  assert.equal(r.revisao[0].char, 'か');
});

test('aplicarEscrita: a linha de furigana não mostra kanji não ensinado', () => {
  const f = { id: 'f', template: '毎朝コーヒーを飲{0}。', furigana: '毎朝（まいあさ）コーヒーを飲（の）{0}。', resposta: 'まない', opcoes: ['まない', 'む'], leituras: {} };
  const nada = aplicarEscrita({ frases: [f] }, new Set()).frases[0];
  assert.equal(nada.furigana, undefined); // tudo em kana: sem linha de leitura
  const parte = aplicarEscrita({ frases: [f] }, new Set(['飲'])).frases[0];
  assert.equal(parte.furigana, 'まいあさコーヒーを飲（の）{0}。');
  assert.equal(parte.template, 'まいあさコーヒーを飲{0}。');
});
