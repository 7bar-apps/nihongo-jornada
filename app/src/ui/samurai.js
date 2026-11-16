// Personagem do mapa (samurai ou geisha), desenhado em SVG chapado.
// Origem (0,0) = os pés.
export function personagemSvg(tipo = 'samurai') {
  return tipo === 'geisha' ? geishaSvg() : samuraiSvg();
}

// A geisha: mesmo corpo, com cabelo preso (coque), ornamento e quimono rosado.
export function geishaSvg() {
  return `
    <g class="samurai-figura geisha-figura" aria-hidden="true">
      <ellipse cx="0" cy="1" rx="13" ry="4" class="sam-sombra"/>
      <path d="M-11 0 L-9 -22 Q0 -27 9 -22 L11 0 Z" class="gei-kimono"/>
      <path d="M-9 -22 L0 -12 L9 -22" class="sam-gola"/>
      <rect x="-10" y="-11" width="20" height="4" class="gei-obi"/>
      <circle cx="0" cy="-31" r="8.5" class="sam-rosto"/>
      <circle cx="-3" cy="-31" r="1.1" class="sam-olho"/>
      <circle cx="3" cy="-31" r="1.1" class="sam-olho"/>
      <path d="M-5 -27.5 Q0 -25.5 5 -27.5" class="gei-boca"/>
      <path d="M-10.5 -30 Q-12 -45 0 -46 Q12 -45 10.5 -30 Q6 -39 0 -39 Q-6 -39 -10.5 -30 Z" class="gei-cabelo"/>
      <circle cx="0" cy="-47" r="4.2" class="gei-cabelo"/>
      <circle cx="7.5" cy="-41" r="2.4" class="gei-flor"/>
    </g>`;
}

// O samurai do mapa, desenhado em SVG chapado. Origem (0,0) = os pés.
export function samuraiSvg() {
  return `
    <g class="samurai-figura" aria-hidden="true">
      <ellipse cx="0" cy="1" rx="13" ry="4" class="sam-sombra"/>
      <line x1="11" y1="-12" x2="22" y2="-38" class="sam-lamina"/>
      <line x1="9" y1="-8" x2="12" y2="-15" class="sam-cabo"/>
      <path d="M-11 0 L-9 -22 Q0 -27 9 -22 L11 0 Z" class="sam-corpo"/>
      <path d="M-9 -22 L0 -12 L9 -22" class="sam-gola"/>
      <rect x="-10" y="-11" width="20" height="4" class="sam-faixa"/>
      <circle cx="0" cy="-31" r="8.5" class="sam-rosto"/>
      <circle cx="-3" cy="-31" r="1.1" class="sam-olho"/>
      <circle cx="3" cy="-31" r="1.1" class="sam-olho"/>
      <path d="M-11.5 -32 Q-11 -44 0 -44 Q11 -44 11.5 -32 Z" class="sam-elmo"/>
      <rect x="-13" y="-34" width="26" height="4" rx="1.5" class="sam-aba"/>
      <path d="M-4 -43 L-11 -55 L-1 -46 Z" class="sam-chifre"/>
      <path d="M4 -43 L11 -55 L1 -46 Z" class="sam-chifre"/>
    </g>`;
}
