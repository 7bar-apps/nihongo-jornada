// Gera os módulos do app a partir das fontes compactas.
//
//   node scripts/gerar-modulos.mjs [pasta-fonte]     (padrão: conteudo/n4)
//
// A pasta tem um _ordem.txt (um id de fonte por linha, na ordem do tronco) e um
// <id>.txt por módulo. Escreve app/content/mod-<id>.json e encaixa os módulos no
// fim do tronco em curriculo.json (cada um requer o anterior). Depois valide com
// scripts/validate-content.mjs e regenere o catálogo de moedas.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { montarModulo } from './lib/fonte-modulo.mjs';

const pasta = process.argv[2] || 'conteudo/n4';
const ordem = readFileSync(join(pasta, '_ordem.txt'), 'utf8')
  .split(/\r?\n/).map((s) => s.replace(/#.*/, '').trim()).filter(Boolean);

const curPath = 'app/content/curriculo.json';
const curriculo = JSON.parse(readFileSync(curPath, 'utf8'));
const gerados = ordem.map((arq) => montarModulo(readFileSync(join(pasta, `${arq}.txt`), 'utf8')));
const novosIds = new Set(gerados.map((g) => g.curriculo.id));

// Remove versões anteriores destes módulos e encadeia a partir do último do tronco.
curriculo.modulos = curriculo.modulos.filter((m) => !novosIds.has(m.id));
let anterior = [...curriculo.modulos].reverse().find((m) => m.tipo === 'tronco').id;
for (const { modulo, curriculo: entrada } of gerados) {
  writeFileSync(join('app/content', entrada.arquivo), JSON.stringify(modulo, null, 2) + '\n');
  curriculo.modulos.push({ ...entrada, requer: anterior });
  anterior = entrada.id;
  console.log(`${entrada.arquivo}: ${modulo.vocab.length} itens, ${modulo.frases.length} frases`);
}
writeFileSync(curPath, JSON.stringify(curriculo, null, 2) + '\n');
