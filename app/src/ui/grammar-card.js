// Card de gramática de um módulo: título, explicação e exemplos. Puro (devolve HTML).
import { escapeHtml, leituraHint, marcarKana, kanaToRomaji } from './ruby.js';
import { renderPrompt } from '../modes/fill-blank.js';
import { escritaFrase } from '../engine/kanji-gate.js';

export function grammarCardHtml(gramatica, byId, { cena, permitidos } = {}) {
  if (!gramatica) return '';
  const exemplos = (gramatica.exemplos || [])
    .map(byId)
    .filter(Boolean)
    .map((f) => {
      const jp = renderPrompt(f.template, f.resposta);
      const kana = f.furigana ? renderPrompt(f.furigana, f.resposta) : undefined;
      // Romaji completo para o balão: preenche a lacuna com a LEITURA (kana) da
      // resposta (via `leituras`, não o kanji) e remove anotações 漢字（よみ）,
      // para que nenhum kanji sobre na conversão. Sem furigana, usa a própria jp.
      const leituraResp = (f.leituras && f.leituras[f.resposta]) || f.resposta;
      const kanaFrase = (f.furigana ? renderPrompt(f.furigana, leituraResp) : jp)
        .replace(/([一-鿿々]+)（([^）]*)）/g, '$2');
      const romaji = f.romaji || kanaToRomaji(kanaFrase);
      return `
      <li class="gram-exemplo">
        <div class="gram-jp">${leituraHint(jp, { kana, romaji })}</div>
        ${f.pt ? `<div class="gram-pt">${escapeHtml(f.pt)}</div>` : ''}
      </li>`;
    })
    .join('');

  return `
    <div class="gram-card">
      ${cena ? `<p class="gram-cena">${escapeHtml(cena)}</p>` : ''}
      <p class="gram-rotulo">Gramática deste módulo</p>
      <h2 class="gram-titulo">${escapeHtml(gramatica.titulo)}</h2>
      <p class="gram-texto">${marcarKana(escritaFrase(gramatica.explicacao_pt, permitidos || new Set()))}</p>
      ${exemplos ? `<ul class="gram-exemplos">${exemplos}</ul>` : ''}
      ${gramatica.link ? `<a class="gram-tofugu" href="${escapeHtml(gramatica.link)}" target="_blank" rel="noopener">Saiba mais no Tofugu ↗</a>` : ''}
    </div>`;
}
