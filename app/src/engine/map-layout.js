// Layout do mapa da jornada — calcula onde cada parada fica no campo.
// Lógica pura: recebe currículo + paradas e devolve coordenadas.
//
// O tronco sobe em zigue-zague (a primeira parada fica embaixo); cada ramo sai
// do Desafio do módulo que o abre e sobe junto à borda do lado indicado.

const ZIGUEZAGUE = [0.5, 0.62, 0.5, 0.38]; // fração da largura, em ciclo
const BORDA = { direita: 0.86, esquerda: 0.14 };

export function layoutMap(curriculo, stops, { width = 360, stepY = 84, margin = 80 } = {}) {
  const mod = Object.fromEntries(curriculo.modulos.map((m) => [m.id, m]));
  const doModulo = (id) => stops.filter((s) => s.moduloId === id);
  const ehTronco = (s) => mod[s.moduloId].tipo === 'tronco';

  const pos = {}; // stopId -> { x, y } (y ainda sem deslocamento)
  const trilhas = [];

  // ---- tronco (só as paradas PRINCIPAIS: lições e desafio; laterais ficam de fora) ----
  const tronco = stops.filter((s) => ehTronco(s) && !s.lateral);
  tronco.forEach((s, i) => {
    pos[s.id] = { x: Math.round(width * ZIGUEZAGUE[i % ZIGUEZAGUE.length]), y: -i * stepY };
    if (i > 0) trilhas.push({ de: tronco[i - 1].id, para: s.id, tipo: 'tronco' });
  });

  // ---- ramos ----
  for (const m of curriculo.modulos.filter((x) => x.tipo === 'ramo')) {
    const origemId = `${m.requer}-desafio`;
    const origem = pos[origemId];
    if (!origem) continue;
    const x = Math.round(width * (BORDA[m.lado] ?? BORDA.direita));
    const paradas = doModulo(m.id);
    paradas.forEach((s, k) => {
      pos[s.id] = { x, y: origem.y - stepY / 2 - k * stepY };
      trilhas.push({ de: k === 0 ? origemId : paradas[k - 1].id, para: s.id, tipo: 'ramo' });
    });
  }

  // ---- bolinhas laterais: bem para fora (aproveitando o jardim das bordas), com
  // uma altura própria (umas acima, umas abaixo) para cada curva sair diferente.
  const OFFX = Math.round(width * 0.28);
  const VARY = [-30, -18, 18, 30];
  const hashId = (str) => {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  for (const s of stops.filter((x) => x.lateral)) {
    const base = pos[s.parent];
    if (!base) continue;
    const esc = s.tipo === 'escrita';
    // O nome do módulo fica entre a 1ª e a 2ª lição: a lateral da 1ª sai para
    // baixo e a da 2ª para cima, para nenhuma ficar em cima do nome.
    const v = VARY[hashId(s.id) % VARY.length];
    const dy = s.indice === 0 ? Math.abs(v) : s.indice === 1 ? -Math.abs(v) : v;
    pos[s.id] = { x: base.x + (esc ? -OFFX : OFFX), y: base.y + dy };
    trilhas.push({ de: s.parent, para: s.id, tipo: 'lateral' });
  }

  // ---- desloca para caber com margem ----
  const ys = Object.values(pos).map((p) => p.y);
  const desloc = margin - Math.min(...ys);
  const height = Math.max(...ys) + desloc + margin;
  const nodes = stops
    .filter((s) => pos[s.id])
    .map((s) => ({ stopId: s.id, moduloId: s.moduloId, tipo: s.tipo, x: pos[s.id].x, y: pos[s.id].y + desloc }));
  const noDe = Object.fromEntries(nodes.map((n) => [n.stopId, n]));

  // ---- faixas de cenário (módulos consecutivos do tronco com o mesmo cenário) ----
  const grupos = []; // de baixo para cima
  for (const m of curriculo.modulos.filter((x) => x.tipo === 'tronco')) {
    const ysMod = doModulo(m.id).map((s) => noDe[s.id].y);
    const topo = Math.min(...ysMod);
    const base = Math.max(...ysMod);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.cenario === m.cenario) ultimo.topo = topo;
    else grupos.push({ cenario: m.cenario, nivel: m.nivel, topo, base });
  }
  const faixas = grupos.map((g, i) => {
    const acima = grupos[i + 1];
    const abaixo = grupos[i - 1];
    return {
      cenario: g.cenario,
      ...(g.nivel ? { nivel: g.nivel } : {}),
      y0: acima ? Math.round((g.topo + acima.base) / 2) : 0,
      y1: abaixo ? Math.round((abaixo.topo + g.base) / 2) : height,
    };
  });

  // ---- rótulos: junto à primeira parada de cada módulo ----
  const rotulos = curriculo.modulos.map((m) => {
    const primeiro = noDe[doModulo(m.id)[0].id];
    const temLat = doModulo(m.id).some((s) => s.lateral);
    // Módulos de kana têm bolinhas dos dois lados → rótulo acima, centralizado.
    const lado = temLat ? 'topo' : m.tipo === 'ramo' ? 'acima' : primeiro.x >= width / 2 ? 'esquerda' : 'direita';
    return { moduloId: m.id, x: primeiro.x, y: primeiro.y, lado };
  });

  return { width, height, nodes, trilhas, faixas, rotulos };
}
