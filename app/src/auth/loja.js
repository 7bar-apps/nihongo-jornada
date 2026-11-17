// Loja: catálogo (leitura pública), inventário (só o seu), compra e equipar
// pelas funções do banco — o navegador nunca grava saldo nem posse direto.
import { getSupabase } from './supabase.js';
import { emojiSeguro } from '../ui/emoji-seguro.js';

export async function carregarCatalogo() {
  const { data, error } = await getSupabase().from('itens').select('id, nome, slot, icone, moeda, preco, ordem').order('ordem');
  if (error) { console.warn('catálogo:', error.message); return []; }
  // Ícones novos demais viram quadrado no Windows 10: troca por equivalentes.
  return (data || []).map((it) => ({ ...it, icone: emojiSeguro(it.icone) }));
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

// Compra em reais: o servidor cria o pedido e o pagamento no Mercado Pago e
// devolve a URL do checkout. O item só entra na sacola quando o Mercado Pago
// confirmar o pagamento (webhook).
export async function comprarReais(itemId) {
  const { data, error } = await getSupabase().functions.invoke('criar-pagamento', { body: { item: itemId, origem: location.origin } });
  if (error || !data || !data.url) return { ok: false, erro: (data && data.erro) || (error && error.message) || 'erro' };
  return { ok: true, url: data.url };
}

export async function pedidosPendentes(userId) {
  const desde = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const { data } = await getSupabase().from('pedidos').select('id, item_id, tipo, status').eq('user_id', userId).eq('status', 'pendente').gte('criado_em', desde);
  return data || [];
}

// Doação (qualquer pessoa): devolve a URL do checkout do Mercado Pago.
export async function doar(centavos) {
  const { data, error } = await getSupabase().functions.invoke('criar-pagamento', { body: { doacao: centavos, origem: location.origin } });
  if (error || !data || !data.url) return { ok: false, erro: (data && data.erro) || (error && error.message) || 'erro' };
  return { ok: true, url: data.url };
}

// Premium (passe mensal/anual): devolve a URL do checkout do Mercado Pago.
export async function assinarPremium(plano) {
  const { data, error } = await getSupabase().functions.invoke('criar-pagamento', { body: { premium: plano, origem: location.origin } });
  if (error || !data || !data.url) return { ok: false, erro: (data && data.erro) || (error && error.message) || 'erro' };
  return { ok: true, url: data.url };
}
