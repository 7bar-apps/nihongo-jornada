// Gera supabase/catalogo-paradas.sql a partir do currículo: a lista de paradas
// que a função recompensar() aceita. Rodar sempre que o currículo mudar e
// colar o resultado no SQL Editor do Supabase.
//
//   node scripts/gen-catalogo-sql.mjs [pasta-do-conteudo]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { listStops } from '../app/src/engine/journey.js';
import { catalogoParadas } from '../app/src/engine/recompensa.js';

const dir = process.argv[2] || 'app/content';
const ler = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));

const curriculo = ler('curriculo.json');
const modulos = Object.fromEntries(curriculo.modulos.map((m) => [m.id, ler(m.arquivo)]));
const linhas = catalogoParadas(listStops(curriculo, modulos));

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const valores = linhas.map((l) => `  (${q(l.id)}, ${q(l.modulo)}, ${q(l.tipo)})`).join(',\n');

const sql = `-- GERADO por scripts/gen-catalogo-sql.mjs — não editar à mão.
-- Paradas do currículo que valem moedas (${linhas.length} paradas).
begin;
delete from public.catalogo_paradas;
insert into public.catalogo_paradas (id, modulo, tipo) values
${valores};
commit;
`;

writeFileSync('supabase/catalogo-paradas.sql', sql);
console.log(`supabase/catalogo-paradas.sql: ${linhas.length} paradas`);
