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
