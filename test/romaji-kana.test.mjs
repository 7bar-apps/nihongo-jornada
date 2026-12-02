import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toKana, normalizarResposta, respostaCerta } from '../app/src/engine/romaji-kana.js';

// --- Básico (gojūon) ---
test('sílabas básicas viram hiragana', () => {
  assert.equal(toKana('neko'), 'ねこ');
  assert.equal(toKana('sakura'), 'さくら');
  assert.equal(toKana('ohayou'), 'おはよう');
});

// --- Dígrafos (yōon) ---
test('dígrafos (kya, sha, cho) viram hiragana composto', () => {
  assert.equal(toKana('kyou'), 'きょう');
  assert.equal(toKana('sha'), 'しゃ');
  assert.equal(toKana('chou'), 'ちょう');
  assert.equal(toKana('jama'), 'じゃま');
});

// --- Romaji alternativo ---
test('leituras alternativas (si/shi, tu/tsu, hu/fu, zi/ji) convergem', () => {
  assert.equal(toKana('si'), 'し');
  assert.equal(toKana('shi'), 'し');
  assert.equal(toKana('tu'), 'つ');
  assert.equal(toKana('tsu'), 'つ');
  assert.equal(toKana('hu'), 'ふ');
  assert.equal(toKana('zi'), 'じ');
});

// --- Sokuon (consoante dobrada → っ) ---
test('consoante dobrada vira っ', () => {
  assert.equal(toKana('kitte'), 'きって');
  assert.equal(toKana('gakkou'), 'がっこう');
  assert.equal(toKana('matcha'), 'まっちゃ');
});

// --- ん ---
test('n antes de consoante vira ん (consome só um n: nni = ん+に)', () => {
  assert.equal(toKana('konnichiwa'), 'こんにちわ');
  assert.equal(toKana('konna'), 'こんな');
  assert.equal(toKana("hon'ya"), 'ほんや');
  assert.equal(normalizarResposta('shinbun'), 'しんぶん');
});

test('n sozinho no fim fica como "n" no modo IME (ainda digitando)', () => {
  assert.equal(toKana('ho'), 'ほ');
  assert.equal(toKana('hon'), 'ほn');
});

// --- Partículas são fonéticas (como num IME real) ---
test('partículas são digitadas foneticamente', () => {
  assert.equal(toKana('wa'), 'わ');
  assert.equal(toKana('ha'), 'は');
  assert.equal(toKana('wo'), 'を');
  assert.equal(toKana('he'), 'へ');
});

// --- Passagem de kana já existente e maiúsculas ---
test('kana já convertido passa intacto e maiúsculas são aceitas', () => {
  assert.equal(toKana('かki'), 'かき');
  assert.equal(toKana('Neko'), 'ねこ');
});

// --- Cauda parcial fica visível enquanto digita ---
test('consoante parcial sem vogal fica visível (digitação ao vivo)', () => {
  assert.equal(toKana('k'), 'k');
  assert.equal(toKana('kak'), 'かk');
  assert.equal(toKana('ky'), 'ky');
});

// --- Comparação de resposta ---
test('normalizarResposta fecha o n final e ignora espaços', () => {
  assert.equal(normalizarResposta('hon'), 'ほん');
  assert.equal(normalizarResposta('  neko '), 'ねこ');
});

test('respostaCerta aceita a leitura em romaji, em kana e formas alternativas', () => {
  assert.equal(respostaCerta('inu', 'いぬ'), true);
  assert.equal(respostaCerta('いぬ', 'いぬ'), true);
  assert.equal(respostaCerta('neko', 'いぬ'), false);
  // lista de leituras aceitas (ex.: kanji com mais de uma leitura)
  assert.equal(respostaCerta('kyou', 'いぬ', ['きょう', 'こん']), true);
});
