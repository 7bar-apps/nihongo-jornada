import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { montarModulo } from '../scripts/lib/fonte-modulo.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

test('regenerar n5-01 reproduz o JSON committado (snapshot: montar/leitura não se perdem)', () => {
  const src = readFileSync(join(raiz, 'conteudo/trilha/n5-01-saudacoes.txt'), 'utf8');
  const committed = JSON.parse(readFileSync(join(raiz, 'app/content/mod-n5-01-saudacoes.json'), 'utf8'));
  assert.deepEqual(montarModulo(src).modulo, committed);
});

const fonte = `id: demo
titulo: Demo
prefixo: dm
nivel: N5

## Lição um
こんにちは|こんにちは|olá|👋
さようなら|さようなら|tchau|👋
montar: pt-jp | Olá, professor. | こんにちは/せんせい | さようなら/おはよう
leitura: これはねこです。 | これはねこです。
q: O que é? | gato | gato/cão
q: Cor? | preto | preto/branco
`;

test('fonte compacta gera montar e leitura na lição, com ids determinísticos', () => {
  const { modulo } = montarModulo(fonte);
  const l = modulo.licoes[0];
  assert.equal(l.montar.length, 1);
  assert.equal(l.montar[0].direcao, 'pt-jp');
  assert.deepEqual(l.montar[0].blocos, ['こんにちは', 'せんせい']);
  assert.deepEqual(l.montar[0].extras, ['さようなら', 'おはよう']);
  assert.equal(l.montar[0].id, 'demo-1-m1');

  assert.equal(l.leitura.length, 1);
  assert.equal(l.leitura[0].texto, 'これはねこです。');
  assert.equal(l.leitura[0].perguntas.length, 2);
  assert.deepEqual(l.leitura[0].perguntas[0].opcoes, ['gato', 'cão']);
  assert.equal(l.leitura[0].id, 'demo-1-l1');
});

test('módulo sem montar/leitura não ganha esses campos', () => {
  const { modulo } = montarModulo('id: x\ntitulo: X\nprefixo: x\n\n## Um\nねこ|ねこ|gato|🐱\n');
  assert.ok(!('montar' in modulo.licoes[0]));
  assert.ok(!('leitura' in modulo.licoes[0]));
});
