// Áudio por síntese de voz do navegador (Web Speech API). Offline quando o
// sistema tem as vozes instaladas. Tudo protegido: nunca quebra se faltar.

function disponivel() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

// Fala uma sequência de partes [{ text, lang }] em ordem (a fila do navegador
// reproduz uma após a outra). Cancela o que estava falando antes.
export function speakSequence(parts) {
  if (!disponivel()) return;
  try {
    window.speechSynthesis.cancel();
    for (const p of parts) {
      if (!p || !p.text) continue;
      const u = new SpeechSynthesisUtterance(p.text);
      u.lang = p.lang || 'ja-JP';
      u.rate = p.lang && p.lang.startsWith('ja') ? 0.85 : 0.95;
      window.speechSynthesis.speak(u);
    }
  } catch {
    /* silencioso */
  }
}

// Atalho: fala a palavra em japonês e depois a tradução em português.
export function speakWordAndMeaning(leituraJa, traducaoPt) {
  speakSequence([
    { text: leituraJa, lang: 'ja-JP' },
    { text: traducaoPt, lang: 'pt-BR' },
  ]);
}
