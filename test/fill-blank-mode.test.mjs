import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPrompt } from '../app/src/modes/fill-blank.js';

test('renderPrompt mostra a lacuna quando não há valor', () => {
  assert.match(renderPrompt('私は{0}です'), /____/);
});

test('renderPrompt preenche a lacuna com o valor', () => {
  assert.equal(renderPrompt('私は{0}です', '学生'), '私は学生です');
});
