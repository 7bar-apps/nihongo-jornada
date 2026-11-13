import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruby, escapeHtml, romajiHint } from '../app/src/ui/ruby.js';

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

test('romajiHint marca a palavra com o romaji no atributo', () => {
  const h = romajiHint('ねこ', 'neko');
  assert.ok(h.includes('class="romaji-hint"'));
  assert.ok(h.includes('data-romaji="neko"'));
  assert.ok(h.includes('ねこ'));
});

test('romajiHint sem romaji devolve só o texto, sem marcação', () => {
  assert.equal(romajiHint('ねこ', ''), 'ねこ');
  assert.equal(romajiHint('ねこ'), 'ねこ');
});

test('romajiHint com romaji igual ao texto não marca', () => {
  assert.equal(romajiHint('ねこ', 'ねこ'), 'ねこ');
});

test('romajiHint escapa HTML em texto e no romaji', () => {
  const h = romajiHint('a<b', 'x"y');
  assert.ok(h.includes('a&lt;b'));
  assert.ok(h.includes('x&quot;y'));
  assert.ok(!h.includes('a<b'));
  assert.ok(!h.includes('x"y'));
});
