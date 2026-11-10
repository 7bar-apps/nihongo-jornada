import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFillRound, evaluateFill, renderPrompt } from '../app/src/modes/fill-blank.js';

test('buildFillRound filtra frase sem opcoes válidas', () => {
  const frases = [
    { id: 'a', template: 'X{0}', resposta: 'り', opcoes: ['り', 'る'] },
    { id: 'b', template: 'Y{0}', resposta: 'ず' }, // sem opcoes → fora
    { id: 'c', template: 'Z{0}', resposta: 'か', opcoes: ['さ', 'た'] }, // resposta fora das opcoes → fora
  ];
  assert.equal(buildFillRound(frases, { size: 8 }).questions.length, 1);
});

test('evaluateFill compara a escolha com a resposta', () => {
  const q = { resposta: '学生', opcoes: ['学生', '先生'] };
  assert.equal(evaluateFill(q, '学生').correct, true);
  assert.equal(evaluateFill(q, '先生').correct, false);
});

test('renderPrompt troca a lacuna', () => {
  assert.match(renderPrompt('私は{0}です'), /____/);
  assert.equal(renderPrompt('私は{0}です', '学生'), '私は学生です');
});

test('size reduz ao número de frases disponíveis', () => {
  const frases = [{ id: 'a', template: 'X{0}', resposta: 'り', opcoes: ['り', 'る'] }];
  assert.equal(buildFillRound(frases, { size: 8 }).questions.length, 1);
});

test('as opcoes vêm embaralhadas mas mantêm a resposta', () => {
  const frases = [{ id: 'a', template: 'X{0}', resposta: '学生', opcoes: ['学生', '先生', '医者', '会社員'] }];
  const q = buildFillRound(frases, { size: 8 }).questions[0];
  assert.ok(q.opcoes.includes('学生'));
  assert.equal(q.opcoes.length, 4);
});
