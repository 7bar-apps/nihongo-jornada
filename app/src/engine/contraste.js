// Razão de contraste WCAG entre duas cores hex (#rrggbb). >= 4.5 passa AA para
// texto normal. Função pura, usada nos testes para guardar a legibilidade da paleta.
export function razaoContraste(hex1, hex2) {
  const lum = (hex) => {
    const n = String(hex).replace('#', '');
    const canais = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
  };
  const a = lum(hex1), b = lum(hex2);
  const alto = Math.max(a, b), baixo = Math.min(a, b);
  return (alto + 0.05) / (baixo + 0.05);
}
