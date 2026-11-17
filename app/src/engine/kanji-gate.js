// Porta de kanji: uma palavra só aparece em kanji depois que TODOS os seus
// kanji foram ensinados na trilha; antes disso aparece inteira em kana.
// Lógica pura (sem DOM).

const CJK = /[一-鿿々]/;
const CJK_G = /[一-鿿々]/g;

export function kanjiDe(texto) {
  return [...new Set(String(texto || '').match(CJK_G) || [])];
}

const todosPermitidos = (texto, permitidos) => kanjiDe(texto).every((k) => permitidos.has(k));

export function escritaPalavra(item, permitidos) {
  if (!item.kanji || !CJK.test(item.kanji)) return item.kana;
  return todosPermitidos(item.kanji, permitidos) ? item.kanji : item.kana;
}

// Frases com furigana no formato 漢字（よみ）: mantém o kanji do grupo se todos
// os kanji dele foram ensinados; senão troca pela leitura. Remove as leituras.
export function escritaFrase(texto, permitidos) {
  if (!texto || !texto.includes('（')) return texto;
  return texto.replace(/([一-鿿々]+)（([^）]*)）/g, (_, kanji, leitura) =>
    (todosPermitidos(kanji, permitidos) ? kanji : leitura));
}

// Kanji ensinados nas aulas do tronco, na ordem do currículo, até a parada
// (inclusive). No Desafio, todas as aulas do módulo contam.
export function kanjiPermitidos(curriculo, modulos, stop) {
  const permitidos = new Set();
  for (const m of curriculo.modulos) {
    const mod = modulos[m.id] || {};
    const licoes = mod.licoes || [];
    const ehAlvo = m.id === stop.moduloId;
    const ate = ehAlvo ? (stop.tipo === 'desafio' ? licoes.length - 1 : stop.indice) : licoes.length - 1;
    for (let i = 0; i <= ate; i++) for (const k of licoes[i]?.kanji || []) permitidos.add(k);
    if (ehAlvo) break;
  }
  return permitidos;
}
