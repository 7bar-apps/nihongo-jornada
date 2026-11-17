import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paresChallenge, buildStopSession } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const k = (id, char, romaji) => ({ id, char, romaji });
const w = (id, kana, pt, emoji) => ({ id, kana, pt, emoji });
const rng = () => 0.3;

test('pares de kana: caractere ↔ romaji, colunas embaralhadas', () => {
  const d = paresChallenge([k('a', 'あ', 'a'), k('i', 'い', 'i'), k('u', 'う', 'u')], rng);
  assert.equal(d.kind, 'pares');
  assert.deepEqual(d.pares.map((p) => [p.esq, p.dir]).sort(), [['あ', 'a'], ['い', 'i'], ['う', 'u']]);
  assert.equal(d.esquerda.length, 3);
  assert.equal(d.direita.length, 3);
});

test('pares de palavras: japonês ↔ português, no máximo 5', () => {
  const ws = ['a', 'b', 'c', 'd', 'e', 'f'].map((x, i) => w(x, 'か' + i, 'pt' + i));
  const d = paresChallenge(ws, rng);
  assert.equal(d.pares.length, 5);
  assert.ok(d.pares.every((p) => p.esq.startsWith('か') && p.dir.startsWith('pt')));
});

test('menos de 3 itens não forma pares', () => {
  assert.equal(paresChallenge([k('a', 'あ', 'a'), k('i', 'い', 'i')], rng), null);
});

test('lição de kana (palavras já ensinadas) mistura pares, palavras e reconhecimento', () => {
  const novos = [k('ka', 'か', 'ka'), k('ki', 'き', 'ki'), k('ku', 'く', 'ku'), k('ke', 'け', 'ke'), k('ko', 'こ', 'ko')];
  const revisao = [k('a', 'あ', 'a'), k('i', 'い', 'i'), k('u', 'う', 'u')];
  const palavras = [w('kao', 'かお', 'rosto', '😊'), w('aki', 'あき', 'outono', '🍂'), w('ie', 'いえ', 'casa', '🏠'), w('koe', 'こえ', 'voz', '🗣️')];
  const ds = buildStopSession({ novos, revisao, frases: [], palavras }, { ...emptyProgress(), cards: Object.fromEntries(palavras.map((p) => [p.id, { box: 1, dueAt: 0 }])) }, 0, { kanaLicao: true, length: 16, rng: Math.random });
  const tipos = new Set(ds.map((d) => d.kind));
  assert.ok(tipos.has('pares'), 'tem pares');
  assert.ok(ds.some((d) => d.kind === 'mcq' && (d.lado === 'jp-pt' || d.lado === 'pt-jp')), 'tem palavras');
  assert.ok(ds.some((d) => d.kind === 'mcq' && d.lado === 'kana-romaji' || d.lado === 'romaji-kana'), 'tem kana');
  assert.ok(ds.length <= 16);
});
