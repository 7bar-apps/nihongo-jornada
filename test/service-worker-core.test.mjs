import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP = join(__dirname, '..', 'app');

// Extrai a lista CORE do service worker sem executá-lo (ele usa 'self').
function lerCore() {
  const src = readFileSync(join(APP, 'service-worker.js'), 'utf8');
  const m = src.match(/const CORE = \[([\s\S]*?)\];/);
  assert.ok(m, 'não encontrei a lista CORE no service-worker.js');
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}

// REGRESSÃO: o CORE pré-carrega arquivos com cache.addAll(), que é atômico —
// um único 404 faz a instalação do SW falhar e prende o usuário na versão
// antiga em cache. Todo caminho do CORE tem de existir no diretório app/.
test('service worker: todo arquivo do CORE existe em app/', () => {
  const faltando = [];
  for (const rel of lerCore()) {
    if (rel === './') {
      if (!existsSync(join(APP, 'index.html'))) faltando.push(rel);
      continue;
    }
    const caminho = join(APP, rel.replace(/^\.\//, ''));
    if (!existsSync(caminho)) faltando.push(rel);
  }
  assert.deepEqual(faltando, [], `arquivos do CORE que não existem: ${faltando.join(', ')}`);
});
