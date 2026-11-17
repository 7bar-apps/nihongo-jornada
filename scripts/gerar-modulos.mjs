// Gera os módulos do app a partir das fontes compactas.
//
//   node scripts/gerar-modulos.mjs [pasta-fonte]     (padrão: conteudo/trilha)
//
// A pasta tem um _ordem.txt (um id de fonte por linha) e um <id>.txt por
// módulo. Escreve app/content/mod-<id>.json. No curriculo.json, um módulo que
// já existe é atualizado NO MESMO LUGAR (mantém posição, tipo, requer, lado e
// cenário); um módulo novo entra no fim do tronco, requerendo o anterior.
// Depois valide com scripts/validate-content.mjs e regenere o catálogo de moedas.
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { montarModulo } from './lib/fonte-modulo.mjs';

const pasta = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'conteudo/trilha';
// --substituir: remove do currículo tudo o que não é kana (e apaga os arquivos)
// antes de encaixar os módulos da fonte em sequência após o katakana.
const substituir = process.argv.includes('--substituir');
const ordem = readFileSync(join(pasta, '_ordem.txt'), 'utf8')
  .split(/\r?\n/).map((s) => s.replace(/#.*/, '').trim()).filter(Boolean);

const curPath = 'app/content/curriculo.json';
const curriculo = JSON.parse(readFileSync(curPath, 'utf8'));
if (substituir) {
  const ehKana = (m) => {
    try { return JSON.parse(readFileSync(join('app/content', m.arquivo), 'utf8')).fonte === 'kana'; } catch { return false; }
  };
  for (const m of curriculo.modulos.filter((x) => !ehKana(x))) {
    const arq = join('app/content', m.arquivo);
    if (existsSync(arq)) unlinkSync(arq);
  }
  curriculo.modulos = curriculo.modulos.filter(ehKana);
}

for (const arq of ordem) {
  const { modulo, curriculo: entrada } = montarModulo(readFileSync(join(pasta, `${arq}.txt`), 'utf8'));
  writeFileSync(join('app/content', entrada.arquivo), JSON.stringify(modulo, null, 2) + '\n');
  const i = curriculo.modulos.findIndex((m) => m.id === entrada.id);
  if (i >= 0) {
    const velho = curriculo.modulos[i];
    curriculo.modulos[i] = { ...velho, titulo: entrada.titulo, tema: entrada.tema || velho.tema, arquivo: entrada.arquivo };
  } else {
    const anterior = [...curriculo.modulos].reverse().find((m) => m.tipo === 'tronco');
    curriculo.modulos.push({ ...entrada, requer: anterior.id });
  }
  console.log(`${entrada.arquivo}: ${modulo.licoes.length} lições, ${modulo.vocab.length} itens, ${modulo.frases.length} frases`);
}
writeFileSync(curPath, JSON.stringify(curriculo, null, 2) + '\n');
