import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MASCOTES, mascoteDaParada, fraseIncentivo, FRASES } from '../app/src/engine/mascote.js';

test('mascoteDaParada é estável e pertence ao elenco', () => {
  const a = mascoteDaParada('n5-01-saudacoes-1');
  const b = mascoteDaParada('n5-01-saudacoes-1');
  assert.equal(a, b);
  assert.ok(MASCOTES.includes(a));
});
test('paradas diferentes se distribuem por mais de um mascote', () => {
  const ids = ['hiragana-1', 'hiragana-2', 'hiragana-3', 'n5-01-saudacoes-1', 'n5-02-desu-1', 'n4-01-nai-1'];
  const usados = new Set(ids.map(mascoteDaParada));
  assert.ok(usados.size > 1, 'esperava mais de um mascote ao longo das paradas');
});
test('fraseIncentivo puxa do banco da situação (determinístico)', () => {
  assert.equal(fraseIncentivo('acerto', () => 0), FRASES.acerto[0]);
  assert.equal(fraseIncentivo('erro', () => 0), FRASES.erro[0]);
  assert.equal(fraseIncentivo('fimBom', () => 0), FRASES.fimBom[0]);
  assert.equal(fraseIncentivo('fimFraco', () => 0), FRASES.fimFraco[0]);
});
test('situação desconhecida retorna string vazia', () => {
  assert.equal(fraseIncentivo('xyz', () => 0), '');
});
