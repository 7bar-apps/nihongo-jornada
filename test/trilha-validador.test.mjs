import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from '../scripts/validate-content.mjs';
import { montarModulo } from '../scripts/lib/fonte-modulo.mjs';

const TOFUGU = 'https://www.tofugu.com/japanese-grammar/desu/';
const kanjiItem = (id, k) => ({ id, kanji: k, kana: 'ひと', pt: 'x', onyomi: ['ジン'], kunyomi: [] });
const palavra = (id) => ({ id, kana: 'ねこ', pt: 'gato' });
function bundle({ kanjiPorAula = [['人']], nivel = 'N5', link = TOFUGU, alvo = { N5: ['人'], N4: [] }, strokes } = {}) {
  const vocab = [];
  const licoes = [0, 1, 2].map((i) => {
    const ks = kanjiPorAula[i] || [];
    const ids = ks.map((k, j) => { const it = kanjiItem(`k${i}${j}`, k); vocab.push(it); return it.id; });
    vocab.push(palavra(`p${i}`));
    return { id: `m-${i + 1}`, titulo: 't', vocab: [...ids, `p${i}`], frases: [], kanji: ks };
  });
  const st = strokes || Object.fromEntries(kanjiPorAula.flat().map((k) => [k, { vb: '', tracos: ['M'] }]));
  return {
    curriculo: { modulos: [{ id: 'm', titulo: 'M', tipo: 'tronco', cenario: 'vila', arquivo: 'mod-m.json' }] },
    modulos: { m: { id: 'm', nivel, licoes, vocab, frases: [], gramatica: { titulo: 'g', explicacao_pt: 'e', link } } },
    kana: [], strokes: st, kanjiAlvo: alvo,
  };
}
const erros = (b, o) => validateContent(b, o).errors.join('\n');

test('trilha válida passa', () => assert.equal(erros(bundle()), ''));
test('N5: mais de 2 kanji numa aula é recusado', () => assert.match(erros(bundle({ kanjiPorAula: [['人', '日', '月']], alvo: { N5: ['人', '日', '月'], N4: [] } })), /mais de 2 kanji novos/));
test('N4: até 3 passa, 4 é recusado', () => {
  assert.equal(erros(bundle({ nivel: 'N4', kanjiPorAula: [['人', '日', '月']], alvo: { N5: [], N4: ['人', '日', '月'] } })), '');
  assert.match(erros(bundle({ nivel: 'N4', kanjiPorAula: [['人', '日', '月', '山']], alvo: { N5: [], N4: ['人', '日', '月', '山'] } })), /mais de 3 kanji novos/);
});
test('N5 ensinando kanji fora da meta N5 é recusado', () => assert.match(erros(bundle({ kanjiPorAula: [['猫']], alvo: { N5: ['人'], N4: ['猫'] } })), /fora da meta N5/));
test('kanji da meta nunca ensinado é recusado (menos em modo parcial)', () => {
  const b = bundle({ alvo: { N5: ['人', '日'], N4: [] } });
  assert.match(erros(b), /kanji 日 da meta N5 nunca é ensinado/);
  assert.doesNotMatch(erros(b, { parcial: true }), /nunca é ensinado/);
});
test('kanji sem traços é recusado', () => assert.match(erros(bundle({ strokes: {} })), /sem traços/));
test('módulo da trilha sem link do Tofugu é recusado', () => assert.match(erros(bundle({ link: 'https://example.com' })), /Tofugu/));

test('gerador: tofugu, cena, nivel e kanji da aula', () => {
  const { modulo } = montarModulo(`id: m\ntitulo: M\nprefixo: m\nnivel: N5\ntofugu: ${TOFUGU}\ncena: Você chega à escola.\ngramatica: です | Explicação.\n## Um\n人|ひと|pessoa|ジン,ニン|ひと\n日|ひ|sol / dia|ニチ|ひ\nねこ|ねこ|gato\n## Dois\nいぬ|いぬ|cão\n## Três\nとり|とり|pássaro\n`);
  assert.deepEqual(modulo.licoes[0].kanji, ['人', '日']);
  assert.deepEqual(modulo.licoes[1].kanji, []);
  assert.equal(modulo.gramatica.link, TOFUGU);
  assert.equal(modulo.cena, 'Você chega à escola.');
  assert.equal(modulo.nivel, 'N5');
});
