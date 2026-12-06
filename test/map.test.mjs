import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stopPanelModel, treinoOpcoes } from '../app/src/ui/map.js';

const modulo = { id: 'pessoas', titulo: 'Pessoas', tema: 'Pronomes' };
const licao = { id: 'pessoas-2', moduloId: 'pessoas', tipo: 'licao', indice: 1, titulo: 'Você, ele, ela' };
const primeira = { id: 'pessoas-1', moduloId: 'pessoas', tipo: 'licao', indice: 0, titulo: 'Gente' };
const desafio = { id: 'pessoas-desafio', moduloId: 'pessoas', tipo: 'desafio', indice: 3, titulo: 'Desafio' };
const nunca = { concluida: false, melhorPct: 0, tentada: false };

test('parada disponível: botão Começar, sem aviso', () => {
  const m = stopPanelModel(licao, modulo, 'disponivel', nunca, null);
  assert.equal(m.titulo, 'Pessoas · Lição 2');
  assert.equal(m.descricao, 'Você, ele, ela');
  assert.equal(m.botao, 'Começar');
  assert.equal(m.aviso, '');
});

test('parada em andamento: botão Continuar e melhor resultado', () => {
  const m = stopPanelModel(licao, modulo, 'em-andamento', { concluida: false, melhorPct: 60, tentada: true }, null);
  assert.equal(m.botao, 'Continuar');
  assert.match(m.resultado, /60%/);
});

test('parada concluída: botão Refazer', () => {
  const m = stopPanelModel(licao, modulo, 'concluida', { concluida: true, melhorPct: 92, tentada: true }, null);
  assert.equal(m.botao, 'Refazer');
  assert.match(m.resultado, /92%/);
});

test('primeira parada bloqueada: sem botão, aviso cita o módulo que falta', () => {
  const m = stopPanelModel(primeira, modulo, 'bloqueada', nunca, 'Apresentações');
  assert.equal(m.botao, null);
  assert.match(m.aviso, /Apresentações/);
});

test('parada do meio bloqueada: aviso pede a parada anterior', () => {
  const m = stopPanelModel(licao, modulo, 'bloqueada', nunca, 'Apresentações');
  assert.equal(m.botao, null);
  assert.match(m.aviso, /parada anterior/);
});

test('desafio tem título e descrição próprios', () => {
  const m = stopPanelModel(desafio, modulo, 'disponivel', nunca, null);
  assert.equal(m.titulo, 'Pessoas · Desafio');
  assert.match(m.descricao, /tudo/i);
});

// ---- Treinos paralelos: disponibilidade dos botões ----
const palavraItens = [{ id: 'a', kanji: '本', kana: 'ほん', pt: 'livro' }];
const kanaItens = [{ id: 'hira-a', char: 'あ', romaji: 'a' }];
const strokesT = { 'あ': { vb: '0 0 109 109', tracos: ['M1 1 L9 9'] } };

test('treino: lição de palavras sem traço => só vocabulário', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', { novos: palavraItens }, strokesT), { vocab: true, escrita: false });
});
test('treino: lição de kana com traço => só escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', { novos: kanaItens }, strokesT), { vocab: false, escrita: true });
});
test('treino: bloqueada => nada', () => {
  assert.deepEqual(treinoOpcoes(licao, 'bloqueada', { novos: palavraItens }, strokesT), { vocab: false, escrita: false });
});
test('treino: desafio => nada', () => {
  assert.deepEqual(treinoOpcoes(desafio, 'disponivel', { novos: palavraItens }, strokesT), { vocab: false, escrita: false });
});
