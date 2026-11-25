import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStopSession } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const v = (id, kanji, kana, pt) => ({ id, kanji, kana, pt });
const k = (id, char, romaji) => ({ id, char, romaji });
const palavras = [v('a', '人', 'ひと', 'pessoa'), v('b', '日', 'ひ', 'sol'), v('c', null, 'ねこ', 'gato'), v('d', null, 'いぬ', 'cão'), v('e', '山', 'やま', 'montanha'), v('f', '水', 'みず', 'água')];
const frases = [
  { id: 'f1', template: '{0}です。', resposta: 'ねこ', opcoes: ['ねこ', 'いぬ', 'ひと'], pt: 'É um gato.' },
  { id: 'f2', template: '{0}がいます。', resposta: 'いぬ', opcoes: ['いぬ', 'ねこ', 'やま'], pt: 'Há um cão.' },
];
const strokes = { 人: { vb: '0 0 109 109', tracos: ['M1'] }, 山: { vb: '0 0 109 109', tracos: ['M1'] } };
const sessao = (nivel, extra = {}) => buildStopSession({ novos: palavras, revisao: [], frases }, emptyProgress(), 0, { nivel, strokes, rng: Math.random, ...extra });
const varias = (nivel, n = 40) => Array.from({ length: n }, () => sessao(nivel)).flat();

test('nível 0: só reconhecimento, 4 alternativas, até 8 perguntas', () => {
  for (let i = 0; i < 20; i++) {
    const s = sessao(0);
    assert.ok(s.length <= 8);
    assert.ok(s.filter((d) => d.kind === 'fill').length <= 1, 'no máximo 1 frase no nível 0');
    for (const d of s) {
      assert.ok(d.kind !== 'escrever', d.kind);
      if (d.kind === 'mcq') { assert.ok(!['pt-jp', 'reading', 'romaji-kana'].includes(d.lado), d.lado); assert.equal(d.opcoes.length, 4); }
    }
  }
});

test('nível 1: entram frases e 4 alternativas; até 10', () => {
  const todas = varias(1);
  assert.ok(todas.some((d) => d.kind === 'fill'));
  assert.ok(todas.some((d) => d.kind === 'mcq' && d.opcoes.length === 4));
  assert.ok(!todas.some((d) => d.kind === 'escrever'));
  assert.ok(sessao(1).length <= 10);
});

test('nível 2: pode haver escrita; até 12', () => {
  assert.ok(varias(2).some((d) => d.kind === 'escrever'));
  assert.ok(sessao(2).length <= 12);
});

test('reforço: toda lição nível 2+ com traços traz escrita (incorporada na lição)', () => {
  const temEscrita = (s) => s.some((d) => d.kind === 'escrever' || d.kind === 'escrever-palavra');
  assert.ok(Array.from({ length: 15 }, () => sessao(2)).every(temEscrita), 'nível 2 sempre com escrita');
  assert.ok(Array.from({ length: 15 }, () => sessao(3)).every(temEscrita), 'nível 3 sempre com escrita');
});

test('nível 3: pode haver leitura de kanji', () => {
  assert.ok(varias(3).some((d) => d.kind === 'mcq' && d.lado === 'reading'));
  assert.ok(!varias(2).some((d) => d.kind === 'mcq' && d.lado === 'reading'));
});

test('nível 0 com só 3 palavras ainda gera perguntas', () => {
  const s = buildStopSession({ novos: palavras.slice(0, 3), revisao: [], frases }, emptyProgress(), 0, { nivel: 0, strokes });
  assert.ok(s.length >= 3);
  assert.ok(!s.some((d) => d.kind === 'escrever'));
  assert.ok(s.filter((d) => d.kind === 'fill').length <= 1);
});

test('lição de kana nível 0: sem romaji→kana nem escrita', () => {
  const kana = [k('ka', 'か', 'ka'), k('ki', 'き', 'ki'), k('ku', 'く', 'ku'), k('ke', 'け', 'ke'), k('ko', 'こ', 'ko')];
  for (let i = 0; i < 20; i++) {
    const s = buildStopSession({ novos: kana, revisao: [], frases: [], palavras: [] }, emptyProgress(), 0, { nivel: 0, kanaLicao: true, strokes: { か: { vb: '', tracos: ['M'] } } });
    assert.ok(!s.some((d) => d.kind === 'escrever' || (d.kind === 'mcq' && d.lado === 'romaji-kana')));
  }
});

test('Desafio no nível 0: traz frases (gramática) mas continua sem escrita', () => {
  for (let i = 0; i < 20; i++) {
    const s = sessao(0, { desafio: true });
    assert.ok(s.some((d) => d.kind === 'fill'), 'sem frase no Desafio');
    assert.ok(!s.some((d) => d.kind === 'escrever'));
  }
});

test('lição de kana: palavras nunca ensinadas não entram em exercícios (pares/tradução)', () => {
  const kanas = [k('ka', 'あ', 'a'), k('ki', 'い', 'i'), k('ku', 'う', 'u'), k('ke', 'え', 'e'), k('ko', 'お', 'o')];
  const ws = [v('w1', null, 'うえ', 'em cima'), v('w2', null, 'あお', 'azul'), v('w3', null, 'いえ', 'casa')];
  const temPalavra = (s) => s.some((d) => (d.kind === 'pares' && d.pares.some((p) => ['うえ', 'あお', 'いえ'].includes(p.esq))) || (d.kind === 'mcq' && ['w1', 'w2', 'w3'].includes(d.itemId)));
  const ensinadas = (ids) => ({ ...emptyProgress(), cards: Object.fromEntries(ids.map((id) => [id, { box: 1, dueAt: 0 }])) });
  for (let i = 0; i < 20; i++) {
    const nada = buildStopSession({ novos: kanas, revisao: [], frases: [], palavras: ws }, ensinadas(kanas.map((x) => x.id)), 0, { kanaLicao: true, nivel: 0 });
    assert.ok(!temPalavra(nada), 'palavra não ensinada apareceu');
  }
  const com = Array.from({ length: 20 }, () => buildStopSession({ novos: kanas, revisao: [], frases: [], palavras: ws }, ensinadas([...kanas, ...ws].map((x) => x.id)), 0, { kanaLicao: true, nivel: 0 }));
  assert.ok(com.some(temPalavra), 'palavras ensinadas deveriam aparecer');
});

test('nível 0 já traz 1 frase (gramática) quando a lição tem frases', () => {
  assert.ok(Array.from({ length: 20 }, () => sessao(0)).every((s) => s.filter((d) => d.kind === 'fill').length === 1));
});
test('nível 1: uma frase a mais que antes (2 numa sessão de 10)', () => {
  assert.ok(Array.from({ length: 20 }, () => sessao(1)).every((s) => s.filter((d) => d.kind === 'fill').length === 2));
});
