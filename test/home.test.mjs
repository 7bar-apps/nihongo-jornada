import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeModel } from '../app/src/ui/home.js';
import { emptyProgress, recordResult } from '../app/src/progress.js';

const DIA = 86400000;

function masterizar(state, id) {
  for (let i = 0; i < 5; i++) state = recordResult(state, id, true, i * 100 * DIA);
  return state;
}

test('homeModel calcula pct por aula a partir do progresso', () => {
  let state = emptyProgress();
  state = masterizar(state, 'x'); // domina x
  const entries = [
    { id: 'aula-01', titulo: 'A1', tipos: ['flashcards'], itemIds: ['x', 'y'] },
  ];
  const m = homeModel(entries, state);
  assert.equal(m.aulas[0].pct, 0.5);
  assert.equal(m.aulas[0].titulo, 'A1');
});

test('aula sem itens tem pct 0', () => {
  const entries = [{ id: 'vazia', titulo: 'V', tipos: [], itemIds: [] }];
  assert.equal(homeModel(entries, emptyProgress()).aulas[0].pct, 0);
});

test('sem progresso, pct é 0', () => {
  const entries = [{ id: 'a', titulo: 'A', tipos: ['flashcards'], itemIds: ['x', 'y'] }];
  assert.equal(homeModel(entries, emptyProgress()).aulas[0].pct, 0);
});
