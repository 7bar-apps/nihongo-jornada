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

// Linha de leitura (furigana) de uma frase: mantém 漢（よみ） só nos grupos já
// ensinados; os outros viram a leitura. Sem kanji restante → undefined (a
// frase já está toda em kana e a linha seria repetida).
export function escritaFuri(texto, permitidos) {
  if (!texto || !texto.includes('（')) return undefined;
  const r = texto.replace(/([一-鿿々]+)（([^）]*)）/g, (todo, kanji, leitura) =>
    (todosPermitidos(kanji, permitidos) ? todo : leitura));
  return r.includes('（') ? r : undefined;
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

// Uma alternativa/resposta de frase: com furigana (降（お）りる) usa escritaFrase;
// texto simples usa o kanji se ensinado, senão a leitura do mapa `leituras`.
function escritaOpcao(texto, leituras, permitidos) {
  if (typeof texto !== 'string') return texto;
  if (texto.includes('（')) return escritaFrase(texto, permitidos);
  if (todosPermitidos(texto, permitidos)) return texto;
  return (leituras && leituras[texto]) || texto;
}

// Cópia dos itens de uma parada com a escrita ajustada aos kanji permitidos.
export function aplicarEscrita(itens, permitidos) {
  const palavra = (it) => (typeof it.char === 'string' || !it.kanji ? it
    : escritaPalavra(it, permitidos) === it.kanji ? it : { ...it, kanji: undefined });
  const frase = (f) => ({
    ...f,
    template: f.furigana ? escritaFrase(f.furigana, permitidos) : f.template,
    furigana: escritaFuri(f.furigana, permitidos),
    resposta: escritaOpcao(f.resposta, f.leituras, permitidos),
    opcoes: (f.opcoes || []).map((o) => escritaOpcao(o, f.leituras, permitidos)),
  });
  return {
    ...itens,
    novos: (itens.novos || []).map(palavra),
    revisao: (itens.revisao || []).map(palavra),
    palavras: (itens.palavras || []).map(palavra),
    frases: (itens.frases || []).map(frase),
  };
}
