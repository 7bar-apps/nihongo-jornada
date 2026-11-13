// Card de gramática de um módulo: título, explicação e exemplos. Puro (devolve HTML).
import { escapeHtml, romajiHint } from './ruby.js';
import { renderPrompt } from '../modes/fill-blank.js';

export function grammarCardHtml(gramatica, byId) {
  if (!gramatica) return '';
  const exemplos = (gramatica.exemplos || [])
    .map(byId)
    .filter(Boolean)
    .map((f) => `
      <li class="gram-exemplo">
        <div class="gram-jp">${romajiHint(renderPrompt(f.template, f.resposta), f.romaji)}</div>
        ${f.furigana ? `<div class="gram-furi">${escapeHtml(renderPrompt(f.furigana, f.resposta))}</div>` : ''}
        ${f.pt ? `<div class="gram-pt">${escapeHtml(f.pt)}</div>` : ''}
      </li>`)
    .join('');

  return `
    <div class="gram-card">
      <p class="gram-rotulo">Gramática deste módulo</p>
      <h2 class="gram-titulo">${escapeHtml(gramatica.titulo)}</h2>
      <p class="gram-texto">${escapeHtml(gramatica.explicacao_pt)}</p>
      ${exemplos ? `<ul class="gram-exemplos">${exemplos}</ul>` : ''}
    </div>`;
}
