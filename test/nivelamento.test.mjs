import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarNivelamento, estimarPosicao } from '../app/src/engine/nivelamento.js';

// content de teste (só o que o amostrador usa).
const modulos = {
  'n5-a': { id: 'n5-a', nivel: 'N5', vocab: [{ id: 'a1', kana: 'ねこ', pt: 'gato' }, { id: 'a2', kana: 'いぬ', pt: 'cão' }] },
  'n4-a': { id: 'n4-a', nivel: 'N4', vocab: [{ id: 'b1', kana: 'やま', pt: 'montanha' }, { id: 'b2', kana: 'みず', pt: 'água' }] },
  'n3-a': { id: 'n3-a', nivel: 'N3', vocab: [{ id: 'c1', kana: 'けいざい', pt: 'economia' }] },
};
const content = { curriculo: { modulos: [{ id: 'n5-a' }, { id: 'n4-a' }, { id: 'n3-a' }] }, modulo: (id) => modulos[id] };
const modsLista = [{ id: 'n5-a', nivel: 'N5' }, { id: 'n4-a', nivel: 'N4' }, { id: 'n3-a', nivel: 'N3' }];
const stops = [
  { id: 'n5-a-1', moduloId: 'n5-a' }, { id: 'n5-a-desafio', moduloId: 'n5-a' },
  { id: 'n4-a-1', moduloId: 'n4-a' }, { id: 'n4-a-desafio', moduloId: 'n4-a' },
  { id: 'n3-a-1', moduloId: 'n3-a' },
];

test('montarNivelamento gera questões válidas (opções com a resposta)', () => {
  const { nivel, questoes } = montarNivelamento(content, 'N3', () => 0.3, 5);
  assert.equal(nivel, 'N3');
  assert.ok(questoes.length > 0);
  for (const q of questoes) {
    assert.ok(q.opcoes.includes(q.resposta));
    assert.ok(q.opcoes.length >= 2);
  }
});
test('estimarPosicao: nota alta conclui mais unidades que nota baixa; inclui os -desafio', () => {
  const alto = estimarPosicao(100, stops, modsLista, 'N3');
  const baixo = estimarPosicao(0, stops, modsLista, 'N3');
  assert.ok(alto.stopIdsConcluir.length > baixo.stopIdsConcluir.length);
  assert.equal(baixo.stopIdsConcluir.length, 0);
  // Com nota 100 e alvo N3, conclui as unidades abaixo (N5 e N4), com seus desafios.
  assert.ok(alto.stopIdsConcluir.includes('n5-a-desafio'));
  assert.ok(alto.stopIdsConcluir.includes('n4-a-desafio'));
  assert.ok(!alto.stopIdsConcluir.includes('n3-a-1'), 'não conclui o próprio alvo');
});
