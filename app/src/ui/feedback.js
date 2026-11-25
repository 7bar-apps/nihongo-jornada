// Conteúdo "revelado" de uma questão (leitura + romaji + tradução) para a barra
// de feedback. Função pura (sem DOM), testável. Mesmas regras do fluxo antigo:
// - item de kana: só revela o caractere quando a pergunta era "qual é o caractere?"
//   (lado 'romaji-kana'); em 'kana-romaji' a leitura seria a resposta, então nada.
// - vocabulário: kana (se diferente do kanji) · romaji (só com nível < 3) · tradução.
import { escapeHtml, kanaToRomaji } from './ruby.js';

export function textoRevelado(item, { lado, nivel } = {}) {
  if (!item) return '';
  if (item.char) {
    return lado === 'romaji-kana'
      ? `<span class="rev-kana rev-resposta">${escapeHtml(item.char)}</span>`
      : '';
  }
  const kana = item.kana && item.kana !== (item.kanji || '') ? item.kana : null;
  const romaji = item.romaji || (item.kana ? kanaToRomaji(item.kana) : '');
  const partes = [
    kana ? `<span class="rev-kana">${escapeHtml(kana)}</span>` : '',
    romaji && nivel < 3 ? `<span class="rev-romaji">${escapeHtml(romaji)}</span>` : '',
    item.pt ? `<span class="rev-pt">${escapeHtml(item.pt)}</span>` : '',
  ].filter(Boolean);
  return partes.length ? partes.join('<span class="rev-sep">·</span>') : '';
}
