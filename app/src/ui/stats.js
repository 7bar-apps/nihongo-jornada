// Painel de progresso. statsModel é puro (testável).
import { isMastered, aulaProgress } from '../progress.js';

// Agrega estatísticas a partir do conteúdo e do progresso.
export function statsModel(content, state, index) {
  const vistos = new Set();
  const itens = []; // { id, nivel }
  const porAula = [];

  for (const a of index.aulas) {
    const lista = content.byAula(a.id);
    const ids = lista.map((it) => it.id);
    porAula.push({ id: a.id, titulo: a.titulo, pct: aulaProgress(state, ids) });
    for (const it of lista) {
      if (vistos.has(it.id)) continue;
      vistos.add(it.id);
      itens.push({ id: it.id, nivel: it.nivel });
    }
  }

  const totalItens = itens.length;
  const dominados = itens.filter((it) => isMastered(state, it.id)).length;
  const pctGeral = totalItens ? dominados / totalItens : 0;

  const porNivel = {};
  for (const it of itens) {
    if (!it.nivel) continue;
    porNivel[it.nivel] = porNivel[it.nivel] || { total: 0, dominados: 0 };
    porNivel[it.nivel].total += 1;
    if (isMastered(state, it.id)) porNivel[it.nivel].dominados += 1;
  }

  return { totalItens, dominados, pctGeral, porNivel, porAula };
}

export function mountStats(container, _params, deps) {
  const m = statsModel(deps.ctx.content, deps.ctx.progress, deps.ctx.index);
  const pct = Math.round(m.pctGeral * 100);

  const niveis = Object.keys(m.porNivel).sort();
  const linhasNivel = niveis
    .map((n) => {
      const d = m.porNivel[n];
      const p = Math.round((d.dominados / d.total) * 100);
      return `<div class="stat-linha"><span>${n}</span>
        <div class="barra"><div class="barra-fill" style="width:${p}%"></div></div>
        <span class="cartao-pct">${d.dominados}/${d.total}</span></div>`;
    })
    .join('');

  const linhasAula = m.porAula
    .map((a) => {
      const p = Math.round(a.pct * 100);
      return `<div class="stat-linha"><span>${a.titulo}</span>
        <div class="barra"><div class="barra-fill" style="width:${p}%"></div></div>
        <span class="cartao-pct">${p}%</span></div>`;
    })
    .join('');

  container.innerHTML = `
    <header class="topo">
      <a class="voltar" href="#/">‹ Início</a>
      <h1>Seu progresso</h1>
    </header>
    <div class="stat-destaque">
      <div class="stat-numero">${m.dominados}<span>/${m.totalItens}</span></div>
      <div class="sub">itens dominados (${pct}%)</div>
      <div class="barra barra-grande"><div class="barra-fill" style="width:${pct}%"></div></div>
    </div>
    ${niveis.length ? `<h2 class="stat-sub">Por nível</h2>${linhasNivel}` : ''}
    <h2 class="stat-sub">Por aula</h2>${linhasAula}`;
}
