import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { razaoContraste } from '../app/src/engine/contraste.js';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../app/styles.css'), 'utf8');
// Primeiro bloco ":root { ... }" = paleta clara.
const blocoClaro = css.match(/:root\s*\{([^}]*)\}/)[1];
const tok = (bloco, nome) => (bloco.match(new RegExp('--' + nome + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];

test('texto verde (--brand-text) passa AA no fundo claro', () => {
  const r = razaoContraste(tok(blocoClaro, 'brand-text'), tok(blocoClaro, 'bg'));
  assert.ok(r >= 4.5, `contraste ${r && r.toFixed(2)} < 4.5`);
});
test('texto vermelho (--err-text) passa AA no fundo claro', () => {
  const r = razaoContraste(tok(blocoClaro, 'err-text'), tok(blocoClaro, 'bg'));
  assert.ok(r >= 4.5, `contraste ${r && r.toFixed(2)} < 4.5`);
});
