// Loja e inventário — lógica pura (sem DOM nem rede). Preços e posse vêm do
// banco; aqui só se decide o que mostrar.

// Espaços do corpo (como no Tibia). `pos` é a célula na grade do inventário
// (coluna 1–3, linha 1–4): companheiro | cabeça | —; ataque | tronco | defesa;
// — | pernas | —; — | pés | —.
export const SLOTS = [
  { id: 'cabeca', nome: 'Cabeça', pos: [2, 1] },
  { id: 'tronco', nome: 'Tronco', pos: [2, 2] },
  { id: 'pernas', nome: 'Pernas', pos: [2, 3] },
  { id: 'pes', nome: 'Pés', pos: [2, 4] },
  { id: 'ataque', nome: 'Ataque', pos: [1, 2] },
  { id: 'defesa', nome: 'Defesa', pos: [3, 2] },
  { id: 'companheiro', nome: 'Companheiro', pos: [1, 1] },
];

// Botão de cada item: 'entrar' (visitante) | 'sem-saldo' | 'comprar' | 'reais' | 'possui' | 'equipado'.
export function estadoItem(item, inventario, carteira) {
  const meu = (inventario || []).find((v) => v.item_id === item.id);
  if (meu) return meu.equipado ? 'equipado' : 'possui';
  if (!carteira) return 'entrar';
  if (item.moeda === 'brl') return 'reais'; // compra com dinheiro de verdade (Mercado Pago)
  return (carteira[item.moeda] || 0) >= item.preco ? 'comprar' : 'sem-saldo';
}

// Itens agrupados por slot (só slots com itens), na ordem de SLOTS e de `ordem`.
export function porSlot(itens) {
  return SLOTS
    .map((s) => ({ slot: s.id, nome: s.nome, itens: itens.filter((i) => i.slot === s.id).sort((a, b) => a.ordem - b.ordem) }))
    .filter((g) => g.itens.length);
}

// { slot: item } dos itens equipados.
export function equipados(inventario, itens) {
  const porId = Object.fromEntries(itens.map((i) => [i.id, i]));
  const r = {};
  for (const v of inventario || []) if (v.equipado && porId[v.item_id]) r[porId[v.item_id].slot] = porId[v.item_id];
  return r;
}

export const reais = (centavos) => `R$ ${(centavos / 100).toFixed(2).replace('.', ',')}`;

export const precoTexto = (item) => item.moeda === 'brl' ? reais(item.preco) : `${item.moeda === 'koban' ? '金' : '文'} ${item.preco} ${item.moeda === 'koban' ? 'Koban' : 'Mon'}`;
