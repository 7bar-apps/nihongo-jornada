import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuizQuestions, evaluateQuiz } from '../app/src/modes/quiz.js';

const items = [
  { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
  { id: 'b', kanji: '男', kana: 'おとこ', pt: 'homem' },
  { id: 'c', kanji: '女', kana: 'おんな', pt: 'mulher' },
  { id: 'd', kanji: '子供', kana: 'こども', pt: 'criança' },
  { id: 'e', kanji: '先生', kana: 'せんせい', pt: 'professor' },
];

test('gera pergunta com a resposta entre as opcoes', () => {
  const qs = buildQuizQuestions(items, { size: 8 });
  assert.ok(qs.length > 0);
  for (const q of qs) assert.ok(q.opcoes.includes(q.resposta));
});

test('opcoes não repetem valores', () => {
  for (const q of buildQuizQuestions(items, { size: 8 }))
    assert.equal(new Set(q.opcoes).size, q.opcoes.length);
});

test('item sem pt é ignorado', () => {
  const qs = buildQuizQuestions([{ id: 'x', kana: 'あ' }, ...items], { size: 8 });
  assert.ok(!qs.some((q) => q.id === 'x'));
});

test('cada pergunta tem no máximo 4 opções', () => {
  for (const q of buildQuizQuestions(items, { size: 8 }))
    assert.ok(q.opcoes.length >= 2 && q.opcoes.length <= 4);
});

test('pergunta descartada quando não há opções suficientes', () => {
  const soUm = [{ id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' }];
  assert.equal(buildQuizQuestions(soUm, { size: 8 }).length, 0);
});

test('evaluateQuiz compara escolha e resposta', () => {
  assert.equal(evaluateQuiz({ resposta: '人', opcoes: ['人', '男'] }, '人').correct, true);
  assert.equal(evaluateQuiz({ resposta: '人', opcoes: ['人', '男'] }, '男').correct, false);
});
