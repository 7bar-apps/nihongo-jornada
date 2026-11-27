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

test('card com link do Tofugu (nova aba) e cena escapada', () => {
  const g = { titulo: 'です', explicacao_pt: 'Explicação.', exemplos: [], link: 'https://www.tofugu.com/japanese-grammar/desu/' };
  const html = grammarCardHtml(g, () => undefined, { cena: 'Você chega <à> escola.' });
  assert.ok(html.includes('href="https://www.tofugu.com/japanese-grammar/desu/"'));
  assert.ok(html.includes('target="_blank"'));
  assert.ok(html.includes('rel="noopener"'));
  assert.ok(html.includes('Saiba mais no Tofugu'));
  assert.ok(html.includes('Você chega &lt;à&gt; escola.'));
});

test('card sem link não mostra o botão do Tofugu', () => {
  const html = grammarCardHtml({ titulo: 't', explicacao_pt: 'e', exemplos: [] }, () => undefined);
  assert.ok(!html.includes('gram-tofugu'));
});

test('frase só-kana com kanji na resposta: balão de leitura é romaji completo (sem kanji)', () => {
  const fr = {
    f2: {
      id: 'f2',
      template: 'いま、ごはんを{0}います。',
      furigana: 'いま、ごはんを{0}います。',
      resposta: '食べて',
      leituras: { '食べて': 'たべて' },
      pt: 'Agora estou comendo.',
    },
  };
  const g = { titulo: 't', explicacao_pt: 'e', exemplos: ['f2'] };
  const html = grammarCardHtml(g, (id) => fr[id]);
  // A frase visível mantém o kanji.
  assert.ok(html.includes('いま、ごはんを食べています。'));
  // O balão de leitura (hover) é romaji e não pode conter kanji.
  const m = html.match(/data-hint="([^"]*)"/);
  assert.ok(m, 'tem data-hint');
  assert.doesNotMatch(m[1], /[一-鿿々]/, 'romaji sem kanji: ' + m[1]);
  assert.match(m[1], /tabete/);
});

test('explicação com furigana: kanji não ensinado vira leitura', () => {
  const g = { titulo: 'g', explicacao_pt: 'Ex.: 食（た）べる e 日（ひ）.', exemplos: [] };
  const html = grammarCardHtml(g, () => null, { permitidos: new Set(['日']) });
  assert.match(html, /たべる/);
  assert.doesNotMatch(html, /食/);
  assert.match(html, /日/);
  assert.doesNotMatch(html, /（ひ）/);
});
