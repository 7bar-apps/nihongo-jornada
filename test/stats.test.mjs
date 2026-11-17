import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statsModel } from '../app/src/ui/stats.js';
import { emptyProgress, recordResult, recordStop } from '../app/src/progress.js';

const DIA = 86400000;
const dominar = (s, id) => { for (let i = 0; i < 5; i++) s = recordResult(s, id, true, i * 100 * DIA); return s; };

const itens = { a: [{ id: 'x' }, { id: 'y' }, { id: 'z' }], b: [{ id: 'w' }] };
const content = {
  curriculo: { modulos: [{ id: 'a', titulo: 'A' }, { id: 'b', titulo: 'B' }] },
  modulo: (id) => ({ id, licoes: [{ id: `${id}-1` }, { id: `${id}-2` }, { id: `${id}-3` }] }),
  moduleItems: (id) => itens[id] || [],
};

test('progresso vazio: zeros, sem erro', () => {
  const m = statsModel(content, emptyProgress());
  assert.equal(m.totalItens, 4);
  assert.equal(m.dominados, 0);
  assert.equal(m.pctGeral, 0);
  assert.deepEqual(m.porModulo.map((p) => p.paradasConcluidas), [0, 0]);
  assert.equal(m.porModulo[0].totalParadas, 4);
});

test('conta dominados, percentual geral e paradas concluídas por módulo', () => {
  let s = dominar(emptyProgress(), 'x');
  s = recordStop(s, 'a-1', 90);
  s = recordStop(s, 'a-2', 50);
  const m = statsModel(content, s);
  assert.equal(m.dominados, 1);
  assert.equal(m.pctGeral, 0.25);
  assert.equal(m.porModulo[0].paradasConcluidas, 1);
  assert.equal(m.porModulo[0].pct, 1 / 3);
  assert.equal(m.totalParadas, 8);
  assert.equal(m.paradasConcluidas, 1);
});

test('conteúdo sem itens não divide por zero', () => {
  const vazio = { curriculo: { modulos: [] }, modulo: () => undefined, moduleItems: () => [] };
  assert.equal(statsModel(vazio, emptyProgress()).pctGeral, 0);
});

test('progresso com id de parada que não existe mais não quebra e conta só as atuais', () => {
  let s = recordStop(emptyProgress(), 'apresentacoes-1', 100);
  s = recordStop(s, 'a-1', 100);
  const m = statsModel(content, s);
  assert.equal(m.paradasConcluidas, 1);
  assert.equal(m.totalParadas, 8);
});
