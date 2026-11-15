// Perfil do usuário (tabela `profiles`, protegida por RLS). Sob demanda.
import { getSupabase } from './supabase.js';

export async function carregarPerfil(userId) {
  const { data, error } = await getSupabase()
    .from('profiles').select('nome, personagem').eq('id', userId).maybeSingle();
  if (error) { console.warn('carregar perfil:', error.message); return {}; }
  return data || {};
}

export async function definirPersonagem(userId, personagem) {
  const { error } = await getSupabase()
    .from('profiles').update({ personagem }).eq('id', userId);
  if (error) console.warn('definir personagem:', error.message);
}
