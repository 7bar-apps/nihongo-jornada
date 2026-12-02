// Estado de sessão e ações de conta — camada fina sobre o Supabase Auth.
import { getSupabase } from './supabase.js';

const origem = () => location.origin + location.pathname;

export async function currentUser() {
  const { data } = await getSupabase().auth.getUser();
  return data.user || null;
}

// O login é compartilhado entre os apps do projeto 7bar.apps, então não há
// gatilho no banco criando o perfil: na primeira sessão de cada usuário o app
// pede ao servidor perfil, progresso e carteira (idempotente).
const perfisGarantidos = new Map(); // uid -> Promise
function garantirPerfil(user) {
  if (!user) return Promise.resolve();
  if (!perfisGarantidos.has(user.id)) {
    perfisGarantidos.set(user.id, getSupabase().rpc('garantir_perfil').then(({ error }) => {
      if (error) { console.warn('garantir perfil:', error.message); perfisGarantidos.delete(user.id); }
    }));
  }
  return perfisGarantidos.get(user.id);
}

// Observa a sessão: chama cb(user|null) agora e a cada mudança. Devolve desinscrever.
export function onSession(cb) {
  const sb = getSupabase();
  const avisar = async (user) => { await garantirPerfil(user); cb(user); };
  sb.auth.getSession().then(({ data }) => avisar(data.session ? data.session.user : null));
  const { data } = sb.auth.onAuthStateChange((_evento, session) => {
    // Fora do callback: chamar o Supabase dentro dele pode travar o cliente.
    setTimeout(() => avisar(session ? session.user : null), 0);
  });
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
