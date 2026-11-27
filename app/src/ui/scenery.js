// Cenário do campo em SVG: construções japonesas, árvores e flores.
// sceneryPlan decide ONDE vai cada peça (puro, determinístico e testável);
// sceneryHtml desenha. Origem de cada peça = centro da base.

// ---------- peças grandes ----------
const minka = () => `
  <rect x="-26" y="-1" width="52" height="4" class="d-base"/>
  <rect x="-22" y="-21" width="44" height="20" class="d-parede"/>
  <path d="M-22 -21 h44 M-9 -21 v20 M9 -21 v20" class="d-viga"/>
  <rect x="-6" y="-15" width="12" height="14" class="d-shoji"/>
  <path d="M0 -15 v14 M-6 -8 h12" class="d-shoji-linha"/>
  <path d="M-33 -19 Q-24 -23 -18 -38 L18 -38 Q24 -23 33 -19 Z" class="d-telhado"/>
  <path d="M-19 -38 h38" class="d-cumeeira"/>`;

const pagode = () => `
  <rect x="-15" y="-1" width="30" height="4" class="d-base"/>
  <rect x="-12" y="-18" width="24" height="17" class="d-pagode"/>
  <rect x="-3" y="-11" width="6" height="10" class="d-shoji"/>
  <path d="M-27 -16 Q-18 -19 -14 -27 L14 -27 Q18 -19 27 -16 Z" class="d-telhado"/>
  <rect x="-9" y="-40" width="18" height="13" class="d-pagode"/>
  <path d="M-22 -38 Q-14 -41 -11 -48 L11 -48 Q14 -41 22 -38 Z" class="d-telhado"/>
  <rect x="-6" y="-59" width="12" height="11" class="d-pagode"/>
  <path d="M-17 -57 Q-10 -60 -7 -67 L7 -67 Q10 -60 17 -57 Z" class="d-telhado"/>
  <path d="M0 -67 v-11" class="d-cumeeira"/>
  <circle cx="0" cy="-79" r="2.2" class="d-ouro"/>`;

const torii = () => `
  <rect x="-13" y="-34" width="4" height="36" class="d-vermelho"/>
  <rect x="9" y="-34" width="4" height="36" class="d-vermelho"/>
  <rect x="-16" y="-26" width="32" height="3.5" class="d-vermelho"/>
  <path d="M-23 -37 Q0 -32 23 -37 L21 -31 Q0 -27 -21 -31 Z" class="d-vermelho"/>
  <path d="M-24 -39 Q0 -34 24 -39" class="d-cumeeira"/>`;

const lanterna = () => `
  <rect x="-8" y="-3" width="16" height="4" rx="1" class="d-pedra"/>
  <rect x="-2.5" y="-16" width="5" height="13" class="d-pedra"/>
  <rect x="-7" y="-19" width="14" height="3" class="d-pedra"/>
  <rect x="-5.5" y="-28" width="11" height="9" class="d-pedra"/>
  <rect x="-2.5" y="-26" width="5" height="5" class="d-luz"/>
  <path d="M-11 -28 Q0 -38 11 -28 Z" class="d-pedra-escura"/>
  <circle cx="0" cy="-35" r="2" class="d-pedra-escura"/>`;

const sakura = () => `
  <path d="M-3 1 Q-4 -12 -1 -22 L2 -22 Q4 -12 3 1 Z" class="d-tronco"/>
  <path d="M0 -18 L-11 -29 M1 -19 L11 -31" class="d-galho"/>
  <circle cx="-11" cy="-32" r="11" class="d-sakura"/>
  <circle cx="10" cy="-34" r="12" class="d-sakura"/>
  <circle cx="0" cy="-44" r="11" class="d-sakura-clara"/>
  <circle cx="-1" cy="-28" r="8" class="d-sakura-clara"/>
  <path d="M-14 -34 h.1 M-6 -40 h.1 M6 -30 h.1 M13 -38 h.1 M1 -47 h.1 M-3 -27 h.1" class="d-sakura-ponto"/>`;

const pinheiro = () => `
  <path d="M-2 1 Q-5 -14 1 -26 Q5 -34 0 -44 L3 -44 Q9 -33 4 -24 Q-1 -13 3 1 Z" class="d-tronco"/>
  <ellipse cx="-8" cy="-24" rx="14" ry="6" class="d-pinho"/>
  <ellipse cx="8" cy="-34" rx="13" ry="6" class="d-pinho-claro"/>
  <ellipse cx="-2" cy="-45" rx="11" ry="5.5" class="d-pinho"/>`;

const bambu = () => `
  <path d="M-8 1 v-40 M0 1 v-48 M8 1 v-36" class="d-bambu"/>
  <path d="M-10 -12 h4 M-10 -26 h4 M-2 -15 h4 M-2 -31 h4 M6 -11 h4 M6 -24 h4" class="d-bambu-no"/>
  <path d="M-8 -39 q-9 -3 -12 3 M-8 -39 q7 -6 12 -1 M0 -48 q-8 -5 -13 0 M0 -48 q8 -5 13 1 M8 -36 q8 -4 12 2 M8 -36 q-6 -6 -11 -2" class="d-folha"/>`;

const arroz = () => `
  <rect x="-24" y="-12" width="48" height="20" rx="3" class="d-agua"/>
  ${[-16, -6, 4, 14].map((dx) => `<path d="M${dx} 5 l-3 -10 M${dx} 5 v-12 M${dx} 5 l3 -10" class="d-broto"/>`).join('')}`;

// ---------- peças da cidade (N4 em diante) ----------
const predio = () => `
  <rect x="-16" y="-62" width="32" height="63" class="d-predio"/>
  <rect x="-16" y="-62" width="32" height="5" class="d-predio-topo"/>
  ${[-52, -40, -28, -16].map((y) => [-10, 2].map((x) => `<rect x="${x}" y="${y}" width="8" height="7" class="d-janela"/>`).join('')).join('')}
  <rect x="-5" y="-9" width="10" height="10" class="d-porta"/>`;

const loja = () => `
  <rect x="-22" y="-26" width="44" height="27" class="d-parede"/>
  <path d="M-25 -26 h50 l-3 -7 h-44 Z" class="d-telhado"/>
  <rect x="-18" y="-24" width="36" height="9" class="d-noren"/>
  <path d="M-6 -24 v9 M6 -24 v9" class="d-noren-linha"/>
  <rect x="-15" y="-13" width="12" height="13" class="d-vitrine"/>
  <rect x="3" y="-13" width="12" height="13" class="d-shoji"/>
  <rect x="-9" y="-38" width="18" height="6" rx="1" class="d-placa"/>`;

const poste = () => `
  <rect x="-1.5" y="-40" width="3" height="41" class="d-poste"/>
  <path d="M0 -40 q8 0 9 6" class="d-poste-braco"/>
  <ellipse cx="9" cy="-33" rx="4" ry="2.5" class="d-luz"/>
  <rect x="-4" y="-1" width="8" height="3" class="d-poste"/>`;

const estacao = () => `
  <rect x="-30" y="-24" width="60" height="25" class="d-parede"/>
  <path d="M-34 -24 h68 l-6 -10 h-56 Z" class="d-telhado"/>
  <rect x="-24" y="-18" width="10" height="18" class="d-vitrine"/>
  <rect x="-6" y="-18" width="12" height="18" class="d-porta"/>
  <rect x="14" y="-18" width="10" height="18" class="d-vitrine"/>
  <rect x="-14" y="-44" width="28" height="9" rx="2" class="d-placa-estacao"/>
  <path d="M-8 -39.5 h16" class="d-placa-texto"/>`;

// ---------- peças pequenas ----------
const flor = (cls) => () => `
  ${[[0, 0], [9, -5], [-8, -6]].map(([x, y]) => `
    <path d="M${x} ${y + 5} v-5" class="d-caule"/>
    <circle cx="${x}" cy="${y}" r="3.4" class="${cls}"/>
    <circle cx="${x}" cy="${y}" r="1.3" class="d-miolo"/>`).join('')}`;
const capim = () => `<path d="M-5 2 l-3 -9 M-1 2 v-11 M3 2 l3 -9 M7 2 l5 -6" class="d-broto"/>`;
const pedra = () => `<ellipse cx="0" cy="-3" rx="8" ry="5" class="d-pedra"/><ellipse cx="7" cy="-1" rx="5" ry="3" class="d-pedra-escura"/>`;

// Monte Fuji (N3): silhueta azulada com neve no topo.
const fuji = () => `
  <path d="M-34 0 Q-20 -6 -11 -30 Q-5 -44 0 -47 Q5 -44 11 -30 Q20 -6 34 0 Z" class="d-fuji"/>
  <path d="M-12 -30 Q-7 -25 -3 -29 Q0 -26 3 -29 Q7 -25 11 -30 Q6 -39 0 -47 Q-6 -39 -12 -30 Z" class="d-fuji-neve"/>`;
// Barco de pesca (N2 — costa).
const barco = () => `
  <path d="M-16 -2 Q0 4 16 -2 L13 -11 L-13 -11 Z" class="d-barco"/>
  <rect x="-1.4" y="-30" width="2.8" height="19" class="d-mastro"/>
  <path d="M2 -28 L13 -13 L2 -13 Z" class="d-vela"/>`;

const PECAS = {
  minka, pagode, torii, lanterna, sakura, pinheiro, bambu, arroz, predio, loja, poste, estacao, fuji, barco,
  'flor-rosa': flor('d-flor-rosa'), 'flor-amarela': flor('d-flor-amarela'), 'flor-branca': flor('d-flor-branca'),
  capim, pedra,
};

const GRANDES = {
  vila: ['minka', 'sakura', 'lanterna', 'pagode', 'pinheiro', 'minka', 'sakura', 'bambu'],
  arrozal: ['arroz', 'pinheiro', 'minka', 'bambu', 'arroz', 'sakura', 'lanterna'],
  mercado: ['minka', 'lanterna', 'minka', 'sakura', 'pagode', 'bambu'],
  estrada: ['pinheiro', 'sakura', 'lanterna', 'bambu', 'pinheiro', 'torii'],
  dojo: ['torii', 'pagode', 'pinheiro', 'lanterna', 'sakura', 'bambu'],
  // Jornada por nível (ver engine/cenarios.js): interior → cidade → montanha
  // (Fuji, N3) → costa (mar, N2) → Kyoto (capital antiga, N1).
  interior: ['arroz', 'minka', 'torii', 'bambu', 'arroz', 'pinheiro', 'minka', 'sakura'],
  cidade: ['predio', 'loja', 'poste', 'sakura', 'estacao', 'predio', 'poste', 'loja'],
  montanha: ['fuji', 'pinheiro', 'torii', 'pedra', 'fuji', 'sakura', 'pinheiro', 'lanterna'],
  costa: ['torii', 'barco', 'pinheiro', 'pedra', 'barco', 'lanterna', 'pinheiro', 'torii'],
  kyoto: ['pagode', 'torii', 'minka', 'lanterna', 'sakura', 'pagode', 'bambu', 'minka'],
};
const PEQUENAS = ['flor-rosa', 'capim', 'flor-amarela', 'pedra', 'flor-branca', 'capim'];

// Gerador pseudoaleatório com semente fixa (o mesmo mapa gera sempre o mesmo cenário).
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Onde vai cada peça. faixas: [{ cenario, y0, y1 }]; nodes: [{ x, y }].
// Devolve [{ peca, x, y, grande }], ordenado de cima para baixo.
export function sceneryPlan(faixas, nodes, width) {
  const longe = (x, y, d) => nodes.every((n) => Math.hypot(n.x - x, n.y - y) > d);
  const plano = [];
  const altura = Math.max(...faixas.map((f) => f.y1));

  // Peças grandes: junto às duas bordas, em linhas alternadas; onde a borda está
  // ocupada por um ramo, tenta um pouco mais para dentro.
  let i = 0;
  for (const f of faixas) {
    const lista = GRANDES[f.cenario] || GRANDES.estrada;
    for (let y = f.y0 + 50; y <= f.y1 - 12; y += 76) {
      for (const lado of [0, 1]) {
        const yy = Math.min(altura - 6, y + (lado ? 38 : 0));
        if (yy > f.y1 - 6) continue;
        const candidatos = lado ? [width - 36, width - 96] : [36, 96];
        const x = candidatos.find((cx) => longe(cx, yy, 60));
        if (x !== undefined) plano.push({ peca: lista[i % lista.length], x, y: yy, grande: true });
        i += 1;
      }
    }
  }

  // Peças pequenas: espalhadas, sem cobrir paradas nem peças grandes.
  const rng = mulberry32(20261112);
  const tentativas = Math.round(altura / 16);
  for (let k = 0; k < tentativas; k++) {
    const x = Math.round(14 + rng() * (width - 28));
    const y = Math.round(12 + rng() * (altura - 24));
    const livre = longe(x, y, 40) && plano.every((p) => Math.hypot(p.x - x, p.y - y) > (p.grande ? 34 : 22));
    if (livre) plano.push({ peca: PEQUENAS[k % PEQUENAS.length], x, y, grande: false });
  }

  return plano.sort((a, b) => a.y - b.y);
}

export function sceneryHtml(faixas, nodes, width) {
  return sceneryPlan(faixas, nodes, width)
    .map((p) => `<g class="dec" transform="translate(${p.x} ${p.y})">${PECAS[p.peca]()}</g>`)
    .join('');
}

// Portal de partida, desenhado abaixo da primeira parada.
export const portalHtml = (x, y) => `<g class="dec" transform="translate(${x} ${y})">${torii()}</g>`;
