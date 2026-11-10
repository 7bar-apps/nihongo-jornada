// Validador de conteúdo — lógica pura, sem dependências.
// Recebe um "bundle" já carregado e devolve { ok, errors }.
//
//   bundle = {
//     index:   { aulas: [{ id, titulo, tipos }] },
//     aulas:   { "<id>": { id, titulo, vocab:[], frases:[], gramatica:[] } },
//     kana:    [{ id, char, romaji, tipo, grupo }],
//     numeros: [{ id, valor, kana, romaji }],
//   }

// Hiragana (U+3040–309F) + Katakana (U+30A0–30FF, inclui ー prolongado e ・).
// Permite também espaço, que aparece em leituras compostas.
const KANA_RE = /^[぀-ヿ\s]+$/;

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

export function validateContent(bundle) {
  const errors = [];
  const seenIds = new Set();

  const registerId = (id, origem) => {
    if (!isNonEmptyString(id)) {
      errors.push(`${origem}: item sem "id"`);
      return;
    }
    if (seenIds.has(id)) {
      errors.push(`id duplicado: "${id}" (em ${origem})`);
    }
    seenIds.add(id);
  };

  const aulas = bundle.aulas || {};

  // 1ª passada: registra todos os ids (vocab, frases, gramática, kana, números)
  // para poder checar referências cruzadas depois.
  for (const [aulaId, aula] of Object.entries(aulas)) {
    for (const v of aula.vocab || []) registerId(v.id, `${aulaId}.vocab`);
    for (const f of aula.frases || []) registerId(f.id, `${aulaId}.frases`);
    for (const g of aula.gramatica || []) registerId(g.id, `${aulaId}.gramatica`);
  }
  for (const k of bundle.kana || []) registerId(k.id, 'kana');
  for (const n of bundle.numeros || []) registerId(n.id, 'numeros');

  // 2ª passada: valida cada tipo.
  for (const [aulaId, aula] of Object.entries(aulas)) {
    for (const v of aula.vocab || []) {
      const ctx = `vocab "${v.id}"`;
      if (!isNonEmptyString(v.kana)) errors.push(`${ctx}: "kana" obrigatório`);
      else if (!KANA_RE.test(v.kana)) errors.push(`${ctx}: "kana" contém caractere fora do silabário: "${v.kana}"`);
      if (!isNonEmptyString(v.pt)) errors.push(`${ctx}: "pt" obrigatório`);
      if (typeof v.aula !== 'number') errors.push(`${ctx}: "aula" deve ser número`);
    }

    for (const f of aula.frases || []) {
      const ctx = `frase "${f.id}"`;
      const temLacuna = typeof f.template === 'string' && f.template.includes('{0}');
      if (temLacuna && !isNonEmptyString(f.resposta)) {
        errors.push(`${ctx}: template tem lacuna {0} mas falta "resposta"`);
      }
      if (Array.isArray(f.opcoes)) {
        if (!f.opcoes.includes(f.resposta)) {
          errors.push(`${ctx}: "resposta" (${f.resposta}) não está em "opcoes"`);
        }
      }
    }

    for (const g of aula.gramatica || []) {
      const ctx = `gramatica "${g.id}"`;
      for (const ref of g.exemplos || []) {
        if (!seenIds.has(ref)) {
          errors.push(`${ctx}: referencia id inexistente "${ref}"`);
        }
      }
    }
  }

  for (const k of bundle.kana || []) {
    const ctx = `kana "${k.id}"`;
    if (!isNonEmptyString(k.char) || !KANA_RE.test(k.char)) {
      errors.push(`${ctx}: "char" não é kana válido`);
    }
    if (!isNonEmptyString(k.romaji)) errors.push(`${ctx}: "romaji" obrigatório`);
    if (k.tipo !== 'hiragana' && k.tipo !== 'katakana') {
      errors.push(`${ctx}: "tipo" deve ser hiragana ou katakana`);
    }
  }

  for (const n of bundle.numeros || []) {
    const ctx = `numero "${n.id}"`;
    if (typeof n.valor !== 'number') errors.push(`${ctx}: "valor" deve ser número`);
    if (!isNonEmptyString(n.kana) || !KANA_RE.test(n.kana)) {
      errors.push(`${ctx}: "kana" não é kana válido`);
    }
  }

  return { ok: errors.length === 0, errors };
}

// ---- CLI: `node scripts/validate-content.mjs app/content` ----
// Carrega os JSON de uma pasta e valida. Sai com código 1 se houver erros.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

function loadBundleFromDir(dir) {
  const readJson = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
  const aulas = {};
  for (const file of readdirSync(dir)) {
    if (/^aula-\d+\.json$/.test(file)) {
      const data = readJson(file);
      aulas[data.id || basename(file, '.json')] = data;
    }
  }
  return {
    index: existsSync(join(dir, 'index.json')) ? readJson('index.json') : { aulas: [] },
    aulas,
    kana: existsSync(join(dir, 'kana.json')) ? readJson('kana.json') : [],
    numeros: existsSync(join(dir, 'numeros.json')) ? readJson('numeros.json') : [],
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const dir = process.argv[2] || 'app/content';
  const result = validateContent(loadBundleFromDir(dir));
  if (result.ok) {
    console.log(`OK — conteúdo válido em ${dir}`);
  } else {
    console.error(`FALHOU — ${result.errors.length} erro(s):`);
    for (const e of result.errors) console.error('  - ' + e);
    process.exit(1);
  }
}
