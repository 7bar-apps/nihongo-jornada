// Resolve o tema efetivo a partir da preferência do usuário e do sistema.
// setting: 'auto' | 'claro' | 'escuro' (qualquer outro valor vale como 'auto').
// prefersDark: boolean (preferência do sistema). Retorna 'claro' | 'escuro'.
export function resolverTema(setting, prefersDark) {
  if (setting === 'claro' || setting === 'escuro') return setting;
  return prefersDark ? 'escuro' : 'claro';
}
