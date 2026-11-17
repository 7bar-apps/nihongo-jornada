// Toda parada da trilha real monta sessão jogável em todos os níveis (0 = 1ª
// vez … 3), já com a escrita filtrada pelo portão de kanji: nunca vazia, e
// toda múltipla escolha tem ≥ 2 opções com a resposta entre elas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { indexContent } from '../app/src/content.js';
import { listStops } from '../app/src/engine/journey.js';
import { buildStopSession } from '../app/src/engine/session-builder.js';
import { aplicarEscrita, kanjiDe } from '../app/src/engine/kanji-gate.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '../app/content');
const ler = (n) => JSON.parse(readFileSync(join(dir, n), 'utf8'));
const curriculo = ler('curriculo.json');
const modulos = Object.fromEntries(curriculo.modulos.map((m) => [m.id, ler(m.arquivo)]));
const c = indexContent({ curriculo, modulos, kana: ler('kana.json') });
const trilha = listStops(curriculo, modulos).filter((s) => modulos[s.moduloId].nivel);

test('a trilha tem paradas', () => assert.ok(trilha.length > 0));

for (const stop of trilha) {
  test(`parada ${stop.id}: jogável nos níveis 0–3 e sem kanji não ensinado`, () => {
    const brutos = c.stopItems(stop);
    const itens = aplicarEscrita(brutos, brutos.permitidos);
    for (const nivel of [0, 1, 2, 3]) {
      const sessao = buildStopSession(itens, { cards: {} }, Date.now(), { nivel });
      assert.ok(sessao.length > 0, `nível ${nivel}: sessão vazia`);
      for (const d of sessao) {
        if (Array.isArray(d.opcoes)) {
          assert.ok(d.opcoes.length >= 2, `nível ${nivel}: menos de 2 opções`);
          assert.ok(d.opcoes.includes(d.resposta), `nível ${nivel}: resposta fora das opções`);
        }
        for (const txt of [d.prompt, d.resposta, d.template, d.furigana, d.frente, ...(d.opcoes || [])]) {
          for (const k of kanjiDe(String(txt || ''))) assert.ok(brutos.permitidos.has(k), `kanji ${k} não ensinado em "${txt}"`);
        }
      }
    }
  });
}

test('texto de gramática: todo kanji vem com leitura 漢（よみ）', () => {
  for (const [id, m] of Object.entries(modulos)) {
    const g = (m.gramatica || {}).explicacao_pt || '';
    const crus = g.replace(/[一-鿿々]+（[^）]*）/g, '').match(/[一-鿿々]/g);
    assert.equal(crus, null, `${id}: kanji sem leitura no texto de gramática: ${crus}`);
  }
});
