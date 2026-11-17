import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { emojiSeguro, TROCAS } from '../app/src/ui/emoji-seguro.js';

test('troca emoji que vira quadrado no Windows 10 e mantém os outros', () => {
  assert.equal(emojiSeguro('🩶'), '⚪');
  assert.equal(emojiSeguro('🪭'), '🎐');
  assert.equal(emojiSeguro('👘'), '👘');
  assert.equal(emojiSeguro(undefined), undefined);
});

test('nenhum conteúdo do app usa emoji da lista de problemáticos', () => {
  const dir = new URL('../app/content/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.startsWith('mod-'))) {
    const s = readFileSync(new URL(f, dir), 'utf8');
    for (const ruim of Object.keys(TROCAS)) assert.ok(!s.includes(ruim), `${f} usa ${ruim}`);
  }
});
