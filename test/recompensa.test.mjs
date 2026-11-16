import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pedidoRecompensa, textoGanho, catalogoParadas } from '../app/src/engine/recompensa.js';

const licao = { id: 'h-l1', moduloId: 'hiragana', tipo: 'licao' };

test('primeira conclusão pede recompensa de conclusão', () => {
  assert.deepEqual(
    pedidoRecompensa({ stop: licao, pct: 90, jaConcluida: false, concluida: true }),
    { tipo: 'conclusao', ref: 'h-l1', pct: 90 });
});

test('refazer parada já concluída com nota boa pede revisão', () => {
  assert.deepEqual(
    pedidoRecompensa({ stop: licao, pct: 85, jaConcluida: true, concluida: true }),
    { tipo: 'revisao', ref: 'h-l1', pct: 85 });
});

test('refazer com nota abaixo do mínimo não pede nada', () => {
  assert.equal(pedidoRecompensa({ stop: licao, pct: 50, jaConcluida: true, concluida: true }), null);
});

test('parada não concluída não pede nada', () => {
  assert.equal(pedidoRecompensa({ stop: licao, pct: 90, jaConcluida: false, concluida: false }), null);
});

test('textoGanho junta Mon e Koban e omite zeros', () => {
  assert.equal(textoGanho({ ganhoMon: 15, ganhoKoban: 0 }), '+15 Mon');
  assert.equal(textoGanho({ ganhoMon: 20, ganhoKoban: 1 }), '+20 Mon · +1 Koban');
  assert.equal(textoGanho({ ganhoMon: 0, ganhoKoban: 0 }), '');
  assert.equal(textoGanho(null), '');
});

test('catalogoParadas classifica principal, lateral e desafio', () => {
  const stops = [
    { id: 'a', moduloId: 'm', tipo: 'licao' },
    { id: 'a-escrita', moduloId: 'm', tipo: 'escrita', lateral: true },
    { id: 'm-desafio', moduloId: 'm', tipo: 'desafio' },
  ];
  assert.deepEqual(catalogoParadas(stops), [
    { id: 'a', modulo: 'm', tipo: 'licao' },
    { id: 'a-escrita', modulo: 'm', tipo: 'lateral' },
    { id: 'm-desafio', modulo: 'm', tipo: 'desafio' },
  ]);
});
