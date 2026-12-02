import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digitarChallenge, configNivel, buildStopSession } from '../app/src/engine/session-builder.js';
import { tipoExercicio, TIPOS_EXERCICIO } from '../app/src/engine/estatisticas.js';

const palavra = (over = {}) => ({ id: 'w1', kanji: '犬', kana: 'いぬ', romaji: 'inu', pt: 'cachorro', nivel: 'N5', ...over });

test('digitarChallenge pede a palavra em japonês e guarda a leitura e o kanji', () => {
  const d = digitarChallenge(palavra());
  assert.equal(d.kind, 'digitar');
  assert.equal(d.lado, 'pt-digitar');
  assert.equal(d.prompt, 'cachorro');
  assert.equal(d.resposta, 'いぬ');
  assert.equal(d.kanji, '犬');
  assert.equal(d.itemId, 'w1');
});

test('digitarChallenge sem kanji próprio deixa o campo kanji vazio', () => {
  const d = digitarChallenge(palavra({ kanji: 'ねこ', kana: 'ねこ' }));
  assert.equal(d.kanji, '');
  assert.equal(d.resposta, 'ねこ');
});

test('digitarChallenge recusa kana solto e item sem tradução', () => {
  assert.equal(digitarChallenge({ id: 'k', char: 'あ', romaji: 'a' }), null);
  assert.equal(digitarChallenge(palavra({ pt: '' })), null);
});

test('digitar é um tipo de produção (aparece do nível 2 em diante)', () => {
  assert.equal(configNivel(0).tipos.has('digitar'), false);
  assert.equal(configNivel(1).tipos.has('digitar'), false);
  assert.equal(configNivel(2).tipos.has('digitar'), true);
  assert.equal(configNivel(3).tipos.has('digitar'), true);
});

test('estatísticas reconhecem o tipo "digitar"', () => {
  assert.equal(tipoExercicio({ kind: 'digitar', lado: 'pt-digitar' }), 'digitacao');
  assert.ok(TIPOS_EXERCICIO.digitacao);
});

test('no nível alto, a sessão gera o desafio de digitar (ao longo de várias amostras)', () => {
  const novos = [palavra(), palavra({ id: 'w2', kanji: '猫', kana: 'ねこ', romaji: 'neko', pt: 'gato' }),
    palavra({ id: 'w3', kanji: '鳥', kana: 'とり', romaji: 'tori', pt: 'pássaro' })];
  const state = { cards: {} };
  let apareceu = false;
  for (let i = 0; i < 60 && !apareceu; i++) {
    const sess = buildStopSession({ novos, revisao: [], frases: [] }, state, Date.now(), { nivel: 3 });
    if (sess.some((d) => d.kind === 'digitar')) apareceu = true;
  }
  assert.ok(apareceu, 'esperava o desafio de digitar aparecer em alguma amostra do nível 3');
});

test('no nível 0 (1ª vez) o desafio de digitar NÃO aparece', () => {
  const novos = [palavra(), palavra({ id: 'w2', kanji: '猫', kana: 'ねこ', romaji: 'neko', pt: 'gato' })];
  for (let i = 0; i < 30; i++) {
    const sess = buildStopSession({ novos, revisao: [], frases: [] }, { cards: {} }, Date.now(), { nivel: 0 });
    assert.ok(!sess.some((d) => d.kind === 'digitar'), 'digitar não deve aparecer no nível 0');
  }
});
