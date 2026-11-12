// Painel de progresso da jornada. statsModel é puro (testável).
import { isMastered, aulaProgress, stopInfo } from '../progress.js';
import { escapeHtml } from './ruby.js';

// Agrega itens dominados e paradas concluídas, no geral e por módulo.
export function statsModel(content, state) {
  const vistos = new Set();
  let totalParadas = 0;
  let paradasConcluidas = 0;

  const porModulo = content.curriculo.modulos.map((m) => {
    const ids = content.moduleItems(m.id).map((it) => it.id);
    ids.forEach((id) => vistos.add(id));
    const mod = content.modulo(m.id);
    const paradas = [...((mod && mod.licoes) || []).map((l) => l.id), `${m.id}-desafio`];
    const feitas = paradas.filter((id) => stopInfo(state, id).concluida).length;
    totalParadas += paradas.length;
    paradasConcluidas += feitas;
    return { id: m.id, titulo: m.titulo, paradasConcluidas: feitas, totalParadas: paradas.length, pct: aulaProgress(state, ids) };
  });

  const totalItens = vistos.size;
  const dominados = [...vistos].filter((id) => isMastered(state, id)).length;
  return {
    totalItens,
    dominados,
    pctGeral: totalItens ? dominados / totalItens : 0,
    totalParadas,
    paradasConcluidas,
    porModulo,
  };
}

export function mountStats(container, _params, deps) {
  const m = statsModel(deps.ctx.content, deps.ctx.progress);
  const pctParadas = m.totalParadas ? Math.round((m.paradasConcluidas / m.totalParadas) * 100) : 0;

  const linhas = m.porModulo
    .map((a) => {
      const p = a.totalParadas ? Math.round((a.paradasConcluidas / a.totalParadas) * 100) : 0;
      return `<div class="stat-linha"><span>${escapeHtml(a.titulo)}</span>
        <div class="barra"><div class="barra-fill" style="width:${p}%"></div></div>
        <span class="cartao-pct">${a.paradasConcluidas}/${a.totalParadas}</span></div>`;
    })
    .join('');

  container.innerHTML = `
    <header class="topo">
      <a class="voltar" href="#/">‹ Mapa</a>
      <h1>Seu progresso</h1>
    </header>
    <div class="stat-destaque">
      <div class="stat-numero">${m.paradasConcluidas}<span>/${m.totalParadas}</span></div>
      <div class="sub">paradas concluídas (${pctParadas}%)</div>
      <div class="barra barra-grande"><div class="barra-fill" style="width:${pctParadas}%"></div></div>
    </div>
    <div class="stat-destaque">
      <div class="stat-numero">${m.dominados}<span>/${m.totalItens}</span></div>
      <div class="sub">palavras e caracteres dominados</div>
    </div>
    <h2 class="stat-sub">Paradas por módulo</h2>${linhas}`;
}
