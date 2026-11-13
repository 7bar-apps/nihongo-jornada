// Parser do SVG do KanjiVG: extrai o viewBox e o caminho (d) de cada traço,
// na ordem do documento. Puro, sem DOM. Usado por fetch-strokes.mjs.
//
// Formato KanjiVG: <path id="kvg:065e5-s1" kvg:type="…" d="M…"/> — o atributo
// kvg:type fica entre o id e o d, por isso o d é buscado em cada tag de path.

export function parseKanjiSvg(svg) {
  const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1] || '';
  const tracos = [];
  for (const tag of svg.match(/<path\b[^>]*>/g) || []) {
    const d = (tag.match(/\bd="([^"]+)"/) || [])[1];
    if (d) tracos.push(d);
  }
  return { vb, tracos };
}
