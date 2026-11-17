import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navPares } from '../app/src/engine/pares-nav.js';

// 3 linhas × 2 colunas; índice = linha*2 + coluna (0 = esquerda, 1 = direita).
const L = (...ocupados) => Array.from({ length: 6 }, (_, i) => !ocupados.includes(i));

test('sem foco: o primeiro livre', () => assert.equal(navPares(L(0), null, 'ArrowDown'), 1));
test('↓ pula o de baixo já ligado e vai ao primeiro livre abaixo, na mesma coluna', () => {
  assert.equal(navPares(L(2), 0, 'ArrowDown'), 4);
});
test('↑ pula ligados para cima', () => assert.equal(navPares(L(2), 4, 'ArrowUp'), 0));
test('↓ sem livre abaixo: fica', () => assert.equal(navPares(L(2, 4), 0, 'ArrowDown'), 0));
test('→ vai à mesma linha da outra coluna; se ligada, à linha livre mais próxima', () => {
  assert.equal(navPares(L(), 2, 'ArrowRight'), 3);
  assert.equal(navPares(L(3), 2, 'ArrowRight'), 5);
  assert.equal(navPares(L(3, 5), 2, 'ArrowRight'), 1);
});
test('foco num quadrado que acabou de ser ligado: as setas ainda andam a partir dele', () => {
  assert.equal(navPares(L(0, 1), 0, 'ArrowDown'), 2);
});
