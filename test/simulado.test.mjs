import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { indexContent } from '../app/src/content.js';
import { montarSimulado, corrigirSimulado, FORMATO, opcoesLeitura } from '../app/src/engine/simulado.js';
import { kanjiDe } from '../app/src/engine/kanji-gate.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '../app/content');
const ler = (n) => JSON.parse(readFileSync(join(dir, n), 'utf8'));
const curriculo = ler('curriculo.json');
const modulos = Object.fromEntries(curriculo.modulos.map((m) => [m.id, ler(m.arquivo)]));
const content = indexContent({ curriculo, modulos, kana: ler('kana.json') });
const semente = (n) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
const kanjiDoNivel = (niveis) => new Set(Object.values(modulos).filter((m) => niveis.includes(m.nivel)).flatMap((m) => m.licoes.flatMap((l) => l.kanji || [])));

for (const nivel of ['N5', 'N4']) {
  test(`${nivel}: quantidade por seção, 4 alternativas distintas e resposta entre elas`, () => {
    const s = montarSimulado(content, nivel, semente(7));
    for (const [sec, n] of Object.entries(FORMATO[nivel].secoes)) {
      assert.equal(s.questoes.filter((q) => q.secao === sec).length, n, sec);
    }
    for (const q of s.questoes) {
      assert.equal(q.opcoes.length, 4, `${q.secao}/${q.tipo}`);
      assert.equal(new Set(q.opcoes).size, 4, `${q.secao}/${q.tipo} repetida: ${q.opcoes}`);
      assert.ok(q.opcoes.includes(q.resposta), `${q.secao}/${q.tipo}`);
    }
    assert.equal(s.minutos, FORMATO[nivel].minutos);
  });

  test(`${nivel}: só aparecem kanji ensinados até o nível`, () => {
    const ok = kanjiDoNivel(nivel === 'N5' ? ['N5'] : ['N5', 'N4']);
    for (let k = 1; k <= 5; k++) {
      for (const q of montarSimulado(content, nivel, semente(k)).questoes) {
        for (const t of [q.prompt, ...q.opcoes]) for (const ch of kanjiDe(String(t || ''))) assert.ok(ok.has(ch), `${ch} em "${t}" (${q.secao}/${q.tipo})`);
      }
    }
  });
}

test('opcoesLeitura revela kanji→hiragana, mas nunca na questão de escrita', () => {
  const leituras = { 日本: 'にほん', 学校: 'がっこう' };
  // lacuna/significado etc.: opções em kanji revelam a leitura; kana/particulas ficam de fora.
  assert.deepEqual(opcoesLeitura('lacuna', ['日本', 'する', '学校'], leituras), { 日本: 'にほん', 学校: 'がっこう' });
  // escrita: a pergunta é a leitura (kana) e as opções são kanji → revelar entregaria a resposta.
  assert.deepEqual(opcoesLeitura('escrita', ['日本', '学校'], leituras), {});
  // leitura: opções já são kana (o romaji sai sozinho na UI) → mapa vazio.
  assert.deepEqual(opcoesLeitura('leitura', ['にほん', 'がっこう'], leituras), {});
});

for (const nivel of ['N5', 'N4']) {
  test(`${nivel}: cada questão traz opcoesLeitura e a de escrita não revela nada`, () => {
    const s = montarSimulado(content, nivel, semente(7));
    for (const q of s.questoes) {
      assert.ok(q.opcoesLeitura && typeof q.opcoesLeitura === 'object', `${q.secao}/${q.tipo}`);
      // Nenhuma leitura pode ser igual à própria opção (não "revelar" o óbvio).
      for (const [op, ler] of Object.entries(q.opcoesLeitura)) assert.notEqual(ler, op);
    }
    for (const q of s.questoes.filter((x) => x.tipo === 'escrita')) {
      assert.deepEqual(q.opcoesLeitura, {}, 'escrita não pode revelar a leitura das opções');
    }
  });
}

test('mesma semente → mesma prova; outra semente → outra prova', () => {
  const a = montarSimulado(content, 'N5', semente(3)), b = montarSimulado(content, 'N5', semente(3)), c = montarSimulado(content, 'N5', semente(4));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.questoes.map((q) => q.prompt), c.questoes.map((q) => q.prompt));
});

test('corrigir: nota no estilo JLPT e aprovação com mínimos por bloco', () => {
  const s = montarSimulado(content, 'N5', semente(9));
  const tudoCerto = corrigirSimulado(s, s.questoes.map((q) => q.resposta));
  assert.deepEqual([tudoCerto.conhecimento, tudoCerto.escuta, tudoCerto.total, tudoCerto.aprovado], [120, 60, 180, true]);
  const semEscuta = corrigirSimulado(s, s.questoes.map((q) => (q.secao === 'escuta' ? null : q.resposta)));
  assert.equal(semEscuta.escuta, 0);
  assert.equal(semEscuta.total, 120);
  assert.equal(semEscuta.aprovado, false); // escuta abaixo do mínimo (19)
  const nada = corrigirSimulado(s, []);
  assert.deepEqual([nada.total, nada.aprovado], [0, false]);
  assert.equal(tudoCerto.secoes.vocabulario[0], FORMATO.N5.secoes.vocabulario);
});
