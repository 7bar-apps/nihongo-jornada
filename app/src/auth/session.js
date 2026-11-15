// Estado de sessão e ações de conta — camada fina sobre o Supabase Auth.
import { getSupabase } from './supabase.js';

const origem = () => location.origin + location.pathname;

export async function currentUser() {
  const { data } = await getSupabase().auth.getUser();
  return data.user || null;
}

// Observa a sessão: chama cb(user|null) agora e a cada mudança. Devolve desinscrever.
export function onSession(cb) {
  const sb = getSupabase();
  sb.auth.getSession().then(({ data }) => cb(data.session ? data.session.user : null));
  const { data } = sb.auth.onAuthStateChange((_evento, session) => cb(session ? session.user : null));
  return () => data.subscription.unsubscribe();
}

export const signInGoogle = () =>
  getSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: origem() } });

export const signUpEmail = (email, senha) =>
  getSupabase().auth.signUp({ email, password: senha, options: { emailRedirectTo: origem() } });

export const signInEmail = (email, senha) =>
  getSupabase().auth.signInWithPassword({ email, password: senha });

export const resetPassword = (email) =>
  getSupabase().auth.resetPasswordForEmail(email, { redirectTo: origem() + '#/nova-senha' });

export const signOut = () => getSupabase().auth.signOut();
