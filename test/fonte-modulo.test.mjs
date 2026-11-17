import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarModulo } from '../scripts/lib/fonte-modulo.mjs';
import { validateContent } from '../scripts/validate-content.mjs';

const FONTE = `
id: n4-teste
titulo: Teste
tema: forma て
prefixo: tt
gramatica: Forma て | Liga verbos.
## Lugares
食堂|しょくどう|refeitório
駅前|えきまえ|frente da estação|🚉
空港|くうこう|aeroporto
## Verbos
急ぐ|いそぐ|ter pressa
運ぶ|はこぶ|carregar
押す|おす|empurrar
## Kanji
## frases
食堂（しょくどう）で{0}。|急ぐ|Tenho pressa no refeitório.
`;

test('gera ids, romaji, lições e emoji', () => {
  const { modulo, curriculo } = montarModulo(FONTE.replace('## Kanji\n', '## Mais\n店|みせ|loja\n'));
  assert.equal(curriculo.arquivo, 'mod-n4-teste.json');
  assert.deepEqual(modulo.licoes.map((l) => l.id), ['n4-teste-1', 'n4-teste-2', 'n4-teste-3']);
  const v = modulo.vocab.find((x) => x.kanji === '食堂');
  assert.equal(v.id, 'tt-shokudou');
  assert.equal(v.romaji, 'shokudou');
  assert.equal(modulo.vocab.find((x) => x.kanji === '駅前').emoji, '🚉');
});

test('frase: template sem furigana, resposta entre as opções, na lição da resposta', () => {
  const { modulo } = montarModulo(FONTE.replace('## Kanji\n', '## Mais\n店|みせ|loja\n'));
  const f = modulo.frases[0];
  assert.equal(f.template, '食堂で{0}。');
  assert.ok(f.opcoes.includes('急ぐ'));
  assert.equal(f.leituras['急ぐ'], 'いそぐ');
  assert.equal(f.opcoes.length, 3); // resposta + 2 colegas de lição
  assert.ok(modulo.licoes[1].frases.includes(f.id));
  assert.deepEqual(modulo.gramatica.exemplos, [f.id]);
});

test('linha de kanji vira onyomi/kunyomi', () => {
  const { modulo } = montarModulo('id: k\ntitulo: K\nprefixo: k\n## a\n店|みせ|loja|テン|みせ\n## b\n海|うみ|mar|カイ|うみ\n## c\n空|そら|céu|クウ|そら,あ\n');
  assert.deepEqual(modulo.vocab[0].onyomi, ['テン']);
  assert.deepEqual(modulo.vocab[2].kunyomi, ['そら', 'あ']);
});

test('módulo gerado passa no validador', () => {
  const { modulo, curriculo } = montarModulo(FONTE.replace('## Kanji\n', '## Mais\n店|みせ|loja\n'));
  const r = validateContent({ curriculo: { modulos: [curriculo] }, modulos: { [curriculo.id]: modulo }, kana: [] });
  assert.deepEqual(r.errors, []);
});

test('dividir: quebra seções grandes em lições equilibradas', () => {
  const linhas = (n, p) => Array.from({ length: n }, (_, i) => `${p}${i}|か${'あいうえおかきくけこさしすせそたちつてと'[i]}|x${p}${i}`).join('\n');
  const { modulo } = montarModulo(`id: kd\ntitulo: K\nprefixo: kd\ndividir: 5\n## A\n${linhas(12, 'a')}\n## B\n${linhas(3, 'b')}\n## C\n${linhas(4, 'c')}\n`);
  assert.deepEqual(modulo.licoes.map((l) => l.vocab.length), [4, 4, 4, 3, 4]);
  assert.equal(modulo.licoes[0].titulo, 'A (1/3)');
  assert.equal(modulo.licoes[3].titulo, 'B');
});
