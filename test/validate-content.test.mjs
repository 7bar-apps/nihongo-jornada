import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from '../scripts/validate-content.mjs';

// Bundle mínimo válido: uma aula com 1 vocab + 1 frase + 1 gramática que referencia a frase,
// kana com 1 item, numeros com 1 item, e index listando a aula.
function validBundle() {
  return {
    index: { aulas: [{ id: 'aula-02', titulo: 'Pessoas', tipos: ['match-word-pt'] }] },
    aulas: {
      'aula-02': {
        id: 'aula-02',
        titulo: 'Pessoas',
        vocab: [
          { id: 'a2-hito', kanji: '人', kana: 'ひと', pt: 'pessoa', aula: 2 },
        ],
        frases: [
          {
            id: 'a2-frase-01',
            template: '私は{0}です。',
            furigana: 'わたしは{0}です。',
            resposta: '学生',
            opcoes: ['学生', '先生', '医者', '会社員'],
            pt: 'Eu sou estudante.',
            aula: 2,
          },
        ],
        gramatica: [
          { id: 'a2-desu', titulo: 'です', aula: 2, explicacao_pt: '...', exemplos: ['a2-frase-01'] },
        ],
      },
    },
    kana: [{ id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' }],
    numeros: [{ id: 'num-1', valor: 1, kana: 'いち', romaji: 'ichi' }],
  };
}

test('aceita bundle válido', () => {
  const r = validateContent(validBundle());
  assert.equal(r.ok, true, 'erros: ' + JSON.stringify(r.errors));
});

test('rejeita kana fora do silabário', () => {
  const b = validBundle();
  b.aulas['aula-02'].vocab[0].kana = '人'; // kanji no campo kana
  const r = validateContent(b);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(' '), /kana/i);
});

test('rejeita resposta fora de opcoes', () => {
  const b = validBundle();
  b.aulas['aula-02'].frases[0].resposta = '医者';
  b.aulas['aula-02'].frases[0].opcoes = ['学生', '先生', '会社員'];
  const r = validateContent(b);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(' '), /opcoes|resposta/i);
});

test('rejeita frase que referencia id inexistente', () => {
  const b = validBundle();
  b.aulas['aula-02'].gramatica[0].exemplos = ['a2-frase-99'];
  const r = validateContent(b);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(' '), /a2-frase-99/);
});

test('rejeita id duplicado', () => {
  const b = validBundle();
  b.aulas['aula-02'].vocab.push({ id: 'a2-hito', kanji: '男', kana: 'おとこ', pt: 'homem', aula: 2 });
  const r = validateContent(b);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(' '), /a2-hito/);
});
