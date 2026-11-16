// Loja: catálogo (leitura pública), inventário (só o seu), compra e equipar
// pelas funções do banco — o navegador nunca grava saldo nem posse direto.
import { getSupabase } from './supabase.js';

export async function carregarCatalogo() {
  const { data, error } = await getSupabase().from('itens').select('id, nome, slot, icone, moeda, preco, ordem').order('ordem');
  if (error) { console.warn('catálogo:', error.message); return []; }
  return data || [];
}

export async function carregarInventario(userId) {
  const { data, error } = await getSupabase().from('inventario').select('item_id, equipado').eq('user_id', userId);
  if (error) { console.warn('inventário:', error.message); return []; }
  return data || [];
}

// Devolve { ok, carteira?, erro? }.
export async function comprar(itemId) {
  const { data, error } = await getSupabase().rpc('comprar', { p_item: itemId });
  if (error) return { ok: false, erro: error.message };
  return { ok: true, carteira: { mon: data.mon, koban: data.koban } };
}

export async function equipar(itemId, sim) {
  const { error } = await getSupabase().rpc('equipar', { p_item: itemId, p_equipar: sim });
  return error ? { ok: false, erro: error.message } : { ok: true };
}

export async function enviarSugestao(userId, texto) {
  const { error } = await getSupabase().from('sugestoes').insert({ user_id: userId, texto });
  return error ? { ok: false, erro: error.message } : { ok: true };
}
