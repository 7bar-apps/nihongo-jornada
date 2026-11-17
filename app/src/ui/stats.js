// Painel de progresso da jornada. statsModel é puro (testável).
import { isMastered, aulaProgress, stopInfo } from '../progress.js';
import { escapeHtml } from './ruby.js';
import { statsCaracteres, contagemSituacao, statsTempo, statsDesempenho, revisoesPrevistas, piores, TIPOS_EXERCICIO } from '../engine/estatisticas.js';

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

// ---------- Tela ----------
const fmtTempo = (seg) => {
  const m = Math.round(seg / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
};
const corPct = (pct) => (pct === null ? 'c-novo' : pct >= 85 ? 'c-bom' : pct >= 60 ? 'c-medio' : 'c-ruim');
const detalhe = (x) => `${x.glifo} · ${x.leitura || ''}${x.pt ? ` · ${x.pt}` : ''} — ${x.pct === null ? 'ainda não visto' : `${x.pct}% de acerto (${x.acertos} certos, ${x.erros} erros)`}`;
const celula = (x) => `<button class="cel ${corPct(x.pct)}" data-det="${escapeHtml(detalhe(x))}">${escapeHtml(x.glifo)}</button>`;

// Grade de caracteres coloridos pelo % de acerto; tocar mostra o detalhe.
function gradeHtml(lista, id) {
  return `<div class="grade-car" id="${id}">${lista.map(celula).join('')}</div>
    <p class="grade-det sub" data-det-de="${id}">Toque num caractere para ver o detalhe.</p>`;
}
// Kana em linhas do silabário (uma linha por grupo: あいうえお, かきくけこ…).
function silabarioHtml(lista, id) {
  const grupos = [];
  for (const x of lista) {
    let g = grupos.find((y) => y.grupo === x.grupo);
    if (!g) { g = { grupo: x.grupo, itens: [] }; grupos.push(g); }
    g.itens.push(x);
  }
  return `<div id="${id}">${grupos.map((g) => `<div class="grade-car linha-kana">${g.itens.map(celula).join('')}</div>`).join('')}</div>
    <p class="grade-det sub" data-det-de="${id}">Toque num caractere para ver o detalhe.</p>`;
}
function barrasHtml(porDia) {
  const max = Math.max(60, ...porDia.map((d) => d.s));
  const w = 300, h = 90, bw = w / porDia.length;
  const barras = porDia.map((d, i) => {
    const bh = Math.round((d.s / max) * (h - 14));
    return `<rect x="${(i * bw + 1).toFixed(1)}" y="${h - bh}" width="${(bw - 2).toFixed(1)}" height="${bh}" rx="2"><title>${d.dia.split('-').reverse().slice(0, 2).join('/')}: ${fmtTempo(d.s)}</title></rect>`;
  }).join('');
  return `<svg class="grafico-barras" viewBox="0 0 ${w} ${h}" role="img" aria-label="Minutos de estudo por dia nos últimos 30 dias">${barras}</svg>
    <div class="grafico-legenda sub"><span>há 30 dias</span><span>hoje</span></div>`;
}
const situacaoHtml = (c) => `<div class="situacao"><span class="c-bom">${c.dominado} dominados</span><span class="c-medio">${c.aprendendo} aprendendo</span><span class="c-novo">${c.novo} não vistos</span></div>`;
const piorHtml = (x) => `<li><span class="glifo">${escapeHtml(x.char || x.kanji || x.kana)}</span> ${escapeHtml(x.char ? x.romaji : x.kana)}${x.pt ? ` · ${escapeHtml(x.pt)}` : ''} <span class="c-ruim">${Math.round(x.taxa * 100)}% de erro</span></li>`;

function premiumHtml(content, progress) {
  const agora = Date.now();
  const tempo = statsTempo(progress, agora);
  const desemp = statsDesempenho(progress);
  const rev = revisoesPrevistas(progress.cards, agora);
  const itensK = content.itensKanji();
  const kanji = statsCaracteres(itensK, progress.cards);
  const kanjiN5 = kanji.filter((_, i) => itensK[i].nivel === 'N5');
  const kanjiN4 = kanji.filter((_, i) => itensK[i].nivel === 'N4');
  const comGrupo = (tipo) => content.kana.filter((k) => k.tipo === tipo)
    .map((k) => ({ ...statsCaracteres([k], progress.cards)[0], grupo: k.grupo }));
  const hira = comGrupo('hiragana'), kata = comGrupo('katakana');
  const vocab = statsCaracteres(content.itensVocab(), progress.cards);
  const pioresK = piores(progress.cards, itensK, 10);
  const pioresV = piores(progress.cards, [...content.itensVocab(), ...content.kana], 10);
  const simul = (progress.simulados || []).slice(-5).reverse();
  const tipos = Object.entries(desemp.porTipo).sort((a, b) => b[1][1] - a[1][1]);
  const linhaTipo = ([t, [a, n]]) => {
    const pc = n ? Math.round((a / n) * 100) : 0;
    return `<div class="stat-linha"><span>${TIPOS_EXERCICIO[t] || t}</span><div class="barra"><div class="barra-fill" style="width:${pc}%"></div></div><span class="cartao-pct">${pc}%</span></div>`;
  };
  const linhaSimulado = (r) => `<div class="stat-linha"><span>${r.nivel} · ${new Date(r.t).toLocaleDateString('pt-BR')}</span><span class="${r.aprovado ? 'c-bom' : 'c-ruim'}">${r.total}/180 · ${r.aprovado ? 'aprovado' : 'reprovado'}</span></div>`;

  return `
    <div class="stat-cards">
      <div class="stat-card"><strong>${fmtTempo(tempo.totalS)}</strong><span>tempo total</span></div>
      <div class="stat-card"><strong>${fmtTempo(tempo.semanaS)}</strong><span>nos últimos 7 dias</span></div>
      <div class="stat-card"><strong>🔥 ${tempo.sequencia}</strong><span>dias seguidos (recorde ${tempo.recorde})</span></div>
      <div class="stat-card"><strong>${desemp.pct}%</strong><span>de acerto em ${desemp.sessoes} sessões</span></div>
      <div class="stat-card"><strong>${fmtTempo(tempo.mediaDiaS)}</strong><span>por dia estudado</span></div>
      <div class="stat-card"><strong>${tempo.horaPico === null ? '—' : `${tempo.horaPico}h`}</strong><span>horário em que mais estuda</span></div>
    </div>
    <h2 class="stat-sub">Tempo de estudo (30 dias)</h2>${barrasHtml(tempo.porDia)}
    ${tipos.length ? `<h2 class="stat-sub">Acerto por tipo de exercício</h2>${tipos.map(linhaTipo).join('')}` : ''}
    <h2 class="stat-sub">Revisões</h2>
    <p>${rev.hoje} ${rev.hoje === 1 ? 'item para revisar' : 'itens para revisar'} hoje · ${rev.semana} nos próximos 7 dias.</p>
    <p><a class="btn" href="#/treino">🎯 Treinar meus erros</a></p>
    <h2 class="stat-sub">Kanji N5</h2>${situacaoHtml(contagemSituacao(kanjiN5))}${gradeHtml(kanjiN5, 'g-n5')}
    <h2 class="stat-sub">Kanji N4</h2>${situacaoHtml(contagemSituacao(kanjiN4))}${gradeHtml(kanjiN4, 'g-n4')}
    ${pioresK.length ? `<h3 class="stat-sub3">Os kanji que você mais erra</h3><ol class="lista-piores">${pioresK.map(piorHtml).join('')}</ol>` : ''}
    <h2 class="stat-sub">Hiragana</h2>${situacaoHtml(contagemSituacao(hira))}${silabarioHtml(hira, 'g-hira')}
    <h2 class="stat-sub">Katakana</h2>${situacaoHtml(contagemSituacao(kata))}${silabarioHtml(kata, 'g-kata')}
    <h2 class="stat-sub">Vocabulário</h2>${situacaoHtml(contagemSituacao(vocab))}
    ${pioresV.length ? `<h3 class="stat-sub3">Palavras e kana que você mais erra</h3><ol class="lista-piores">${pioresV.map(piorHtml).join('')}</ol>` : ''}
    <h2 class="stat-sub">Simulados JLPT</h2>
    ${simul.length ? simul.map(linhaSimulado).join('') : '<p class="sub">Você ainda não fez nenhum simulado. <a href="#/simulados">Fazer um agora</a></p>'}`;
}

export function mountStats(container, _params, deps) {
  const { content, progress, premium } = deps.ctx;
  const m = statsModel(content, progress);
  const pctParadas = m.totalParadas ? Math.round((m.paradasConcluidas / m.totalParadas) * 100) : 0;
  const ehPremium = !!(premium && premium.ativo);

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
    <section class="stat-premium${ehPremium ? '' : ' bloqueado'}">
      <h2 class="stat-sub">金 Estatísticas completas</h2>
      ${ehPremium ? '' : '<div class="bloqueio"><p>Veja seu % de acerto em cada kanji, hiragana e katakana, tempo de estudo, sequência de dias e treine seus erros.</p><a class="btn" href="#/premium">Ver com Premium</a></div>'}
      <div class="stat-premium-corpo"${ehPremium ? '' : ' aria-hidden="true" inert'}>${premiumHtml(content, progress)}</div>
    </section>
    <h2 class="stat-sub">Paradas por módulo</h2>${linhas}`;

  // Detalhe do caractere tocado, logo abaixo da grade.
  container.querySelectorAll('.cel[data-det]').forEach((b) => b.addEventListener('click', () => {
    const grade = b.closest('[id]');
    const out = container.querySelector(`[data-det-de="${grade.id}"]`);
    if (out) out.textContent = b.dataset.det;
  }));
}
