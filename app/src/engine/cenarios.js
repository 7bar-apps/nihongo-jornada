// Cenário do mapa por nível do JLPT — a jornada vai do interior à cidade grande:
// kana na vila de partida, N5 no interior (arrozais, casas de madeira), N4 numa
// cidade maior (prédios, lojas, estação). Planejado para depois: N3 em Tóquio,
// N2 em Osaka e o N1 de volta a uma cidade do interior.
export const CENARIO_NIVEL = { N5: 'interior', N4: 'cidade', N3: 'tokyo', N2: 'osaka', N1: 'interior-n1' };
export const ROTULO_NIVEL = {
  N5: 'JLPT N5 · Interior',
  N4: 'JLPT N4 · Cidade grande',
  N3: 'JLPT N3 · Tóquio',
  N2: 'JLPT N2 · Osaka',
  N1: 'JLPT N1 · Interior',
};

export function cenarioDoModulo(mod = {}) {
  if (mod.fonte === 'kana') return 'vila';
  return CENARIO_NIVEL[mod.nivel] || 'vila';
}

// Cópia do currículo com o cenário (e o nível) de cada módulo definidos pelo nível.
export function curriculoComCenarios(curriculo, modulos) {
  return {
    ...curriculo,
    modulos: curriculo.modulos.map((m) => {
      const mod = modulos[m.id] || {};
      return { ...m, cenario: cenarioDoModulo(mod), ...(mod.nivel ? { nivel: mod.nivel } : {}) };
    }),
  };
}
