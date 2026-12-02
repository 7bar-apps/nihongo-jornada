// Cliente Supabase (singleton). Carregado por ESM/CDN para manter o "sem build".
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SCHEMA } from '../config.js';

let cliente = null;
export function getSupabase() {
  if (!cliente) {
    cliente = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      db: { schema: SUPABASE_SCHEMA },
    });
  }
  return cliente;
}
