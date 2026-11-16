// Personagem (samurai ou geisha) em SVG chapado, montado em CAMADAS.
// Origem (0,0) = os pés. O corpo base é mínimo (samurai de tanga/fundoshi,
// geisha com um vestido simples de tecido cru); cada item equipado desenha a
// sua própria camada por cima. Lógica pura: só devolve strings SVG.
//
//   personagemSvg('samurai', { cabeca: 'kabuto', tronco: 'haori', ataque: 'katana' })

// Ordem de desenho (de trás para frente).
const ORDEM = ['companheiro', 'defesa', 'pernas', 'pes', 'tronco', 'cabeca', 'ataque'];

const pele = '#f2c9a0', cabelo = '#2a2622';

function corpoBase(tipo) {
  const braços = `
    <path d="M-8 -21 L-11.5 -11" stroke="${pele}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M8 -21 L11.5 -11" stroke="${pele}" stroke-width="3.2" stroke-linecap="round"/>`;
  const pernas = `
    <rect x="-6" y="-11" width="4" height="11" rx="1.5" fill="${pele}"/>
    <rect x="2" y="-11" width="4" height="11" rx="1.5" fill="${pele}"/>`;
  const cabeca = `
    <circle cx="0" cy="-31" r="8.5" fill="${pele}"/>
    <circle cx="-3" cy="-31" r="1.1" fill="#2d2a26"/>
    <circle cx="3" cy="-31" r="1.1" fill="#2d2a26"/>`;
  if (tipo === 'geisha') {
    return `${pernas}${braços}
      <path d="M-8.5 -22 Q0 -25 8.5 -22 L10 -5 Q0 -3 -10 -5 Z" fill="#efe6d2" stroke="#d8ccb2" stroke-width="0.8"/>
      <path d="M-8 -21 L0 -14 L8 -21" fill="none" stroke="#d8ccb2" stroke-width="1"/>
      ${cabeca}
      <path d="M-5 -27.5 Q0 -25.5 5 -27.5" fill="none" stroke="#b3261e" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M-10.5 -30 Q-12 -45 0 -46 Q12 -45 10.5 -30 Q6 -39 0 -39 Q-6 -39 -10.5 -30 Z" fill="${cabelo}"/>
      <circle cx="0" cy="-47" r="4.2" fill="${cabelo}"/>`;
  }
  return `${pernas}${braços}
    <path d="M-8.5 -22 Q0 -24 8.5 -22 L7.5 -10 L-7.5 -10 Z" fill="${pele}"/>
    <path d="M-7.5 -12 L7.5 -12 L7 -8.5 L-7 -8.5 Z" fill="#f4f1e8" stroke="#d9d3c3" stroke-width="0.6"/>
    <path d="M-2 -8.5 L2 -8.5 L1.5 -3 L-1.5 -3 Z" fill="#f4f1e8"/>
    ${cabeca}
    <path d="M-8.6 -33 Q-8 -40.5 0 -40.5 Q8 -40.5 8.6 -33 Q4 -37 0 -37 Q-4 -37 -8.6 -33 Z" fill="${cabelo}"/>
    <rect x="-1.6" y="-44.5" width="3.2" height="5" rx="1.2" fill="${cabelo}"/>`;
}

// Quimono/roupa do tronco: túnica com mangas e faixa (obi).
const tunica = (cor, obi, detalhe = '') => `
  <path d="M-9.5 -23 Q0 -26 9.5 -23 L13 -13 L9.5 -12 L10 -6 L-10 -6 L-9.5 -12 L-13 -13 Z" fill="${cor}"/>
  <path d="M-8 -22.5 L0 -13 L8 -22.5" fill="none" stroke="#e8e2d0" stroke-width="1.6"/>
  ${detalhe}
  <rect x="-10" y="-12" width="20" height="3.4" fill="${obi}"/>`;

// Calça larga (hakama) com pregas.
const hakama = (cor, prega) => `
  <path d="M-10 -10 L10 -10 L12 0 L1 0 L0 -4 L-1 0 L-12 0 Z" fill="${cor}"/>
  <path d="M-5 -9 L-6 0 M5 -9 L6 0" stroke="${prega}" stroke-width="0.9"/>`;

export const CAMADAS = {
  // ---- cabeça ----
  hachimaki: `<rect x="-9" y="-37" width="18" height="3" rx="1" fill="#f4f1e8"/><circle cx="0" cy="-35.5" r="1.4" fill="#b3261e"/><path d="M8.5 -36 L13 -33 L12 -38 Z" fill="#f4f1e8"/>`,
  kasa: `<path d="M-17 -35 L0 -47 L17 -35 Q0 -32 -17 -35 Z" fill="#d9b26a" stroke="#a9843f" stroke-width="0.8"/><path d="M-8 -40 L8 -40" stroke="#a9843f" stroke-width="0.6"/>`,
  kanzashi: `<path d="M3 -42 L12 -48" stroke="#8a5a2b" stroke-width="1.2"/><circle cx="7.5" cy="-41" r="2.6" fill="#f28ab2"/><circle cx="7.5" cy="-41" r="1" fill="#f2c200"/><path d="M5 -38 L5 -33 M7 -38 L7 -34" stroke="#f2c200" stroke-width="0.7"/>`,
  kabuto: `<path d="M-11.5 -32 Q-11 -44 0 -44 Q11 -44 11.5 -32 Z" fill="#b3261e"/><rect x="-13" y="-34" width="26" height="4" rx="1.5" fill="#7f1a14"/><path d="M-4 -43 L-11 -55 L-1 -46 Z" fill="#e3a008"/><path d="M4 -43 L11 -55 L1 -46 Z" fill="#e3a008"/>`,
  'kabuto-ouro': `<path d="M-11.5 -32 Q-11 -44 0 -44 Q11 -44 11.5 -32 Z" fill="#d4a017" stroke="#9c7410" stroke-width="0.8"/><rect x="-13" y="-34" width="26" height="4" rx="1.5" fill="#9c7410"/><path d="M0 -43 Q-9 -52 -12 -60 Q-3 -52 0 -47 Q3 -52 12 -60 Q9 -52 0 -43 Z" fill="#f2d16b"/><circle cx="0" cy="-41" r="2" fill="#b3261e"/>`,
  // ---- tronco ----
  yukata: tunica('#9cc3e6', '#2b3a67', '<circle cx="-5" cy="-18" r="1.4" fill="#fff"/><circle cx="4" cy="-20" r="1.4" fill="#fff"/><circle cx="2" cy="-15" r="1.2" fill="#fff"/>'),
  'kimono-azul': tunica('#2b3a67', '#b3261e'),
  'kimono-vermelho': tunica('#b3261e', '#e3a008'),
  haori: tunica('#2d2a26', '#6b6b6b', '<circle cx="-5" cy="-19" r="1.6" fill="#f4f1e8"/><circle cx="5" cy="-19" r="1.6" fill="#f4f1e8"/>'),
  'kimono-seda': tunica('#d4a017', '#7f1a14', '<path d="M-6 -20 Q-3 -17 -6 -14 M6 -20 Q3 -17 6 -14" stroke="#fff3c4" stroke-width="0.8" fill="none"/>'),
  // ---- pernas ----
  'hakama-preta': hakama('#2d2a26', '#555'),
  'hakama-cinza': hakama('#7a7f87', '#4e535a'),
  momohiki: `<rect x="-6.5" y="-11" width="5" height="9" rx="1.5" fill="#3d4f7a"/><rect x="1.5" y="-11" width="5" height="9" rx="1.5" fill="#3d4f7a"/>`,
  // ---- pés ----
  waraji: `<ellipse cx="-4" cy="-0.5" rx="3.6" ry="1.4" fill="#c9a25e"/><ellipse cx="4" cy="-0.5" rx="3.6" ry="1.4" fill="#c9a25e"/><path d="M-6 -2 L-2 -2 M2 -2 L6 -2" stroke="#7a5a2b" stroke-width="0.8"/>`,
  geta: `<rect x="-7.5" y="-1.5" width="7" height="1.8" fill="#8a5a2b"/><rect x="0.5" y="-1.5" width="7" height="1.8" fill="#8a5a2b"/><rect x="-6.5" y="0.3" width="1.5" height="1.5" fill="#5c3b1c"/><rect x="-2.5" y="0.3" width="1.5" height="1.5" fill="#5c3b1c"/><rect x="1.5" y="0.3" width="1.5" height="1.5" fill="#5c3b1c"/><rect x="5.5" y="0.3" width="1.5" height="1.5" fill="#5c3b1c"/>`,
  tabi: `<rect x="-6.3" y="-4" width="4.6" height="4" rx="1.4" fill="#f4f1e8"/><rect x="1.7" y="-4" width="4.6" height="4" rx="1.4" fill="#f4f1e8"/>`,
  suneate: `<rect x="-6.6" y="-7" width="5.2" height="7" rx="1" fill="#3b3b3b"/><rect x="1.4" y="-7" width="5.2" height="7" rx="1" fill="#3b3b3b"/><path d="M-6 -5 L-2 -5 M2 -5 L6 -5 M-6 -3 L-2 -3 M2 -3 L6 -3" stroke="#e3a008" stroke-width="0.6"/>`,
  // ---- ataque (mão direita) ----
  bokken: `<line x1="11" y1="-12" x2="21" y2="-36" stroke="#b07a3c" stroke-width="2.6" stroke-linecap="round"/><line x1="9.5" y1="-8" x2="12" y2="-14" stroke="#6b4423" stroke-width="3" stroke-linecap="round"/>`,
  katana: `<line x1="11" y1="-12" x2="22" y2="-38" stroke="#9aa5b1" stroke-width="2.4" stroke-linecap="round"/><line x1="10" y1="-13" x2="13" y2="-11" stroke="#e3a008" stroke-width="2"/><line x1="9" y1="-8" x2="12" y2="-15" stroke="#3b2f2f" stroke-width="3.2" stroke-linecap="round"/>`,
  yari: `<line x1="12" y1="4" x2="12" y2="-50" stroke="#6b4423" stroke-width="1.8"/><path d="M12 -58 L14.2 -50 L9.8 -50 Z" fill="#9aa5b1"/>`,
  naginata: `<line x1="12" y1="4" x2="12" y2="-46" stroke="#6b4423" stroke-width="1.8"/><path d="M12 -46 Q18 -52 13 -60 Q15 -52 10.5 -46 Z" fill="#9aa5b1"/>`,
  // ---- defesa (mão esquerda) ----
  leque: `<path d="M-12 -11 L-22 -20 A13 13 0 0 1 -12 -25 Z" fill="#b3261e" stroke="#7f1a14" stroke-width="0.6"/><circle cx="-17" cy="-20" r="2" fill="#f4f1e8"/>`,
  wagasa: `<line x1="-12" y1="-10" x2="-12" y2="-40" stroke="#6b4423" stroke-width="1.2"/><path d="M-24 -38 Q-12 -50 0 -38 Z" fill="#c23b6a"/><path d="M-12 -46 L-18 -38 M-12 -46 L-6 -38" stroke="#7f1a3e" stroke-width="0.6"/>`,
  tate: `<rect x="-19" y="-24" width="9" height="15" rx="1.5" fill="#8a5a2b" stroke="#5c3b1c" stroke-width="0.8"/><circle cx="-14.5" cy="-16.5" r="2" fill="#b3261e"/>`,
  lanterna: `<line x1="-12" y1="-11" x2="-14" y2="-15" stroke="#6b4423" stroke-width="1"/><ellipse cx="-15" cy="-9" rx="3.4" ry="4.4" fill="#e85d3f"/><path d="M-18 -9 L-12 -9" stroke="#7f1a14" stroke-width="0.6"/>`,
  // ---- companheiro (ao lado, nos pés) ----
  shiba: `<g transform="translate(-17 0)"><ellipse cx="0" cy="-3.5" rx="4.5" ry="3" fill="#d98c3a"/><circle cx="3.6" cy="-6.5" r="2.6" fill="#d98c3a"/><path d="M2.2 -9 L2.8 -11 L3.8 -9 M4.4 -9 L5.2 -11 L5.8 -8.8" fill="#d98c3a"/><path d="M-4.5 -4 Q-7 -7 -5 -8" stroke="#d98c3a" stroke-width="1.6" fill="none"/><circle cx="4.4" cy="-6.8" r="0.5" fill="#2d2a26"/></g>`,
  maneki: `<g transform="translate(-17 0)"><rect x="-3.5" y="-7" width="7" height="7" rx="2.5" fill="#f4f1e8" stroke="#d9d3c3" stroke-width="0.5"/><circle cx="0" cy="-9" r="3.2" fill="#f4f1e8" stroke="#d9d3c3" stroke-width="0.5"/><path d="M-2.6 -11 L-2 -13 L-0.8 -11.4 M2.6 -11 L2 -13 L0.8 -11.4" fill="#f4f1e8"/><rect x="2.6" y="-13" width="1.6" height="4" rx="0.8" fill="#f4f1e8"/><circle cx="0" cy="-4" r="1" fill="#e3a008"/><rect x="-3.5" y="-6.2" width="7" height="1" fill="#b3261e"/></g>`,
  // ---- especiais (comprados em reais) ----
  kitsune: `<g transform="translate(-17 0)">${[-40, -20, 0, 20, 40, 60, 80, 100, 120].map((a) => `<path d="M-2 -4 Q${(-2 - 9 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(-4 - 9 * Math.sin((a * Math.PI) / 180) - 3).toFixed(1)} ${(-2 - 11 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(-4 - 11 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" stroke="#f7f1e3" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join('')}<ellipse cx="1" cy="-3.5" rx="4" ry="3" fill="#f7f1e3"/><circle cx="4" cy="-7" r="2.6" fill="#f7f1e3"/><path d="M2.4 -9 L2.8 -12 L4 -9.4 M4.6 -9.4 L5.8 -12 L6 -8.8" fill="#f7f1e3" stroke="#e85d3f" stroke-width="0.4"/><path d="M4 -6.4 L6.8 -6" stroke="#e85d3f" stroke-width="0.6"/><circle cx="4.6" cy="-7.4" r="0.45" fill="#b3261e"/></g>`,
  tanuki: `<g transform="translate(-17 0)"><ellipse cx="0" cy="-4" rx="4.6" ry="4" fill="#8a6a4a"/><ellipse cx="0" cy="-3.5" rx="2.6" ry="2.6" fill="#d9c3a5"/><circle cx="0" cy="-9.5" r="3.2" fill="#8a6a4a"/><path d="M-2.6 -9.6 Q0 -8 2.6 -9.6 L2 -8.4 Q0 -7.4 -2 -8.4 Z" fill="#2d2a26"/><circle cx="-2.2" cy="-12" r="1.1" fill="#8a6a4a"/><circle cx="2.2" cy="-12" r="1.1" fill="#8a6a4a"/><path d="M-4.6 -2 Q-8 -1 -7 -5" stroke="#6b4f33" stroke-width="2" fill="none"/><path d="M-2 -14 L2 -14 L1 -12.4 L-1 -12.4 Z" fill="#d9b26a"/></g>`,
  tengu: `<g transform="translate(-17 0)"><path d="M-3.5 0 L-3 -7 L3 -7 L3.5 0 Z" fill="#2d2a26"/><circle cx="0" cy="-10" r="3.3" fill="#c8102e"/><path d="M0 -10 L5 -9 L0 -9 Z" fill="#c8102e" stroke="#8a0b20" stroke-width="0.4"/><path d="M-4 -7 Q-9 -12 -7 -15 Q-5 -11 -3 -9 M4 -7 Q9 -12 7 -15 Q5 -11 3 -9" fill="#2d2a26"/><rect x="-1.6" y="-14.6" width="3.2" height="1.6" fill="#2d2a26"/><circle cx="-1.2" cy="-10.8" r="0.45" fill="#fff"/></g>`,
  kirin: `<g transform="translate(-17 0)"><ellipse cx="0" cy="-5" rx="5" ry="2.8" fill="#e3b341"/><path d="M-3.5 -3 L-3.8 0 M-1 -3 L-1 0 M1.5 -3 L1.6 0 M3.6 -3 L4 0" stroke="#b8860b" stroke-width="1"/><path d="M3.8 -6.2 L6.2 -10.6" stroke="#e3b341" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="6.8" cy="-11.4" rx="1.9" ry="1.5" fill="#e3b341"/><path d="M6.4 -12.6 L7.4 -15.2" stroke="#9aa5b1" stroke-width="0.8"/><path d="M-5 -6 Q-9 -8 -7.4 -11" stroke="#f28ab2" stroke-width="1.6" fill="none"/><path d="M-4 -7.6 Q0 -9.4 4 -7.6" stroke="#2f9e44" stroke-width="0.9" fill="none"/></g>`,
  'daisho-musashi': `<line x1="11" y1="-12" x2="22" y2="-38" stroke="#c3ccd6" stroke-width="2.4" stroke-linecap="round"/><line x1="9" y1="-8" x2="12" y2="-15" stroke="#1f1f1f" stroke-width="3.2" stroke-linecap="round"/><line x1="10" y1="-13" x2="13" y2="-11" stroke="#d4a017" stroke-width="2"/><line x1="-11" y1="-12" x2="-19" y2="-28" stroke="#c3ccd6" stroke-width="2" stroke-linecap="round"/><line x1="-9.5" y1="-9" x2="-12" y2="-14" stroke="#1f1f1f" stroke-width="2.8" stroke-linecap="round"/><line x1="-10" y1="-13.6" x2="-13" y2="-12" stroke="#d4a017" stroke-width="1.6"/>`,
  'armadura-daimyo': `${tunica('#1f1f1f', '#d4a017', '<path d="M-9 -20 L9 -20 M-9.5 -17 L9.5 -17 M-9.8 -14.5 L9.8 -14.5" stroke="#b3261e" stroke-width="1.4"/><path d="M-13 -13 L-9.5 -23 M13 -13 L9.5 -23" stroke="#d4a017" stroke-width="1.2"/>')}<path d="M-12 -22 L-15 -15 L-10 -14 Z M12 -22 L15 -15 L10 -14 Z" fill="#7f1a14" stroke="#d4a017" stroke-width="0.6"/>`,
  dragao: `<g transform="translate(-17 -2)"><path d="M-5 -1 Q-2 -6 1 -2 Q4 2 6 -4 Q7 -8 4 -9" stroke="#2f9e44" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="4" cy="-9.5" r="2" fill="#2f9e44"/><path d="M4.6 -11.4 L6 -13" stroke="#e3a008" stroke-width="0.7"/><circle cx="4.8" cy="-9.8" r="0.45" fill="#f2c200"/></g>`,
};

// Monta o personagem: corpo base + camadas dos itens equipados (por slot).
export function personagemSvg(tipo = 'samurai', equip = {}) {
  const camadas = ORDEM.map((slot) => {
    const id = equip[slot];
    return id && CAMADAS[id] ? `<g data-camada="${slot}:${id}">${CAMADAS[id]}</g>` : '';
  });
  const atras = camadas.slice(0, 2).join(''); // companheiro e defesa atrás do corpo
  const frente = camadas.slice(2).join('');
  return `<g class="samurai-figura" aria-hidden="true">
    <ellipse cx="0" cy="1" rx="13" ry="4" class="sam-sombra"/>
    ${atras}${corpoBase(tipo)}${frente}</g>`;
}

// { slot: id } a partir do inventário (itens equipados) e do catálogo.
export function equipDe(inventario, catalogo) {
  const slotDe = Object.fromEntries((catalogo || []).map((i) => [i.id, i.slot]));
  const r = {};
  for (const v of inventario || []) if (v.equipado && slotDe[v.item_id]) r[slotDe[v.item_id]] = v.item_id;
  return r;
}
