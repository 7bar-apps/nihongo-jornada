import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statsModel } from '../app/src/ui/stats.js';
import { emptyProgress, recordResult } from '../app/src/progress.js';

const DIA = 86400000;
const master = (s, id) => { for (let i = 0; i < 5; i++) s = recordResult(s, id, true, i * 100 * DIA); return s; };

// content fake: byAula devolve itens por aula.
function fakeContent(mapa) {
  return { byAula: (id) => mapa[id] || [] };
}

const index = { aulas: [{ id: 'aula-01', titulo: 'A1' }, { id: 'kana', titulo: 'Kana' }] };
const mapa = {
  'aula-01': [
    { id: 'x', nivel: 'N5' },
    { id: 'y', nivel: 'N5' },
    { id: 'z', nivel: 'N4' },
  ],
  kana: [{ id: 'k1' }, { id: 'k2' }],
};

test('conta total e dominados e calcula pctGeral', () => {
  let s = master(emptyProgress(), 'x');
  const m = statsModel(fakeContent(mapa), s, index);
  assert.equal(m.totalItens, 5);
  assert.equal(m.dominados, 1);
  assert.equal(m.pctGeral, 1 / 5);
});

test('progresso vazio → zeros sem erro', () => {
  const m = statsModel(fakeContent(mapa), emptyProgress(), index);
  assert.equal(m.dominados, 0);
  assert.equal(m.pctGeral, 0);
});

test('agrega dominados por nível', () => {
  let s = master(emptyProgress(), 'x');
  s = master(s, 'z');
  const m = statsModel(fakeContent(mapa), s, index);
  assert.equal(m.porNivel.N5.dominados, 1);
  assert.equal(m.porNivel.N5.total, 2);
  assert.equal(m.porNivel.N4.dominados, 1);
});

test('porAula traz pct por aula', () => {
  let s = master(emptyProgress(), 'x');
  const m = statsModel(fakeContent(mapa), s, index);
  const a1 = m.porAula.find((a) => a.id === 'aula-01');
  assert.equal(a1.pct, 1 / 3);
});
