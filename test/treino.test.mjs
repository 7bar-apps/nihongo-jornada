import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexContent } from '../app/src/content.js';
import { listStops } from '../app/src/engine/journey.js';
import { pedidoRecompensa } from '../app/src/engine/recompensa.js';
import { emptyProgress, recordStop } from '../app/src/progress.js';

const lic = (id, vocab, kanji = []) => ({ id, titulo: id, vocab, frases: [], kanji });
const v = (id, kanji, kana) => ({ id, kanji, kana, pt: id, ...(kanji && kanji.length === 1 ? { onyomi: ['X'] } : {}) });
const bundle = {
  curriculo: { modulos: [{ id: 'm', titulo: 'M', tipo: 'tronco' }, { id: 'n', titulo: 'N', tipo: 'tronco', requer: 'm' }] },
  modulos: {
    m: { id: 'm', nivel: 'N5', licoes: [lic('m-1', ['a', 'k1'], ['日']), lic('m-2', ['b'])], vocab: [v('a', null, 'ねこ'), v('k1', '日', 'ひ'), v('b', '日本', 'にほん')], frases: [] },
    n: { id: 'n', nivel: 'N5', licoes: [lic('n-1', ['k2'], ['山'])], vocab: [v('k2', '山', 'やま')], frases: [] },
  },
  kana: [{ id: 'h-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' }],
};
const c = indexContent(bundle);
const stops = listStops(bundle.curriculo, bundle.modulos);

test('listas para as estatísticas: kanji (com on\'yomi), vocabulário e kana', () => {
  assert.deepEqual(c.itensKanji().map((x) => x.kanji), ['日', '山']);
  assert.deepEqual(c.itensVocab().map((x) => x.id), ['a', 'b']);
  assert.deepEqual(c.kana.map((x) => x.char), ['あ']);
});

test('treino: os itens que você mais erra; kanji só até a parada mais avançada concluída', () => {
  let p = emptyProgress();
  p.cards = { a: { box: 0, acertos: 1, erros: 4 }, k2: { box: 0, acertos: 0, erros: 2 }, b: { box: 3, acertos: 9, erros: 0 } };
  p = recordStop(p, 'm-1', 100);
  const t = c.treinoItems(p, stops);
  assert.deepEqual(t.revisao.map((x) => x.id).sort(), ['a', 'k2']);
  assert.deepEqual([...t.permitidos], ['日']);
  assert.deepEqual(t.novos, []);
});

test('treino com 80%+ pede a recompensa de revisão "treino"', () => {
  const stop = { id: 'treino', tipo: 'treino' };
  assert.deepEqual(pedidoRecompensa({ stop, pct: 90, jaConcluida: false, concluida: true }), { tipo: 'revisao', ref: 'treino', pct: 90 });
  assert.equal(pedidoRecompensa({ stop, pct: 60, jaConcluida: false, concluida: false }), null);
});
