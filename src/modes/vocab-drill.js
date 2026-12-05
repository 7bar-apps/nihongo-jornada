// Treino paralelo SÓ de vocabulário de uma lição. Prática livre: sem card de
// gramática, sem fase de ensino, sem frases. Grava o SRS (ajuda as revisões),
// mas NÃO altera a progressão/nota da parada (não chama recordStop).
import { buildVocabDrill, sessionPct } from '../engine/session-builder.js';
import { renderChallenge } from './challenge-view.js';
import { recordResult } from '../progress.js';
import { escapeHtml } from '../ui/ruby.js';

export function mountVocabDrill(container, { stopId }, deps) {
  const { content, stops } = deps.ctx;
  const stop = stops.find((s) => s.id === stopId);
  if (!stop) {
    container.innerHTML = `<p class="aviso">Parada não encontrada.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }

  const modulo = content.curriculo.modulos.find((m) => m.id === stop.moduloId);
  const itens = content.stopItems(stop).novos;
  const byId = content.byId;
  const tituloParada = `${modulo.titulo} · Lição ${stop.indice + 1} · Vocabulário`;

  const salvar = (novoEstado) => {
    deps.ctx.progress = novoEstado;
    deps.ctx.save();
  };

  let desafios = buildVocabDrill(itens, deps.ctx.progress, {});
  let index = 0;
  let acertos = 0;

  if (desafios.length === 0) {
    container.innerHTML = `
      <p class="aviso">Esta lição não tem vocabulário para treinar.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }

  function cabecalho() {
    const pct = Math.round((index / desafios.length) * 100);
    return `
      <header class="topo">
        <a class="voltar" href="#/">‹ Mapa</a>
        <div class="barra barra-sessao"><div class="barra-fill" style="width:${pct}%"></div></div>
        <p class="sub">${escapeHtml(tituloParada)} · ${index + 1} de ${desafios.length}</p>
      </header>`;
  }

  function proximo() {
    index += 1;
    if (index >= desafios.length) fim();
    else tela();
  }

  function tela() {
    const d = desafios[index];
    renderChallenge(container, d, {
      byId,
      pool: itens,
      headerHtml: cabecalho(),
      onDone: (correct) => {
        if (correct) acertos += 1;
        salvar(recordResult(deps.ctx.progress, d.itemId, correct, Date.now()));
        proximo();
      },
    });
  }

  function fim() {
    const pct = sessionPct(acertos, desafios.length);
    container.innerHTML = `
      <div class="fim">
        <h1>Treino de vocabulário</h1>
        <p class="fim-pct">${pct}%</p>
        <p class="sub">Você acertou ${acertos} de ${desafios.length}.</p>
        <p>
          <a class="btn" href="#/">Voltar ao mapa</a>
          <button class="btn secundario" id="denovo">Treinar de novo</button>
        </p>
      </div>`;
    container.querySelector('#denovo').addEventListener('click', () => {
      container.innerHTML = '';
      mountVocabDrill(container, { stopId }, deps);
    });
  }

  tela();
}
