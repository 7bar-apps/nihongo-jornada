// Conteúdo: indexação (pura) + carregamento via fetch (navegador).

// Indexa um bundle já carregado. Devolve acessores:
//   byAula(id) -> lista de itens da aula ('kana' e 'numeros' também)
//   byId(id)   -> item por id (vocab, frase, gramática, kana, número) | undefined
//   all()      -> todos os itens indexados por id
//   aula(id)   -> objeto da aula cru (com vocab/frases/gramatica) | undefined
export function indexContent(bundle) {
  const byAulaMap = {};
  const byIdMap = {};
  const aulaMap = {};

  for (const aula of bundle.aulas || []) {
    aulaMap[aula.id] = aula;
    byAulaMap[aula.id] = aula.vocab || [];
    for (const v of aula.vocab || []) byIdMap[v.id] = v;
    for (const f of aula.frases || []) byIdMap[f.id] = f;
    for (const g of aula.gramatica || []) byIdMap[g.id] = g;
  }

  byAulaMap['kana'] = bundle.kana || [];
  for (const k of bundle.kana || []) byIdMap[k.id] = k;
  byAulaMap['numeros'] = bundle.numeros || [];
  for (const n of bundle.numeros || []) byIdMap[n.id] = n;

  return {
    byAula: (id) => byAulaMap[id] || [],
    byId: (id) => byIdMap[id],
    all: () => Object.values(byIdMap),
    aula: (id) => aulaMap[id],
  };
}

// Carrega todos os JSON de conteúdo a partir de /content. Só no navegador.
export async function loadBundle(base = 'content') {
  const index = await fetch(`${base}/index.json`).then((r) => r.json());
  const aulaEntries = index.aulas.filter((a) => /^aula-/.test(a.id));
  const aulas = await Promise.all(
    aulaEntries.map((a) => fetch(`${base}/${a.arquivo}`).then((r) => r.json()))
  );
  const kana = await fetch(`${base}/kana.json`).then((r) => r.json());
  const numeros = await fetch(`${base}/numeros.json`).then((r) => r.json());
  return { index, aulas, kana, numeros };
}
