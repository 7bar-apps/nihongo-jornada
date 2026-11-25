import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutMap } from '../app/src/engine/map-layout.js';
import { listStops } from '../app/src/engine/journey.js';

const curriculo = {
  modulos: [
    { id: 'a', titulo: 'A', tipo: 'tronco', cenario: 'vila' },
    { id: 'r1', titulo: 'R1', tipo: 'ramo', requer: 'a', lado: 'direita', cenario: 'vila' },
    { id: 'b', titulo: 'B', tipo: 'tronco', requer: 'a', cenario: 'vila' },
    { id: 'c', titulo: 'C', tipo: 'tronco', requer: 'b', cenario: 'arrozal' },
    { id: 'r2', titulo: 'R2', tipo: 'ramo', requer: 'c', lado: 'esquerda', cenario: 'arrozal' },
  ],
};
const licoes = (id) => [1, 2, 3].map((n) => ({ id: `${id}-${n}`, titulo: `L${n}` }));
const modulos = Object.fromEntries(curriculo.modulos.map((m) => [m.id, { id: m.id, licoes: licoes(m.id) }]));
const stops = listStops(curriculo, modulos);
const mapa = layoutMap(curriculo, stops);
const no = (id) => mapa.nodes.find((n) => n.stopId === id);
const tipoMod = Object.fromEntries(curriculo.modulos.map((m) => [m.id, m.tipo]));
const tronco = mapa.nodes.filter((n) => tipoMod[n.moduloId] === 'tronco');

test('há um nó para cada parada', () => {
  assert.equal(mapa.nodes.length, stops.length);
});

test('o tronco sobe: y estritamente decrescente', () => {
  for (let i = 1; i < tronco.length; i++) assert.ok(tronco[i].y < tronco[i - 1].y, `nó ${i}`);
});

test('nenhum par de nós fica a menos de 56px', () => {
  for (let i = 0; i < mapa.nodes.length; i++) {
    for (let j = i + 1; j < mapa.nodes.length; j++) {
      const a = mapa.nodes[i], b = mapa.nodes[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(d >= 56, `${a.stopId} e ${b.stopId} a ${Math.round(d)}px`);
    }
  }
});

test('todos os nós ficam dentro do mapa, com folga', () => {
  for (const n of mapa.nodes) {
    assert.ok(n.x >= 30 && n.x <= mapa.width - 30, `${n.stopId} x=${n.x}`);
    assert.ok(n.y >= 30 && n.y <= mapa.height - 30, `${n.stopId} y=${n.y}`);
  }
});

test('ramo à direita fica à direita do tronco; à esquerda, à esquerda', () => {
  const maxTronco = Math.max(...tronco.map((n) => n.x));
  const minTronco = Math.min(...tronco.map((n) => n.x));
  for (const s of stops.filter((s) => s.moduloId === 'r1')) assert.ok(no(s.id).x > maxTronco);
  for (const s of stops.filter((s) => s.moduloId === 'r2')) assert.ok(no(s.id).x < minTronco);
});

test('trilha de ramo liga o desafio do módulo requerido à 1ª parada do ramo', () => {
  assert.ok(mapa.trilhas.some((t) => t.de === 'a-desafio' && t.para === 'r1-1' && t.tipo === 'ramo'));
  assert.ok(mapa.trilhas.some((t) => t.de === 'a-1' && t.para === 'a-2' && t.tipo === 'tronco'));
  assert.ok(mapa.trilhas.some((t) => t.de === 'a-desafio' && t.para === 'b-1' && t.tipo === 'tronco'));
});

test('faixas de cenário cobrem o mapa inteiro, sem buracos', () => {
  const f = [...mapa.faixas].sort((x, y) => x.y0 - y.y0);
  assert.equal(f[0].y0, 0);
  assert.equal(f[f.length - 1].y1, mapa.height);
  for (let i = 1; i < f.length; i++) assert.equal(f[i].y0, f[i - 1].y1);
  assert.deepEqual(f.map((x) => x.cenario), ['arrozal', 'vila']); // de cima para baixo
});

test('há um rótulo por módulo', () => {
  assert.equal(mapa.rotulos.length, curriculo.modulos.length);
});
