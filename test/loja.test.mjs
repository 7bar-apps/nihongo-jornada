import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoItem, porSlot, equipados, SLOTS } from '../app/src/engine/loja.js';

const kasa = { id: 'kasa', slot: 'cabeca', moeda: 'mon', preco: 60, ordem: 2 };
const kabuto = { id: 'kabuto', slot: 'cabeca', moeda: 'mon', preco: 150, ordem: 1 };
const dragao = { id: 'dragao', slot: 'companheiro', moeda: 'koban', preco: 4, ordem: 1 };

test('estado do item: visitante, sem saldo, pode comprar, tem e equipado', () => {
  assert.equal(estadoItem(kasa, [], null), 'entrar');
  assert.equal(estadoItem(kasa, [], { mon: 10, koban: 0 }), 'sem-saldo');
  assert.equal(estadoItem(kasa, [], { mon: 60, koban: 0 }), 'comprar');
  assert.equal(estadoItem(dragao, [], { mon: 999, koban: 3 }), 'sem-saldo');
  assert.equal(estadoItem(kasa, [{ item_id: 'kasa', equipado: false }], { mon: 0, koban: 0 }), 'possui');
  assert.equal(estadoItem(kasa, [{ item_id: 'kasa', equipado: true }], { mon: 0, koban: 0 }), 'equipado');
});

test('porSlot agrupa na ordem dos slots e do catálogo', () => {
  const g = porSlot([kasa, dragao, kabuto]);
  assert.deepEqual(g.map((s) => s.slot), ['cabeca', 'companheiro']);
  assert.deepEqual(g[0].itens.map((i) => i.id), ['kabuto', 'kasa']);
});

test('equipados devolve o item de cada slot', () => {
  const inv = [{ item_id: 'kasa', equipado: true }, { item_id: 'dragao', equipado: false }];
  assert.deepEqual(equipados(inv, [kasa, kabuto, dragao]), { cabeca: kasa });
});

test('item em reais: botão de compra em dinheiro e preço em R$', async () => {
  const { reais, precoTexto } = await import('../app/src/engine/loja.js');
  const kitsune = { id: 'kitsune', slot: 'companheiro', moeda: 'brl', preco: 1490 };
  assert.equal(estadoItem(kitsune, [], null), 'entrar');
  assert.equal(estadoItem(kitsune, [], { mon: 0, koban: 0 }), 'reais');
  assert.equal(estadoItem(kitsune, [{ item_id: 'kitsune', equipado: false }], { mon: 0, koban: 0 }), 'possui');
  assert.equal(reais(1490), 'R$ 14,90');
  assert.equal(precoTexto(kitsune), 'R$ 14,90');
});
