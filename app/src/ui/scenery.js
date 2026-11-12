// Decoração do campo por cenário, em SVG simples. Posições determinísticas:
// alterna as bordas e pula onde houver uma parada por perto.

const casa = (x, y) => `
  <g class="dec dec-casa" transform="translate(${x} ${y})">
    <rect x="-13" y="-12" width="26" height="14" class="dec-parede"/>
    <path d="M-18 -11 L0 -25 L18 -11 Z" class="dec-telhado"/>
    <rect x="-3" y="-7" width="6" height="9" class="dec-porta"/>
  </g>`;

const arvore = (x, y) => `
  <g class="dec dec-arvore" transform="translate(${x} ${y})">
    <rect x="-2" y="-8" width="4" height="10" class="dec-tronco"/>
    <circle cx="0" cy="-16" r="11" class="dec-copa"/>
  </g>`;

const arroz = (x, y) => `
  <g class="dec dec-arroz" transform="translate(${x} ${y})">
    <rect x="-22" y="-10" width="44" height="18" rx="3" class="dec-agua"/>
    ${[-14, -5, 4, 13].map((dx) => `<path d="M${dx} 4 l-3 -10 M${dx} 4 l0 -12 M${dx} 4 l3 -10" class="dec-broto"/>`).join('')}
  </g>`;

const torii = (x, y) => `
  <g class="dec dec-torii" transform="translate(${x} ${y})">
    <rect x="-20" y="-34" width="40" height="5" class="dec-torii-v"/>
    <rect x="-16" y="-25" width="32" height="3" class="dec-torii-v"/>
    <rect x="-13" y="-34" width="4" height="36" class="dec-torii-v"/>
    <rect x="9" y="-34" width="4" height="36" class="dec-torii-v"/>
  </g>`;

const PECAS = {
  vila: [casa, arvore],
  arrozal: [arroz, arvore],
  mercado: [casa, casa],
  estrada: [arvore, arvore],
  cidade: [casa, arvore],
  dojo: [torii, arvore],
};

// faixas: [{ cenario, y0, y1 }]; nodes: [{ x, y }]. Devolve uma string SVG.
export function sceneryHtml(faixas, nodes, width) {
  const livre = (x, y) => nodes.every((n) => Math.hypot(n.x - x, n.y - y) > 62);
  const partes = [];
  let i = 0;
  for (const f of faixas) {
    const pecas = PECAS[f.cenario] || [arvore];
    for (let y = f.y0 + 50; y < f.y1 - 20; y += 110) {
      const x = i % 2 === 0 ? 40 : width - 40;
      if (livre(x, y)) partes.push(pecas[i % pecas.length](x, y));
      i += 1;
    }
  }
  return partes.join('');
}

// Portal de partida, desenhado abaixo da primeira parada.
export const portalHtml = (x, y) => torii(x, y);
