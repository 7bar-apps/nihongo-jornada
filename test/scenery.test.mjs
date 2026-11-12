import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneryPlan } from '../app/src/ui/scenery.js';

const faixas = [{ cenario: 'arrozal', y0: 0, y1: 500 }, { cenario: 'vila', y0: 500, y1: 1200 }];
const nodes = [
  { x: 180, y: 1100 }, { x: 223, y: 1000 }, { x: 180, y: 900 }, { x: 137, y: 800 },
  { x: 310, y: 750 }, { x: 310, y: 650 }, { x: 50, y: 400 },
];
const plano = sceneryPlan(faixas, nodes, 360);

test('o cenário tem bastante coisa: construções, árvores e flores', () => {
  assert.ok(plano.length >= 25, `só ${plano.length} peças`);
  const tipos = new Set(plano.map((p) => p.peca));
  assert.ok(tipos.size >= 5, [...tipos].join(','));
});

test('nenhuma peça grande fica em cima de uma parada', () => {
  for (const p of plano.filter((x) => x.grande)) {
    for (const n of nodes) {
      assert.ok(Math.hypot(n.x - p.x, n.y - p.y) > 58, `${p.peca} em (${p.x},${p.y}) perto de (${n.x},${n.y})`);
    }
  }
});

test('todas as peças ficam dentro do mapa', () => {
  for (const p of plano) {
    assert.ok(p.x >= 0 && p.x <= 360 && p.y >= 0 && p.y <= 1200, `${p.peca} (${p.x},${p.y})`);
  }
});

test('o plano é determinístico (mesmo mapa, mesmo cenário)', () => {
  assert.deepEqual(sceneryPlan(faixas, nodes, 360), plano);
});
