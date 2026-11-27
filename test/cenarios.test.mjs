import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { cenarioDoModulo, curriculoComCenarios, ROTULO_NIVEL } from '../app/src/engine/cenarios.js';
import { layoutMap } from '../app/src/engine/map-layout.js';
import { listStops } from '../app/src/engine/journey.js';
import { sceneryPlan } from '../app/src/ui/scenery.js';

test('cenário pelo nível: kana na vila, N5 interior, N4 cidade, N3 montanha, N2 costa, N1 Kyoto', () => {
  assert.equal(cenarioDoModulo({ fonte: 'kana' }), 'vila');
  assert.equal(cenarioDoModulo({ nivel: 'N5' }), 'interior');
  assert.equal(cenarioDoModulo({ nivel: 'N4' }), 'cidade');
  assert.equal(cenarioDoModulo({ nivel: 'N3' }), 'montanha');
  assert.equal(cenarioDoModulo({ nivel: 'N2' }), 'costa');
  assert.equal(cenarioDoModulo({ nivel: 'N1' }), 'kyoto');
  assert.match(ROTULO_NIVEL.N4, /N4/);
});

test('mapa real: faixas (vila, interior N5, cidade N4, montanha N3) na ordem do caminho', () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../app/content');
  const ler = (n) => JSON.parse(readFileSync(join(dir, n), 'utf8'));
  const cur = ler('curriculo.json');
  const mods = Object.fromEntries(cur.modulos.map((m) => [m.id, ler(m.arquivo)]));
  const c2 = curriculoComCenarios(cur, mods);
  const mapa = layoutMap(c2, listStops(c2, mods));
  assert.deepEqual(mapa.faixas.map((f) => [f.cenario, f.nivel || null]), [['vila', null], ['interior', 'N5'], ['cidade', 'N4'], ['montanha', 'N3'], ['costa', 'N2'], ['kyoto', 'N1']]);
  const cidade = sceneryPlan(mapa.faixas, mapa.nodes, mapa.width).filter((p) => p.grande);
  assert.ok(cidade.some((p) => p.peca === 'predio'), 'a cidade tem prédios');
});

test('mapa real: nenhuma bolinha lateral fica em cima do nome do módulo', () => {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../app/content');
  const ler = (n) => JSON.parse(readFileSync(join(dir, n), 'utf8'));
  const cur = ler('curriculo.json');
  const mods = Object.fromEntries(cur.modulos.map((m) => [m.id, ler(m.arquivo)]));
  const stops = listStops(cur, mods);
  const mapa = layoutMap(cur, stops);
  const lateral = new Set(stops.filter((s) => s.lateral).map((s) => s.id));
  const titulo = Object.fromEntries(cur.modulos.map((m) => [m.id, m.titulo]));
  for (const r of mapa.rotulos.filter((x) => x.lado === 'topo')) {
    // caixa do texto (≈ 8 px por letra, 14 px de altura, base em y-36), com folga
    const meia = (titulo[r.moduloId].length * 8) / 2 + 6;
    const caixa = { x0: r.x - meia, x1: r.x + meia, y0: r.y - 36 - 16, y1: r.y - 36 + 6 };
    for (const n of mapa.nodes.filter((x) => lateral.has(x.stopId))) {
      const raio = 22; // bolinha lateral + halo
      const dentro = n.x + raio > caixa.x0 && n.x - raio < caixa.x1 && n.y + raio > caixa.y0 && n.y - raio < caixa.y1;
      assert.ok(!dentro, `${n.stopId} em cima do rótulo de ${r.moduloId}`);
    }
  }
});
