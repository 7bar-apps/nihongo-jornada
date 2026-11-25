import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoRevelado } from '../app/src/ui/feedback.js';

const agua = { kanji: '水', kana: 'みず', romaji: 'mizu', pt: 'água' };

test('vocabulário mostra kana, romaji e tradução (nível < 3)', () => {
  const html = textoRevelado(agua, { lado: 'jp-pt', nivel: 0 });
  assert.ok(html.includes('みず'));
  assert.ok(html.includes('mizu'));
  assert.ok(html.includes('água'));
});
test('nível >= 3 omite o romaji', () => {
  const html = textoRevelado(agua, { lado: 'jp-pt', nivel: 3 });
  assert.ok(html.includes('みず'));
  assert.ok(!html.includes('mizu'));
  assert.ok(html.includes('água'));
});
test('kana em romaji-kana revela o caractere', () => {
  const html = textoRevelado({ char: 'み', romaji: 'mi' }, { lado: 'romaji-kana', nivel: 0 });
  assert.ok(html.includes('み'));
  assert.ok(html.includes('rev-resposta'));
});
test('kana em kana-romaji não revela nada (a leitura seria a resposta)', () => {
  assert.equal(textoRevelado({ char: 'み', romaji: 'mi' }, { lado: 'kana-romaji', nivel: 0 }), '');
});
test('item inexistente retorna string vazia', () => {
  assert.equal(textoRevelado(null, { lado: 'jp-pt', nivel: 0 }), '');
});
