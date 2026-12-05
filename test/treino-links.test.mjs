import { test } from 'node:test';
import assert from 'node:assert/strict';
import { treinoOpcoes } from '../app/src/ui/map.js';

const licao = { id: 'l1', tipo: 'licao' };
const palavras = [{ id: 'a', kanji: '本', kana: 'ほん', pt: 'livro' }];
const kana = [{ id: 'hira-a', char: 'あ', romaji: 'a' }];

test('lição de palavras: vocab e escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', palavras), { vocab: true, escrita: true });
});

test('lição de kana: só escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', kana), { vocab: false, escrita: true });
});

test('bloqueada: nenhum', () => {
  assert.deepEqual(treinoOpcoes(licao, 'bloqueada', palavras), { vocab: false, escrita: false });
});

test('desafio: nenhum', () => {
  assert.deepEqual(treinoOpcoes({ id: 'd', tipo: 'desafio' }, 'disponivel', palavras), { vocab: false, escrita: false });
});
