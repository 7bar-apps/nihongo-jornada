// Teste de nivelamento (Premium): questionário curto que estima a posição do
// aluno e marca unidades como concluídas (+ semeia SRS), liberando o avanço.
import { ehPremium } from '../engine/premium.js';
import { montarNivelamento, estimarPosicao } from '../engine/nivelamento.js';
import { marcarConcluidas, semearCards } from '../progress.js';
import { escapeHtml } from '../ui/ruby.js';

const NIVEIS = ['N4', 'N3', 'N2', 'N1'];

export function mountNivelamento(container, _p, deps) {
  const { ctx } = deps;
  if (!ehPremium(ctx.premium)) { deps.go('/premium'); return; }

  container.innerHTML = `
    <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><h1>Teste de nivelamento</h1></header>
    <p class="sub">Responda algumas questões e pule direto para o seu nível. Pode errar — é só uma estimativa.</p>
    <div class="niveis-escolha">${NIVEIS.map((n) => `<button class="btn secundario" data-nivel="${n}">Testar para ${n}</button>`).join('')}</div>`;
  container.querySelectorAll('[data-nivel]').forEach((b) => b.addEventListener('click', () => rodar(b.dataset.nivel)));

  function rodar(nivel) {
    const { questoes } = montarNivelamento(ctx.content, nivel);
    if (!questoes.length) {
      container.innerHTML = '<p class="aviso">Ainda não há conteúdo suficiente para testar este nível.</p><p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>';
      return;
    }
    let i = 0, acertos = 0;
    function pergunta() {
      if (i >= questoes.length) return fim();
      const q = questoes[i];
      container.innerHTML = `
        <header class="topo"><a class="voltar" href="#/">‹ Mapa</a>
          <div class="barra barra-sessao"><div class="barra-fill" style="width:${Math.round((i / questoes.length) * 100)}%"></div></div>
          <p class="sub">Nivelamento ${nivel} · ${i + 1} de ${questoes.length}</p></header>
        <div class="enunciado"><div class="pergunta">${escapeHtml(q.enunciado)}</div><div class="frase-jp frase-kanji">${escapeHtml(q.prompt)}</div></div>
        <div class="opcoes-grade duas" id="opcoes"></div>`;
      const grade = container.querySelector('#opcoes');
      q.opcoes.forEach((op) => {
        const b = document.createElement('button');
        b.className = 'opcao';
        b.innerHTML = `<span class="opcao-rotulo">${escapeHtml(op)}</span>`;
        b.addEventListener('click', () => {
          if (grade.dataset.r) return;
          grade.dataset.r = '1';
          if (op === q.resposta) acertos += 1;
          i += 1;
          setTimeout(pergunta, 140);
        });
        grade.appendChild(b);
      });
    }
    function fim() {
      const pct = Math.round((acertos / questoes.length) * 100);
      const modulos = (ctx.content.curriculo.modulos || []).map((m) => ctx.content.modulo(m.id) || { id: m.id });
      const { stopIdsConcluir, moduloIdsConcluir } = estimarPosicao(pct, ctx.stops, modulos, nivel);
      const itemIds = moduloIdsConcluir.flatMap((id) => ctx.content.moduleItems(id).map((it) => it.id));
      ctx.progress = semearCards(marcarConcluidas(ctx.progress, stopIdsConcluir), itemIds);
      ctx.save();
      container.innerHTML = `
        <div class="fim">
          <h1>Nivelamento concluído</h1>
          <p class="fim-pct">${pct}%</p>
          <p class="sub">${moduloIdsConcluir.length
            ? `Liberamos ${moduloIdsConcluir.length} unidade(s) e marcamos o conteúdo como revisão.`
            : 'Recomendamos começar do início da trilha.'}</p>
          <p><a class="btn" href="#/">Ir para a trilha</a></p>
        </div>`;
    }
    pergunta();
  }
}
