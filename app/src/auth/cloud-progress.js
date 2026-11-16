// Progresso na nuvem (tabela `progress`, protegida por RLS). Carregado sob demanda.
import { getSupabase } from './supabase.js';

export async function carregarNuvem(userId) {
  const { data, error } = await getSupabase()
    .from('progress').select('estado').eq('user_id', userId).maybeSingle();
  if (error) { console.warn('carregar nuvem:', error.message); return {}; }
  return (data && data.estado) || {};
}

export async function salvarNuvem(userId, estado) {
  const { error } = await getSupabase()
    .from('progress')
    .upsert({ user_id: userId, estado, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) console.warn('salvar nuvem:', error.message);
}
