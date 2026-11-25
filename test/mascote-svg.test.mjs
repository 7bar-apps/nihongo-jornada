import { test } from 'node:test';
import assert from 'node:assert/strict';
import { svgMascote } from '../app/src/ui/mascote-svg.js';
import { MASCOTES } from '../app/src/engine/mascote.js';

test('cada mascote e expressão produz um SVG', () => {
  for (const id of MASCOTES) {
    for (const expr of ['feliz', 'comemorando', 'triste', 'pensativo']) {
      const svg = svgMascote(id, expr);
      assert.ok(svg.includes('<svg'), `${id}/${expr} deveria conter <svg`);
      assert.ok(svg.includes('aria-hidden'), 'mascote é decorativo');
    }
  }
});
test('id/expressão desconhecidos caem num fallback (não quebra)', () => {
  const svg = svgMascote('inexistente', 'xyz');
  assert.ok(svg.includes('<svg'));
});
