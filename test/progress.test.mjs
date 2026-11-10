import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, recordResult, isMastered, aulaProgress } from '../app/src/progress.js';

const DIA = 86400000;

test('emptyProgress tem cards vazios e romaji ligado', () => {
  const s = emptyProgress();
  assert.deepEqual(s.cards, {});
  assert.equal(s.settings.romaji, true);
});

test('recordResult cria card e agenda dueAt', () => {
  const s = recordResult(emptyProgress(), 'a2-hito', true, 0);
  assert.equal(s.cards['a2-hito'].box, 1);
  assert.equal(s.cards['a2-hito'].dueAt, 1 * DIA); // caixa 1 = 1 dia
  assert.equal(s.cards['a2-hito'].acertos, 1);
});

test('erro zera a caixa e conta o erro', () => {
  let s = recordResult(emptyProgress(), 'x', true, 0); // box 1
  s = recordResult(s, 'x', false, DIA); // erro → box 0
  assert.equal(s.cards['x'].box, 0);
  assert.equal(s.cards['x'].erros, 1);
});

test('isMastered verdadeiro na caixa 4', () => {
  let s = emptyProgress();
  for (let i = 0; i < 5; i++) s = recordResult(s, 'x', true, i * 100 * DIA);
  assert.equal(isMastered(s, 'x'), true);
  assert.equal(isMastered(s, 'inexistente'), false);
});

test('aulaProgress é a fração dominada', () => {
  let s = emptyProgress();
  for (let i = 0; i < 5; i++) s = recordResult(s, 'x', true, i * 100 * DIA);
  assert.equal(aulaProgress(s, ['x', 'y']), 0.5);
  assert.equal(aulaProgress(s, []), 0); // aula sem itens
});

test('recordResult não muta o estado anterior', () => {
  const s0 = emptyProgress();
  recordResult(s0, 'x', true, 0);
  assert.deepEqual(s0.cards, {});
});
