import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from '../scripts/validate-content.mjs';

// Bundle mínimo válido: um módulo de kana e um módulo temático que depende dele.
function validBundle() {
  const vocab = ['a', 'b', 'c'].map((s) => ({ id: `ap-${s}`, kanji: '人', kana: 'ひと', pt: `pessoa ${s}` }));
  return {
    curriculo: {
      modulos: [
        { id: 'hiragana', titulo: 'Hiragana', tipo: 'tronco', cenario: 'vila', arquivo: 'mod-hiragana.json' },
        { id: 'apresentacoes', titulo: 'Apresentações', tipo: 'tronco', requer: 'hiragana', cenario: 'vila', arquivo: 'mod-apresentacoes.json' },
      ],
    },
    modulos: {
      hiragana: {
        id: 'hiragana', fonte: 'kana', tipoKana: 'hiragana',
        licoes: [
          { id: 'hiragana-1', titulo: 'Vogais', grupos: ['vogais'] },
          { id: 'hiragana-2', titulo: 'K', grupos: ['k'] },
          { id: 'hiragana-3', titulo: 'S', grupos: ['s'] },
        ],
      },
      apresentacoes: {
        id: 'apresentacoes',
        gramatica: { titulo: 'は e です', explicacao_pt: '...', exemplos: ['ap-f1'] },
        licoes: [
          { id: 'apresentacoes-1', titulo: 'L1', vocab: ['ap-a'], frases: ['ap-f1'] },
          { id: 'apresentacoes-2', titulo: 'L2', vocab: ['ap-b'], frases: [] },
          { id: 'apresentacoes-3', titulo: 'L3', vocab: ['ap-c'], frases: [] },
        ],
        vocab,
        frases: [
          { id: 'ap-f1', template: '私は{0}です。', furigana: 'わたしは{0}です。', resposta: '学生', opcoes: ['学生', '先生'], pt: 'Eu sou estudante.' },
        ],
      },
    },
    kana: [
      { id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'hira-ka', char: 'か', romaji: 'ka', tipo: 'hiragana', grupo: 'k' },
      { id: 'hira-sa', char: 'さ', romaji: 'sa', tipo: 'hiragana', grupo: 's' },
    ],
  };
}

const erros = (b) => validateContent(b).errors.join(' | ');

test('aceita bundle válido', () => {
  const r = validateContent(validBundle());
  assert.equal(r.ok, true, erros(validBundle()));
});

test('rejeita requer inexistente, citando o id', () => {
  const b = validBundle();
  b.curriculo.modulos[1].requer = 'fantasma';
  assert.match(erros(b), /fantasma/);
});

test('rejeita ciclo em requer', () => {
  const b = validBundle();
  b.curriculo.modulos[0].requer = 'apresentacoes';
  assert.match(erros(b), /ciclo/i);
});

test('rejeita lição que cita vocab fora do módulo', () => {
  const b = validBundle();
  b.modulos.apresentacoes.licoes[0].vocab = ['outro-id'];
  assert.match(erros(b), /outro-id/);
});

test('rejeita módulo temático sem exatamente 3 lições', () => {
  const b = validBundle();
  b.modulos.apresentacoes.licoes.pop();
  assert.match(erros(b), /3 lições/);
});

test('rejeita resposta fora de opcoes', () => {
  const b = validBundle();
  b.modulos.apresentacoes.frases[0].resposta = '医者';
  assert.match(erros(b), /opcoes/);
});

test('rejeita kana fora do silabário no vocabulário', () => {
  const b = validBundle();
  b.modulos.apresentacoes.vocab[0].kana = '人';
  assert.match(erros(b), /kana/i);
});

test('rejeita id duplicado entre módulos', () => {
  const b = validBundle();
  b.modulos.apresentacoes.vocab[1].id = 'ap-a';
  assert.match(erros(b), /duplicado.*ap-a/);
});

test('rejeita lição de kana com grupo inexistente', () => {
  const b = validBundle();
  b.modulos.hiragana.licoes[0].grupos = ['zzz'];
  assert.match(erros(b), /zzz/);
});

test('rejeita módulo do currículo sem arquivo carregado', () => {
  const b = validBundle();
  delete b.modulos.apresentacoes;
  assert.match(erros(b), /apresentacoes/);
});

test('rejeita frase que usa vocabulário de módulo que não é pré-requisito', () => {
  const b = validBundle();
  b.modulos.apresentacoes.frases[0].usa = ['id-de-outro-lugar'];
  assert.match(erros(b), /id-de-outro-lugar/);
});
