import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, recordResult, isMastered, aulaProgress, marcarConcluidas, semearCards } from '../app/src/progress.js';

const DIA = 86400000;

test('marcarConcluidas conclui as paradas dadas (sem a trava de 80%)', () => {
  const s = marcarConcluidas(emptyProgress(), ['a-1', 'a-desafio']);
  assert.equal(stopInfo(s, 'a-1').concluida, true);
  assert.equal(stopInfo(s, 'a-desafio').concluida, true);
  assert.equal(stopInfo(s, 'a-1').melhorPct, 100);
  assert.equal(stopInfo(s, 'outra').concluida, false);
});
test('semearCards cria cards em caixa alta com dueAt futuro, sem sobrescrever', () => {
  const now = 1000 * DIA;
  let s = recordResult(emptyProgress(), 'x', true, now); // x já tem card
  s = semearCards(s, ['x', 'y', 'z'], 2, now);
  assert.equal(s.cards.y.box, 2);
  assert.ok(s.cards.y.dueAt > now, 'dueAt no futuro (não inunda a revisão)');
  assert.equal(s.cards.x.box, 1, 'card existente de x não foi sobrescrito'); // recordResult levou x à box 1
});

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

// ---- paradas da jornada ----
import { recordStop, stopInfo } from '../app/src/progress.js';

test('emptyProgress inclui paradas vazias', () => {
  assert.deepEqual(emptyProgress().paradas, {});
});

test('recordStop com 85% conclui a parada', () => {
  const s = recordStop(emptyProgress(), 'pessoas-1', 85);
  assert.deepEqual(stopInfo(s, 'pessoas-1'), { concluida: true, melhorPct: 85, tentada: true, vezes: 1 });
});

test('recordStop com 60% não conclui, mas marca como tentada', () => {
  const s = recordStop(emptyProgress(), 'pessoas-1', 60);
  assert.deepEqual(stopInfo(s, 'pessoas-1'), { concluida: false, melhorPct: 60, tentada: true, vezes: 0 });
});

test('refazer parada concluída com nota menor mantém concluída e o melhor resultado', () => {
  let s = recordStop(emptyProgress(), 'pessoas-1', 90);
  s = recordStop(s, 'pessoas-1', 40);
  assert.deepEqual(stopInfo(s, 'pessoas-1'), { concluida: true, melhorPct: 90, tentada: true, vezes: 1 });
});

test('com 100% mas sem ter visto todos os itens, a parada não conclui', () => {
  const s = recordStop(emptyProgress(), 'hiragana-3', 100, false);
  assert.equal(stopInfo(s, 'hiragana-3').concluida, false);
  assert.equal(stopInfo(s, 'hiragana-3').tentada, true);
});

test('stopInfo em estado antigo (sem paradas) não lança', () => {
  const antigo = { cards: { x: { box: 2, dueAt: 0 } }, settings: { romaji: true } };
  assert.deepEqual(stopInfo(antigo, 'qualquer'), { concluida: false, melhorPct: 0, tentada: false, vezes: 0 });
  assert.equal(stopInfo(recordStop(antigo, 'a-1', 80), 'a-1').concluida, true);
});

test('recordStop não muta o estado anterior', () => {
  const s0 = emptyProgress();
  recordStop(s0, 'a-1', 100);
  assert.deepEqual(s0.paradas, {});
});

import { nivelDe, NIVEL_MAX } from '../app/src/progress.js';

test('domínio: cada sessão aprovada sobe o nível, até 5', () => {
  let s = emptyProgress();
  s = recordStop(s, 'p', 90);
  assert.equal(nivelDe(stopInfo(s, 'p')), 1);
  s = recordStop(s, 'p', 50); // reprovado: não sobe
  assert.equal(nivelDe(stopInfo(s, 'p')), 1);
  for (let i = 0; i < 10; i++) s = recordStop(s, 'p', 85);
  assert.equal(nivelDe(stopInfo(s, 'p')), NIVEL_MAX);
});

test('domínio: não conta enquanto a parada não foi concluída', () => {
  const s = recordStop(emptyProgress(), 'p', 90, false);
  assert.equal(nivelDe(stopInfo(s, 'p')), 0);
});

test('domínio: estado antigo concluído sem contagem vale nível 1 e continua subindo', () => {
  let s = { ...emptyProgress(), paradas: { p: { concluida: true, melhorPct: 90 } } };
  assert.equal(nivelDe(stopInfo(s, 'p')), 1);
  s = recordStop(s, 'p', 90);
  assert.equal(nivelDe(stopInfo(s, 'p')), 2);
});
