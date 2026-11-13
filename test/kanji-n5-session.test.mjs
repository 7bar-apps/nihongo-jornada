// Garante que o módulo kanji-n5 real monta sessões jogáveis: toda parada
// (as 3 lições e o Desafio) gera ao menos um desafio, e todo desafio de
// múltipla escolha tem pelo menos 2 opções (session-builder descarta mcq
// com menos — um módulo pequeno demais deixaria a parada vazia).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { indexContent } from '../app/src/content.js';
import { buildStopSession } from '../app/src/engine/session-builder.js';

const aqui = dirname(fileURLToPath(import.meta.url));
const mod = JSON.parse(readFileSync(join(aqui, '../app/content/mod-kanji-n5.json'), 'utf8'));

const c = indexContent({
  curriculo: { modulos: [{ id: 'kanji-n5', titulo: 'Kanji N5', tipo: 'tronco' }] },
  modulos: { 'kanji-n5': mod },
  kana: [],
});

const paradas = [
  { id: 'kanji-n5-1', moduloId: 'kanji-n5', tipo: 'licao', indice: 0 },
  { id: 'kanji-n5-2', moduloId: 'kanji-n5', tipo: 'licao', indice: 1 },
  { id: 'kanji-n5-3', moduloId: 'kanji-n5', tipo: 'licao', indice: 2 },
  { id: 'kanji-n5-desafio', moduloId: 'kanji-n5', tipo: 'desafio', indice: 3 },
];

for (const p of paradas) {
  test(`parada ${p.id}: sessão jogável com opções válidas`, () => {
    const sessao = buildStopSession(c.stopItems(p), { cards: {} }, Date.now());
    assert.ok(sessao.length > 0, `parada ${p.id} gerou sessão vazia`);
    for (const desafio of sessao) {
      if (Array.isArray(desafio.opcoes)) {
        assert.ok(desafio.opcoes.length >= 2, `desafio de ${p.id} com menos de 2 opções`);
        assert.ok(desafio.opcoes.includes(desafio.resposta), `resposta fora das opções em ${p.id}`);
      }
    }
  });
}
