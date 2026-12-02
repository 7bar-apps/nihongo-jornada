// Config PÚBLICA do Supabase.
// A "publishable key" é projetada para uso no navegador: o que protege os dados
// é a Row Level Security (RLS) + policies, não o segredo da chave. Por isso pode
// ficar versionada. A chave SECRETA (sb_secret_…) NUNCA entra aqui — só no servidor.
export const SUPABASE_URL = 'https://ztqvdifkubmhpkhlzuzt.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_oUeKsVSi13tSqKATh67hpw_zJnIAWKG';
// Projeto compartilhado 7bar.apps: as tabelas do app ficam no esquema "nihongo".
export const SUPABASE_SCHEMA = 'nihongo';
