import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruby, escapeHtml } from '../app/src/ui/ruby.js';

test('monta ruby com kanji e leitura', () => {
  assert.equal(ruby('人', 'ひと'), '<ruby>人<rt>ひと</rt></ruby>');
});

test('sem leitura, devolve só o texto', () => {
  assert.equal(ruby('アニメ', null), 'アニメ');
  assert.equal(ruby('アニメ', ''), 'アニメ');
});

test('leitura igual ao texto não vira ruby', () => {
  assert.equal(ruby('ひと', 'ひと'), 'ひと');
});

test('escapa HTML em texto e leitura', () => {
  assert.equal(escapeHtml('<a>'), '&lt;a&gt;');
  assert.ok(!ruby('<b>', 'x').includes('<b>'));
});
