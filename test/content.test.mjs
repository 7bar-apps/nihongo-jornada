import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexContent } from '../app/src/content.js';

function bundle() {
  return {
    index: { aulas: [{ id: 'aula-02', titulo: 'Pessoas' }] },
    aulas: [
      {
        id: 'aula-02',
        vocab: [{ id: 'a2-hito', kanji: '人', kana: 'ひと', pt: 'pessoa' }],
        frases: [{ id: 'a2-f1', template: '{0}', resposta: 'x', opcoes: ['x'] }],
        gramatica: [],
      },
    ],
    kana: [{ id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana' }],
    numeros: [{ id: 'num-1', valor: 1, kana: 'いち', romaji: 'ichi' }],
  };
}

test('byAula devolve o vocabulário da aula', () => {
  const c = indexContent(bundle());
  assert.equal(c.byAula('aula-02').length, 1);
  assert.equal(c.byAula('aula-02')[0].id, 'a2-hito');
});

test('byAula funciona para kana e numeros', () => {
  const c = indexContent(bundle());
  assert.equal(c.byAula('kana')[0].id, 'hira-a');
  assert.equal(c.byAula('numeros')[0].id, 'num-1');
});

test('byId acha vocab, frase, kana e número', () => {
  const c = indexContent(bundle());
  assert.equal(c.byId('a2-hito').pt, 'pessoa');
  assert.equal(c.byId('a2-f1').resposta, 'x');
  assert.equal(c.byId('hira-a').char, 'あ');
});

test('byId desconhecido devolve undefined', () => {
  assert.equal(indexContent(bundle()).byId('nada'), undefined);
});

test('byAula desconhecida devolve lista vazia', () => {
  assert.deepEqual(indexContent(bundle()).byAula('nada'), []);
});
