// Arte flat dos mascotes (gato, shiba, sapo) em SVG inline. Só dados/desenho —
// a lógica de seleção e frases fica em engine/mascote.js. Decorativo (aria-hidden);
// a face (olhos + boca + extras) é compartilhada e muda conforme a expressão.

// Olhos + boca + extras ao redor do centro do rosto (~50,54; olhos em x 40/60).
function face(expr) {
  const olhos = {
    feliz: '<circle cx="40" cy="53" r="4" fill="#2B2B32"/><circle cx="60" cy="53" r="4" fill="#2B2B32"/>',
    comemorando: '<path d="M35 53 q5 -6 10 0 M55 53 q5 -6 10 0" stroke="#2B2B32" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    triste: '<circle cx="40" cy="54" r="4" fill="#2B2B32"/><circle cx="60" cy="54" r="4" fill="#2B2B32"/>',
    pensativo: '<circle cx="40" cy="53" r="4" fill="#2B2B32"/><circle cx="60" cy="53" r="4" fill="#2B2B32"/>',
  }[expr] || '';
  const boca = {
    feliz: '<path d="M44 63 q6 5 12 0" stroke="#2B2B32" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    comemorando: '<path d="M42 61 q8 10 16 0 q-3 7 -8 7 q-5 0 -8 -7Z" fill="#B23A3A"/>',
    triste: '<path d="M44 67 q6 -5 12 0" stroke="#2B2B32" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    pensativo: '<path d="M44 64 h12" stroke="#2B2B32" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  }[expr] || '';
  const extras = {
    comemorando: '<path d="M16 34 l5 -7 M84 34 l-5 -7" stroke="#F2C14E" stroke-width="3" stroke-linecap="round"/>',
    triste: '<circle cx="66" cy="62" r="3" fill="#8FC7E8"/>',
    pensativo: '<circle cx="74" cy="36" r="2.6" fill="#6B6B76"/><circle cx="81" cy="30" r="1.8" fill="#6B6B76"/>',
  }[expr] || '';
  return olhos + boca + extras;
}

const CORPOS = {
  neko: () => `
    <path d="M30 30 L24 10 L42 24 Z M70 30 L76 10 L58 24 Z" fill="#F4B860"/>
    <circle cx="50" cy="54" r="30" fill="#F7C978"/>
    <rect x="20" y="30" width="60" height="10" rx="5" fill="#D64550"/><circle cx="50" cy="35" r="3.2" fill="#fff"/>
    <path d="M16 54 h10 M16 60 h10 M74 54 h10 M74 60 h10" stroke="#C98A3A" stroke-width="1.4" stroke-linecap="round"/>`,
  shiba: () => `
    <path d="M28 34 Q24 14 42 24 L44 38 Z M72 34 Q76 14 58 24 L56 38 Z" fill="#D98A3D"/>
    <circle cx="50" cy="54" r="30" fill="#E8A757"/>
    <path d="M36 58 q14 12 28 0 q-4 9 -14 9 q-10 0 -14 -9Z" fill="#FBEFD8"/>
    <rect x="20" y="30" width="60" height="10" rx="5" fill="#3B4C9E"/><circle cx="50" cy="35" r="3.2" fill="#fff"/>`,
  kaeru: () => `
    <circle cx="32" cy="32" r="9" fill="#8FCB63"/><circle cx="68" cy="32" r="9" fill="#8FCB63"/>
    <circle cx="50" cy="56" r="30" fill="#8FCB63"/>
    <rect x="20" y="36" width="60" height="9" rx="4.5" fill="#D64550"/><circle cx="50" cy="40.5" r="3" fill="#fff"/>`,
};

const EXPRESSOES = ['feliz', 'comemorando', 'triste', 'pensativo'];

// SVG de um mascote numa expressão. Id/expressão desconhecidos caem no gato feliz.
// `cls` acrescenta classes (ex.: 'feedback-mascote' ou 'fim-mascote') para o tamanho.
export function svgMascote(id, expressao, cls = '') {
  const corpo = CORPOS[id] || CORPOS.neko;
  const expr = EXPRESSOES.includes(expressao) ? expressao : 'feliz';
  return `<svg class="mascote${cls ? ' ' + cls : ''}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${corpo()}${face(expr)}</svg>`;
}
