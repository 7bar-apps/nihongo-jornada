import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStopSession, sessionPct, selectNewItems, teachOptions, escondeLeituraOpcao } from '../app/src/engine/session-builder.js';
import { emptyProgress, recordResult } from '../app/src/progress.js';

const v = (id, kanji, kana, pt) => ({ id, kanji, kana, pt });
const novos = [v('a', '人', 'ひと', 'pessoa'), v('b', '男', 'おとこ', 'homem'), v('c', '女', 'おんな', 'mulher')];
const revisao = [v('d', '子供', 'こども', 'criança'), v('e', undefined, 'アニメ', 'anime'), v('f', '友達', 'ともだち', 'amigo')];
const frases = [
  { id: 'f1', template: '私は{0}です', furigana: 'わたしは{0}です', resposta: '学生', opcoes: ['学生', '先生', '医者'], pt: 'Eu sou estudante.' },
];
const kana = ['a', 'i', 'u', 'e', 'o'].map((r, i) => ({ id: `hira-${r}`, char: 'あいうえお'[i], romaji: r, tipo: 'hiragana', grupo: 'vogais' }));
const ids = (s) => s.map((d) => d.itemId);

test('sessão de lição inclui todos os itens novos quando cabem', () => {
  const s = buildStopSession({ novos, revisao, frases }, emptyProgress(), 0, { length: 12 });
  for (const it of novos) assert.ok(ids(s).includes(it.id), it.id);
});

test('respeita o tamanho máximo', () => {
  const s = buildStopSession({ novos, revisao, frases }, emptyProgress(), 0, { length: 4 });
  assert.equal(s.length, 4);
});

test('desafio (sem novos) usa a revisão e as frases', () => {
  const s = buildStopSession({ novos: [], revisao, frases }, emptyProgress(), 0, { length: 12 });
  assert.ok(s.length >= revisao.length);
  assert.ok(s.some((d) => d.kind === 'fill'));
});

test('com "apenas", os novos ficam restritos aos ids informados', () => {
  const s = buildStopSession({ novos, revisao: [], frases: [] }, emptyProgress(), 0, { length: 12, apenas: ['a'] });
  assert.deepEqual([...new Set(ids(s))], ['a']);
});

test('todo desafio de múltipla escolha tem a resposta nas opções, sem repetidos nem vazios', () => {
  const s = buildStopSession({ novos, revisao, frases }, emptyProgress(), 0, { length: 30 });
  // Só mcq/fill têm opções; flash, pares, digitar, escrever, montar e leitura não.
  for (const d of s.filter((x) => x.kind === 'mcq' || x.kind === 'fill')) {
    assert.ok(d.opcoes.includes(d.resposta));
    assert.equal(new Set(d.opcoes).size, d.opcoes.length);
    assert.ok(d.opcoes.every((o) => typeof o === 'string' && o.length > 0));
  }
});

test('mcq na prática completa 4 alternativas usando o fallback quando o pool é pequeno', () => {
  // Lição pequena (2 palavras): sem fallback, o mcq sairia com só 2 alternativas.
  const novos2 = [
    { id: 'x', kana: 'ココア', pt: 'chocolate quente' },
    { id: 'y', kana: 'ケーキ', pt: 'bolo' },
  ];
  const fallback = [
    { id: 'p', kana: 'パン', pt: 'pão' },
    { id: 'q', kana: 'ミルク', pt: 'leite' },
    { id: 'r', kana: 'チーズ', pt: 'queijo' },
  ];
  let vistos = 0;
  for (let i = 0; i < 80; i++) {
    const s = buildStopSession({ novos: novos2, revisao: [], frases: [] }, emptyProgress(), 0, { length: 8, fallback });
    for (const d of s.filter((x) => x.kind === 'mcq')) {
      vistos += 1;
      assert.equal(d.opcoes.length, 4, `opções: ${d.opcoes.join(', ')}`);
    }
  }
  assert.ok(vistos > 0, 'nenhum mcq gerado para checar');
});

test('itens de kana geram só desafios kana↔romaji válidos', () => {
  const s = buildStopSession({ novos: kana, revisao: [], frases: [] }, emptyProgress(), 0, { length: 12 });
  assert.equal(s.length, kana.length);
  for (const d of s) {
    assert.equal(d.kind, 'mcq');
    assert.ok(['kana-romaji', 'romaji-kana'].includes(d.lado), d.lado);
    assert.ok(d.opcoes.includes(d.resposta));
    assert.ok(d.opcoes.every((o) => typeof o === 'string' && o.length > 0));
    assert.ok(d.prompt);
  }
});

test('prioriza o que está mais fraco no SRS quando não cabe tudo', () => {
  let state = emptyProgress();
  for (let i = 0; i < 3; i++) state = recordResult(state, 'd', true, 0); // 'd' bem sabido
  const s = buildStopSession({ novos: [], revisao, frases: [] }, state, 0, { length: 2 });
  assert.ok(!ids(s).includes('d'));
});

test('item de kanji com dados de traço pode virar desafio escrever', () => {
  const strokes = { 人: { vb: '0 0 109 109', tracos: ['M1', 'M2'] } };
  let achou = null;
  for (let i = 0; i < 80 && !achou; i++) {
    const s = buildStopSession({ novos: [v('a', '人', 'ひと', 'pessoa')], revisao: [], frases: [] }, emptyProgress(), 0, { length: 1, strokes });
    achou = s.find((d) => d.kind === 'escrever');
  }
  assert.ok(achou, 'deveria produzir ao menos um desafio escrever em 80 tentativas');
  assert.equal(achou.kanji, '人');
  assert.ok(achou.tracos.length >= 1);
  assert.ok(['sombra', 'faltantes'].includes(achou.modo));
});

test('sem dados de traço, kanji não vira desafio escrever', () => {
  for (let i = 0; i < 40; i++) {
    const s = buildStopSession({ novos: [v('a', '人', 'ひと', 'pessoa')], revisao: [], frases: [] }, emptyProgress(), 0, { length: 1, strokes: {} });
    assert.ok(!s.some((d) => d.kind === 'escrever'));
  }
});

const kanaItem = { id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' };

test('caractere de kana com traços pode virar desafio escrever', () => {
  const strokes = { あ: { vb: '0 0 109 109', tracos: ['M1', 'M2'] } };
  let achou = null;
  for (let i = 0; i < 80 && !achou; i++) {
    const s = buildStopSession({ novos: [kanaItem], revisao: [], frases: [] }, emptyProgress(), 0, { length: 1, strokes });
    achou = s.find((d) => d.kind === 'escrever');
  }
  assert.ok(achou, 'deveria gerar escrever para o kana');
  assert.equal(achou.kanji, 'あ');
  assert.ok(achou.tracos.length >= 1);
});

test('kana sem traços não vira desafio escrever', () => {
  for (let i = 0; i < 40; i++) {
    const s = buildStopSession({ novos: [kanaItem], revisao: [], frases: [] }, emptyProgress(), 0, { length: 1, strokes: {} });
    assert.ok(!s.some((d) => d.kind === 'escrever'));
  }
});

test('sessionPct arredonda para inteiro e trata total zero', () => {
  assert.equal(sessionPct(9, 12), 75);
  assert.equal(sessionPct(2, 3), 67);
  assert.equal(sessionPct(0, 0), 0);
});

test('selectNewItems inclui kana ainda não estudado', () => {
  const state = recordResult(emptyProgress(), 'hira-a', true, 0);
  assert.deepEqual(selectNewItems(kana, state, 10).map((k) => k.id), ['hira-i', 'hira-u', 'hira-e', 'hira-o']);
});

test('teachOptions de kana devolve romaji, com a correta incluída', () => {
  const op = teachOptions(kana[0], kana);
  assert.ok(op.includes('a'));
  assert.ok(op.length >= 2 && op.length <= 4);
  assert.ok(op.every((o) => ['a', 'i', 'u', 'e', 'o'].includes(o)));
});

test('escondeLeituraOpcao só esconde quando a pergunta é o romaji (romaji→kana)', () => {
  // romaji-kana: a pergunta é o romaji e as opções são kana; revelar o romaji
  // nas opções entregaria a resposta.
  assert.equal(escondeLeituraOpcao('romaji-kana'), true);
  // Nos demais, revelar a leitura só ajuda a ler e nunca entrega a resposta.
  assert.equal(escondeLeituraOpcao('reading'), false);
  assert.equal(escondeLeituraOpcao('pt-jp'), false);
  assert.equal(escondeLeituraOpcao('fill'), false);
  assert.equal(escondeLeituraOpcao(undefined), false);
});
