import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statsCaracteres, statsTempo, statsDesempenho, revisoesPrevistas, piores, contagemSituacao } from '../app/src/engine/estatisticas.js';
import { diaLocal } from '../app/src/progress.js';

const DIA = 86400000;
const agora = Date.parse('2026-11-17T15:00:00');
const kanji = [{ id: 'k1', kanji: '日', kana: 'ひ', pt: 'sol' }, { id: 'k2', kanji: '月', kana: 'つき', pt: 'lua' }, { id: 'k3', kanji: '山', kana: 'やま', pt: 'montanha' }];
const cards = {
  k1: { box: 4, acertos: 9, erros: 1, dueAt: agora + 3 * DIA },
  k2: { box: 1, acertos: 1, erros: 3, dueAt: agora - 1000 },
};

test('statsCaracteres: % de acerto e situação de cada um', () => {
  const r = statsCaracteres(kanji, cards);
  assert.deepEqual(r.map((x) => [x.glifo, x.pct, x.situacao]), [['日', 90, 'dominado'], ['月', 25, 'aprendendo'], ['山', null, 'novo']]);
  assert.deepEqual(contagemSituacao(r), { dominado: 1, aprendendo: 1, novo: 1 });
});

test('piores: mais erros primeiro, só quem já errou', () => {
  assert.deepEqual(piores(cards, kanji, 5).map((x) => x.id), ['k2', 'k1']);
});

test('revisões previstas: hoje e próximos 7 dias', () => {
  assert.deepEqual(revisoesPrevistas(cards, agora), { hoje: 1, semana: 1 });
});

test('statsTempo: total, semana, sequência atual e recorde, minutos por dia', () => {
  const d = (n) => diaLocal(agora - n * DIA);
  const tempo = { [d(0)]: 600, [d(1)]: 300, [d(2)]: 120, [d(5)]: 60, [d(6)]: 60, [d(7)]: 60, [d(8)]: 60, [d(40)]: 999 };
  const sessoes = [{ t: agora - 3600000 }, { t: agora - 3600000 - DIA }, { t: Date.parse('2026-11-10T09:00:00') }];
  const r = statsTempo({ tempo, sessoes }, agora);
  assert.equal(r.totalS, 2259);
  assert.equal(r.semanaS, 600 + 300 + 120 + 60 + 60);
  assert.equal(r.sequencia, 3);
  assert.equal(r.recorde, 4);
  assert.equal(r.porDia.length, 30);
  assert.equal(r.porDia.at(-1).s, 600);
  assert.equal(r.horaPico, 14);
});

test('sequência continua se hoje ainda não estudou (conta até ontem)', () => {
  const tempo = { [diaLocal(agora - DIA)]: 60, [diaLocal(agora - 2 * DIA)]: 60 };
  assert.equal(statsTempo({ tempo }, agora).sequencia, 2);
});

test('statsDesempenho: acerto geral e por tipo', () => {
  const sessoes = [
    { acertos: 7, total: 8, porTipo: { traducao: [5, 6], pares: [2, 2] } },
    { acertos: 3, total: 4, porTipo: { traducao: [1, 2], escrita: [2, 2] } },
  ];
  const r = statsDesempenho({ sessoes });
  assert.equal(r.sessoes, 2);
  assert.equal(r.pct, 83);
  assert.deepEqual(r.porTipo, { traducao: [6, 8], pares: [2, 2], escrita: [2, 2] });
});

test('estado vazio não quebra', () => {
  assert.equal(statsTempo({}, agora).totalS, 0);
  assert.equal(statsDesempenho({}).pct, 0);
  assert.deepEqual(revisoesPrevistas({}, agora), { hoje: 0, semana: 0 });
});
