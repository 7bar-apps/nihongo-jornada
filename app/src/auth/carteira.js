// Carteira (Mon e Koban). Leitura direta (RLS: só a sua); ganhos só pela
// função recompensar() do banco — o navegador nunca grava saldo.
import { getSupabase } from './supabase.js';

export async function carregarCarteira(userId) {
  const { data, error } = await getSupabase()
    .from('wallet').select('mon, koban').eq('user_id', userId).maybeSingle();
  if (error) { console.warn('carregar carteira:', error.message); return { mon: 0, koban: 0 }; }
  return data || { mon: 0, koban: 0 };
}

// Pede a recompensa ao servidor. Devolve { mon, koban, ganhoMon, ganhoKoban } ou null.
export async function recompensar({ tipo, ref, pct }) {
  const { data, error } = await getSupabase()
    .rpc('recompensar', { p_tipo: tipo, p_ref: ref, p_pct: pct });
  if (error) { console.warn('recompensa:', error.message); return null; }
  return data;
}
