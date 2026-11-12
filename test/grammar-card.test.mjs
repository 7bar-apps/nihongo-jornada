import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grammarCardHtml } from '../app/src/ui/grammar-card.js';

const frases = {
  f1: { id: 'f1', template: '私は{0}です。', furigana: 'わたしは{0}です。', resposta: '学生', pt: 'Eu sou estudante.' },
};
const byId = (id) => frases[id];
const gramatica = { titulo: 'は e <です>', explicacao_pt: 'A partícula は marca o tema & assunto.', exemplos: ['f1', 'inexistente'] };

test('mostra título e explicação, com HTML escapado', () => {
  const html = grammarCardHtml(gramatica, byId);
  assert.ok(html.includes('は e &lt;です&gt;'));
  assert.ok(html.includes('tema &amp; assunto'));
  assert.ok(!html.includes('<です>'));
});

test('cada exemplo aparece com a resposta no lugar da lacuna, leitura e tradução', () => {
  const html = grammarCardHtml(gramatica, byId);
  assert.ok(html.includes('私は学生です。'));
  assert.ok(html.includes('わたしはがくせいです。') || html.includes('わたしは学生です。'));
  assert.ok(html.includes('Eu sou estudante.'));
  assert.ok(!html.includes('{0}'));
});

test('exemplo inexistente é ignorado', () => {
  assert.ok(!grammarCardHtml(gramatica, byId).includes('inexistente'));
});

test('sem gramática devolve string vazia', () => {
  assert.equal(grammarCardHtml(undefined, byId), '');
});
