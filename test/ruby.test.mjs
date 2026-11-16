import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruby, escapeHtml, romajiHint, kanaToRomaji, leituraHint, marcarKana } from '../app/src/ui/ruby.js';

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

test('kanaToRomaji converte gojūon, yoon, sokuon e vogal longa', () => {
  assert.equal(kanaToRomaji('おんがく'), 'ongaku');
  assert.equal(kanaToRomaji('きょう'), 'kyou');
  assert.equal(kanaToRomaji('しょ'), 'sho');
  assert.equal(kanaToRomaji('ひょう'), 'hyou');
  assert.equal(kanaToRomaji('がっこう'), 'gakkou');
  assert.equal(kanaToRomaji('とうきょう'), 'toukyou');
  assert.equal(kanaToRomaji('アニメ'), 'anime');
  assert.equal(kanaToRomaji('です'), 'desu');
  assert.equal(kanaToRomaji('ラーメン'), 'raamen');
});

test('kanaToRomaji deixa não-kana passar', () => {
  assert.equal(kanaToRomaji('A'), 'A');
});

test('leituraHint usa furigana para kanji e romaji para kana', () => {
  const furi = leituraHint('音楽', { kana: 'おんがく' });
  assert.ok(furi.includes('leitura-furi'));
  assert.ok(furi.includes('data-hint="おんがく"'));
  assert.ok(!/data-hint="[a-z]/.test(furi)); // não romaji

  const rom = leituraHint('すき', { romaji: 'suki' });
  assert.ok(rom.includes('leitura-romaji'));
  assert.ok(rom.includes('data-hint="suki"'));

  const kata = leituraHint('アニメ', {});
  assert.ok(kata.includes('leitura-romaji'));
  assert.ok(kata.includes('data-hint="anime"'));
});

test('leituraHint sem leitura útil devolve o texto puro', () => {
  assert.equal(leituraHint('ok', {}), 'ok');
});

test('marcarKana envolve sequências de kana e mantém o resto', () => {
  const r = marcarKana('です liga o sujeito');
  assert.ok(r.includes('leitura-romaji'));
  assert.ok(r.includes('data-hint="desu"'));
  assert.ok(r.includes(' liga o sujeito'));
});
