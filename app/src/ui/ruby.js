// Furigana: monta <ruby> com a leitura em cima do kanji. Puro.

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ruby(texto, leitura): <ruby>texto<rt>leitura</rt></ruby>.
// Sem leitura (ou igual ao texto), devolve só o texto escapado.
export function ruby(texto, leitura) {
  const t = escapeHtml(texto);
  if (!leitura || leitura === texto) return t;
  return `<ruby>${t}<rt>${escapeHtml(leitura)}</rt></ruby>`;
}
