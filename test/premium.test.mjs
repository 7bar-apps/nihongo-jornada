import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoPremium, PLANOS, ehPremium, BENEFICIOS } from '../app/src/engine/premium.js';
import { textoGanho } from '../app/src/engine/recompensa.js';

const DIA = 86400000;
const agora = Date.parse('2026-11-17T12:00:00Z');

test('sem registro: não é premium', () => assert.deepEqual(estadoPremium(null, agora), { ativo: false, ate: null, dias: 0, acabando: false }));
test('válido por 10 dias: ativo, sem aviso', () => {
  const e = estadoPremium(new Date(agora + 10 * DIA).toISOString(), agora);
  assert.equal(e.ativo, true); assert.equal(e.dias, 10); assert.equal(e.acabando, false);
});
test('faltando 2 dias: avisa que está acabando', () => {
  const e = estadoPremium(new Date(agora + 1.5 * DIA).toISOString(), agora);
  assert.equal(e.ativo, true); assert.equal(e.dias, 2); assert.equal(e.acabando, true);
});
test('vencido: não é premium', () => assert.equal(estadoPremium(new Date(agora - DIA).toISOString(), agora).ativo, false));
test('planos: mensal R$ 9,90 e anual R$ 79,90', () => {
  assert.deepEqual(PLANOS.map((p) => [p.id, p.preco]), [['mensal', 'R$ 9,90'], ['anual', 'R$ 79,90']]);
});
test('texto do ganho marca o dobro do premium', () => {
  assert.equal(textoGanho({ ganhoMon: 20, ganhoKoban: 0, premium: true }), '+20 Mon (×2 Premium)');
  assert.equal(textoGanho({ ganhoMon: 10, ganhoKoban: 1, premium: false }), '+10 Mon · +1 Koban');
});
test('ehPremium: só com assinatura ativa', () => {
  assert.equal(ehPremium(null), false);
  assert.equal(ehPremium(undefined), false);
  assert.equal(ehPremium({ ativo: false }), false);
  assert.equal(ehPremium({ ativo: true }), true);
});
test('BENEFICIOS lista simulados e NÃO lista estatísticas nem treino', () => {
  const titulos = BENEFICIOS.map((b) => b[1].toLowerCase());
  assert.ok(titulos.some((t) => t.includes('simulado')));
  assert.ok(!titulos.some((t) => t.includes('estatística')));
  assert.ok(!titulos.some((t) => t.includes('treino')));
});
