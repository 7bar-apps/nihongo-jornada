import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, registrarSessao, segundosSessao, diaLocal } from '../app/src/progress.js';
import { mergeProgress } from '../app/src/engine/merge-progress.js';

const T = Date.parse('2026-11-17T15:00:00-03:00');

test('registrarSessao guarda a sessão e soma o tempo do dia', () => {
  let s = registrarSessao(emptyProgress(), { t: T, parada: 'n5-01-saudacoes-1', segundos: 120, acertos: 7, total: 8, porTipo: { traducao: [5, 6], pares: [2, 2] } });
  s = registrarSessao(s, { t: T + 600000, parada: 'n5-01-saudacoes-2', segundos: 60, acertos: 8, total: 8, porTipo: {} });
  assert.equal(s.sessoes.length, 2);
  assert.equal(s.tempo[diaLocal(T)], 180);
  assert.deepEqual(s.sessoes[0].porTipo, { traducao: [5, 6], pares: [2, 2] });
});

test('guarda no máximo as últimas 1000 sessões', () => {
  let s = emptyProgress();
  for (let i = 0; i < 1005; i++) s = registrarSessao(s, { t: T + i, parada: 'x', segundos: 1, acertos: 1, total: 1 });
  assert.equal(s.sessoes.length, 1000);
  assert.equal(s.sessoes[0].t, T + 5);
});

test('tempo da sessão: cada pergunta conta no máximo 90 s (aluno parado não conta)', () => {
  assert.equal(segundosSessao([10, 20, 30]), 60);
  assert.equal(segundosSessao([10, 600, 30]), 130);
});

test('mergeProgress une sessões (sem repetir), tempo (maior por dia) e simulados', () => {
  const a = { cards: {}, paradas: {}, sessoes: [{ t: 1, parada: 'a' }, { t: 2, parada: 'b' }], tempo: { '2026-11-17': 100 }, simulados: [{ t: 5, nivel: 'N5' }] };
  const b = { cards: {}, paradas: {}, sessoes: [{ t: 2, parada: 'b' }, { t: 3, parada: 'c' }], tempo: { '2026-11-17': 80, '2026-11-16': 30 }, simulados: [{ t: 6, nivel: 'N4' }] };
  const m = mergeProgress(a, b);
  assert.deepEqual(m.sessoes.map((x) => x.t), [1, 2, 3]);
  assert.deepEqual(m.tempo, { '2026-11-17': 100, '2026-11-16': 30 });
  assert.deepEqual(m.simulados.map((x) => x.t), [5, 6]);
});
