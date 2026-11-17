import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexContent } from '../app/src/content.js';

function bundle() {
  const v = (id) => ({ id, kanji: '人', kana: 'ひと', pt: id });
  return {
    curriculo: {
      modulos: [
        { id: 'hiragana', titulo: 'Hiragana', tipo: 'tronco' },
        { id: 'pessoas', titulo: 'Pessoas', tipo: 'tronco', requer: 'hiragana' },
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
      pessoas: {
        id: 'pessoas',
        gramatica: { titulo: 'です', explicacao_pt: 'x', exemplos: ['f1'] },
        licoes: [
          { id: 'pessoas-1', titulo: 'L1', vocab: ['p1', 'p2'], frases: ['f1'] },
          { id: 'pessoas-2', titulo: 'L2', vocab: ['p3'], frases: [] },
          { id: 'pessoas-3', titulo: 'L3', vocab: ['p4'], frases: ['f2'] },
        ],
        vocab: ['p1', 'p2', 'p3', 'p4'].map(v),
        frases: [
          { id: 'f1', template: '{0}', resposta: 'x', opcoes: ['x'] },
          { id: 'f2', template: '{0}', resposta: 'y', opcoes: ['y'] },
        ],
      },
    },
    kana: [
      { id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'kata-a', char: 'ア', romaji: 'a', tipo: 'katakana', grupo: 'vogais' },
      { id: 'hira-ka', char: 'か', romaji: 'ka', tipo: 'hiragana', grupo: 'k' },
      { id: 'hira-sa', char: 'さ', romaji: 'sa', tipo: 'hiragana', grupo: 's' },
    ],
  };
}
const c = indexContent(bundle());
const ids = (lista) => lista.map((x) => x.id);
const stop = (id, moduloId, tipo, indice) => ({ id, moduloId, tipo, indice });

test('lição 1: novos = itens da lição, sem revisão, com as frases da lição', () => {
  const r = c.stopItems(stop('pessoas-1', 'pessoas', 'licao', 0));
  assert.deepEqual(ids(r.novos), ['p1', 'p2']);
  assert.deepEqual(r.revisao, []);
  assert.deepEqual(ids(r.frases), ['f1']);
});

test('lição 3: revisão traz os itens das lições anteriores do módulo', () => {
  const r = c.stopItems(stop('pessoas-3', 'pessoas', 'licao', 2));
  assert.deepEqual(ids(r.novos), ['p4']);
  assert.deepEqual(ids(r.revisao), ['p1', 'p2', 'p3']);
  // frases desta aula primeiro e, como revisão, as das aulas anteriores
  assert.deepEqual(ids(r.frases), ['f2', 'f1']);
});

test('desafio: nada novo, revisão com o módulo inteiro e todas as frases', () => {
  const r = c.stopItems(stop('pessoas-desafio', 'pessoas', 'desafio', 3));
  assert.deepEqual(r.novos, []);
  assert.deepEqual(ids(r.revisao), ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(ids(r.frases), ['f1', 'f2']);
});

test('lição de kana: itens do silabário certo, filtrados por grupo, sem frases', () => {
  const r = c.stopItems(stop('hiragana-2', 'hiragana', 'licao', 1));
  assert.deepEqual(ids(r.novos), ['hira-ka']);
  assert.deepEqual(ids(r.revisao), ['hira-a']);
  assert.deepEqual(r.frases, []);
});

test('moduleItems devolve todos os itens do módulo', () => {
  assert.deepEqual(ids(c.moduleItems('pessoas')), ['p1', 'p2', 'p3', 'p4']);
  assert.deepEqual(ids(c.moduleItems('hiragana')), ['hira-a', 'hira-ka', 'hira-sa']);
});

test('byId acha vocab, frase e kana; desconhecido é undefined', () => {
  assert.equal(c.byId('p1').pt, 'p1');
  assert.equal(c.byId('f1').resposta, 'x');
  assert.equal(c.byId('hira-a').char, 'あ');
  assert.equal(c.byId('nada'), undefined);
});

test('gramatica devolve a do módulo, ou undefined em kana', () => {
  assert.equal(c.gramatica('pessoas').titulo, 'です');
  assert.equal(c.gramatica('hiragana'), undefined);
});

test('lição de kana (trilha): só caracteres; laterais: escrita (kana) e palavras', () => {
  const c2 = indexContent({
    curriculo: { modulos: [{ id: 'hiragana', titulo: 'H', tipo: 'tronco' }] },
    modulos: {
      hiragana: {
        id: 'hiragana', fonte: 'kana', tipoKana: 'hiragana',
        licoes: [
          { id: 'hiragana-1', titulo: 'Vogais', grupos: ['vogais'], palavras: ['w-ao'] },
          { id: 'hiragana-2', titulo: 'K', grupos: ['k'], palavras: [] },
          { id: 'hiragana-3', titulo: 'S', grupos: ['s'], palavras: [] },
        ],
        vocab: [{ id: 'w-ao', kana: 'あお', romaji: 'ao', pt: 'azul' }],
      },
    },
    kana: [
      { id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'hira-o', char: 'お', romaji: 'o', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'hira-ka', char: 'か', romaji: 'ka', tipo: 'hiragana', grupo: 'k' },
    ],
  });
  const licao = c2.stopItems({ id: 'hiragana-1', moduloId: 'hiragana', tipo: 'licao', indice: 0 });
  const nL = licao.novos.map((x) => x.id);
  assert.ok(nL.includes('hira-a') && nL.includes('hira-o'), 'kana do grupo na lição');
  assert.ok(!nL.includes('w-ao'), 'lição NÃO traz palavras (vão para a lateral)');

  const escrita = c2.stopItems({ id: 'hiragana-1-escrita', moduloId: 'hiragana', tipo: 'escrita', indice: 0 });
  assert.deepEqual(escrita.novos.map((x) => x.id).sort(), ['hira-a', 'hira-o']);

  const palavras = c2.stopItems({ id: 'hiragana-1-palavras', moduloId: 'hiragana', tipo: 'palavras', indice: 0 });
  assert.deepEqual(palavras.novos.map((x) => x.id), ['w-ao']);
});

test('parada de módulo desconhecido devolve listas vazias', () => {
  const { permitidos, ...listas } = c.stopItems(stop('x-1', 'x', 'licao', 0));
  assert.deepEqual(listas, { novos: [], revisao: [], frases: [] });
  assert.ok(permitidos instanceof Set);
  assert.deepEqual(c.moduleItems('x'), []);
});
