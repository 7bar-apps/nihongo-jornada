import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from '../scripts/validate-content.mjs';

// Bundle mínimo válido: um módulo de kana e um módulo temático que depende dele.
function validBundle() {
  const vocab = ['a', 'b', 'c'].map((s) => ({ id: `ap-${s}`, kanji: '人', kana: 'ひと', pt: `pessoa ${s}` }));
  return {
    curriculo: {
      modulos: [
        { id: 'hiragana', titulo: 'Hiragana', tipo: 'tronco', cenario: 'vila', arquivo: 'mod-hiragana.json' },
        { id: 'apresentacoes', titulo: 'Apresentações', tipo: 'tronco', requer: 'hiragana', cenario: 'vila', arquivo: 'mod-apresentacoes.json' },
      ],
    },
    modulos: {
      hiragana: {
        id: 'hiragana', fonte: 'kana', tipoKana: 'hiragana',
        licoes: [
          { id: 'hiragana-1', titulo: 'Vogais', grupos: ['vogais'] },
          { id: 'hiragana-2', titulo: 'K', grupos: ['k'] },
          { id: 'hiragana-3', titulo: 'S', grupos: ['s'] },
        ],
      },
      apresentacoes: {
        id: 'apresentacoes',
        gramatica: { titulo: 'は e です', explicacao_pt: '...', exemplos: ['ap-f1'] },
        licoes: [
          { id: 'apresentacoes-1', titulo: 'L1', vocab: ['ap-a'], frases: ['ap-f1'] },
          { id: 'apresentacoes-2', titulo: 'L2', vocab: ['ap-b'], frases: [] },
          { id: 'apresentacoes-3', titulo: 'L3', vocab: ['ap-c'], frases: [] },
        ],
        vocab,
        frases: [
          { id: 'ap-f1', template: '私は{0}です。', furigana: 'わたしは{0}です。', resposta: '学生', opcoes: ['学生', '先生'], pt: 'Eu sou estudante.' },
        ],
      },
    },
    kana: [
      { id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'hira-ka', char: 'か', romaji: 'ka', tipo: 'hiragana', grupo: 'k' },
      { id: 'hira-sa', char: 'さ', romaji: 'sa', tipo: 'hiragana', grupo: 's' },
    ],
  };
}

const erros = (b) => validateContent(b).errors.join(' | ');

test('aceita bundle válido', () => {
  const r = validateContent(validBundle());
  assert.equal(r.ok, true, erros(validBundle()));
});

test('rejeita requer inexistente, citando o id', () => {
  const b = validBundle();
  b.curriculo.modulos[1].requer = 'fantasma';
  assert.match(erros(b), /fantasma/);
});

test('rejeita ciclo em requer', () => {
  const b = validBundle();
  b.curriculo.modulos[0].requer = 'apresentacoes';
  assert.match(erros(b), /ciclo/i);
});

test('rejeita lição que cita vocab fora do módulo', () => {
  const b = validBundle();
  b.modulos.apresentacoes.licoes[0].vocab = ['outro-id'];
  assert.match(erros(b), /outro-id/);
});

test('rejeita módulo temático com menos de 3 lições', () => {
  const b = validBundle();
  b.modulos.apresentacoes.licoes.pop();
  assert.match(erros(b), /3 a 12 lições/);
});

test('rejeita resposta fora de opcoes', () => {
  const b = validBundle();
  b.modulos.apresentacoes.frases[0].resposta = '医者';
  assert.match(erros(b), /opcoes/);
});

test('rejeita kana fora do silabário no vocabulário', () => {
  const b = validBundle();
  b.modulos.apresentacoes.vocab[0].kana = '人';
  assert.match(erros(b), /kana/i);
});

test('rejeita id duplicado entre módulos', () => {
  const b = validBundle();
  b.modulos.apresentacoes.vocab[1].id = 'ap-a';
  assert.match(erros(b), /duplicado.*ap-a/);
});

test('rejeita lição de kana com grupo inexistente', () => {
  const b = validBundle();
  b.modulos.hiragana.licoes[0].grupos = ['zzz'];
  assert.match(erros(b), /zzz/);
});

test('rejeita módulo do currículo sem arquivo carregado', () => {
  const b = validBundle();
  delete b.modulos.apresentacoes;
  assert.match(erros(b), /apresentacoes/);
});

test('rejeita frase que usa vocabulário de módulo que não é pré-requisito', () => {
  const b = validBundle();
  b.modulos.apresentacoes.frases[0].usa = ['id-de-outro-lugar'];
  assert.match(erros(b), /id-de-outro-lugar/);
});

// --- Cobertura de traços (só para o módulo kanji-n5) ---
function kanjiN5Bundle(strokes) {
  const kanjis = ['日', '月', '水'];
  const vocab = ['hi', 'tsuki', 'mizu'].map((s, i) => ({ id: `kn5-${s}`, kanji: kanjis[i], kana: 'ひ', pt: s }));
  return {
    curriculo: { modulos: [{ id: 'kanji-n5', titulo: 'Kanji N5', tipo: 'tronco', cenario: 'dojo', arquivo: 'mod-kanji-n5.json' }] },
    modulos: {
      'kanji-n5': {
        id: 'kanji-n5',
        licoes: [
          { id: 'kanji-n5-1', titulo: 'L1', vocab: ['kn5-hi'], frases: [] },
          { id: 'kanji-n5-2', titulo: 'L2', vocab: ['kn5-tsuki'], frases: [] },
          { id: 'kanji-n5-3', titulo: 'L3', vocab: ['kn5-mizu'], frases: [] },
        ],
        vocab, frases: [],
      },
    },
    kana: [],
    strokes,
  };
}

test('kanji-n5: aceita quando todos os kanji têm traços', () => {
  const b = kanjiN5Bundle({ 日: { vb: '', tracos: ['M'] }, 月: { vb: '', tracos: ['M'] }, 水: { vb: '', tracos: ['M'] } });
  assert.equal(validateContent(b).ok, true, erros(b));
});

test('item de kanji (com onyomi) sem traços é recusado', () => {
  const b = kanjiN5Bundle({ 日: { vb: '', tracos: ['M'] }, 月: { vb: '', tracos: ['M'] } }); // falta 水
  for (const v of b.modulos['kanji-n5'].vocab) v.onyomi = ['オン']; // itens de kanji têm on'yomi
  assert.match(erros(b), /水|traço/i);
});

test('regra de traços só vale para kanji-n5', () => {
  const b = validBundle(); // apresentacoes tem kanji 人, mas não exige strokes
  assert.equal(validateContent(b).ok, true, erros(b));
});

// --- Progressão das palavras de kana ---
function kanaWordsBundle(palavraKana) {
  return {
    curriculo: { modulos: [{ id: 'hiragana', titulo: 'H', tipo: 'tronco', cenario: 'vila', arquivo: 'mod-hiragana.json' }] },
    modulos: {
      hiragana: {
        id: 'hiragana', fonte: 'kana', tipoKana: 'hiragana',
        licoes: [
          { id: 'hiragana-1', titulo: 'Vogais', grupos: ['vogais'], palavras: ['w-x'] },
          { id: 'hiragana-2', titulo: 'K', grupos: ['k'], palavras: [] },
          { id: 'hiragana-3', titulo: 'S', grupos: ['s'], palavras: [] },
        ],
        vocab: [{ id: 'w-x', kana: palavraKana, romaji: 'x', pt: 'palavra' }],
      },
    },
    kana: [
      { id: 'hira-a', char: 'あ', romaji: 'a', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'hira-o', char: 'お', romaji: 'o', tipo: 'hiragana', grupo: 'vogais' },
      { id: 'hira-ka', char: 'か', romaji: 'ka', tipo: 'hiragana', grupo: 'k' },
      { id: 'hira-sa', char: 'さ', romaji: 'sa', tipo: 'hiragana', grupo: 's' },
    ],
  };
}

test('kana: palavra da lição 1 com kana da lição 1 é aceita', () => {
  const b = kanaWordsBundle('あお'); // あ, お (vogais) na lição de vogais
  assert.equal(validateContent(b).ok, true, erros(b));
});

test('kana: palavra da lição 1 usando kana de lição posterior é recusada', () => {
  const b = kanaWordsBundle('かお'); // か é do grupo k (lição 2), mas está na lição 1
  assert.match(erros(b), /か|ensinado/);
});

test('N3: link de gramática pode não ser do Tofugu', () => {
  const b = validBundle();
  b.modulos.apresentacoes.nivel = 'N3';
  b.modulos.apresentacoes.gramatica.link = 'https://example.com/n3';
  assert.doesNotMatch(erros(b), /Tofugu/);
});
test('N4: link de gramática fora do Tofugu é recusado', () => {
  const b = validBundle();
  b.modulos.apresentacoes.nivel = 'N4';
  b.modulos.apresentacoes.gramatica.link = 'https://example.com/x';
  assert.match(erros(b), /Tofugu/);
});
test('montar com blocos vazio é recusado', () => {
  const b = validBundle();
  b.modulos.apresentacoes.licoes[0].montar = [{ id: 'm1', direcao: 'pt-jp', prompt: 'x', blocos: [], extras: [] }];
  assert.match(erros(b), /m1/);
});
test('leitura com resposta fora das opcoes e recusada', () => {
  const b = validBundle();
  b.modulos.apresentacoes.licoes[0].leitura = [{ id: 'l1', texto: 't', furigana: 't', perguntas: [{ pergunta: 'p', resposta: 'x', opcoes: ['a', 'b'] }] }];
  assert.match(erros(b), /l1/);
});
