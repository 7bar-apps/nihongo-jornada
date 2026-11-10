// Sessão de prática MISTURADA. Monta a sequência pelo motor puro e renderiza
// cada desafio conforme o tipo (mcq / fill / flash).
import { buildSession } from '../engine/session-builder.js';
import { recordResult } from '../progress.js';
import { renderPrompt } from './fill-blank.js';

const LENGTH = 12;

export function mountSession(container, { aulaId }, deps) {
  const aula = deps.ctx.content.aula(aulaId);
  const items = deps.ctx.content.byAula(aulaId);
  const frases = (aula && aula.frases) || [];
  const desafios = buildSession(items, frases, deps.ctx.progress, Date.now(), { length: LENGTH });

  if (desafios.length === 0) {
    container.innerHTML = `<p class="aviso">Esta aula ainda não tem conteúdo para praticar.</p>
      <p><a class="btn secundario" href="#/">Início</a></p>`;
    return;
  }

  let index = 0;
  let acertos = 0;

  function cabecalho() {
    const pct = Math.round((index / desafios.length) * 100);
    return `
      <header class="topo">
        <a class="voltar" href="#/">‹ Sair</a>
        <div class="barra barra-sessao"><div class="barra-fill" style="width:${pct}%"></div></div>
        <p class="sub">${index + 1} de ${desafios.length}</p>
      </header>`;
  }

  function registrar(id, correct) {
    if (correct) acertos += 1;
    deps.ctx.progress = recordResult(deps.ctx.progress, id, correct, Date.now());
    deps.ctx.save();
  }

  function proximo() {
    index += 1;
    if (index >= desafios.length) fim();
    else tela();
  }

  function tela() {
    const d = desafios[index];
    if (d.kind === 'flash') return telaFlash(d);
    return telaEscolha(d);
  }

  // mcq e fill compartilham a grade de opções.
  function telaEscolha(d) {
    const promptHtml =
      d.kind === 'fill'
        ? `<div class="frase-jp" id="frase">${renderPrompt(d.template)}</div>
           ${d.furigana ? `<div class="frase-furi">${renderPrompt(d.furigana)}</div>` : ''}
           ${d.pt ? `<div class="frase-pt">${d.pt}</div>` : ''}`
        : `<div class="pergunta">${d.enunciado}</div>
           <div class="frase-jp">${d.prompt}</div>`;

    container.innerHTML = `
      ${cabecalho()}
      <div class="enunciado">${promptHtml}</div>
      <div class="opcoes-grade" id="opcoes"></div>`;

    const grade = container.querySelector('#opcoes');
    d.opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      b.textContent = op;
      b.addEventListener('click', () => {
        if (grade.dataset.respondido) return;
        grade.dataset.respondido = '1';
        const correct = op === d.resposta;
        registrar(d.itemId, correct);
        if (correct) {
          b.classList.add('ok');
          if (d.kind === 'fill') {
            const fr = container.querySelector('#frase');
            if (fr) fr.textContent = renderPrompt(d.template, d.resposta);
          }
        } else {
          b.classList.add('erro');
          [...grade.children].find((el) => el.textContent === d.resposta)?.classList.add('ok');
        }
        setTimeout(proximo, correct ? 650 : 1000);
      });
      grade.appendChild(b);
    });
  }

  function telaFlash(d) {
    container.innerHTML = `
      ${cabecalho()}
      <div class="flash" id="flash">
        <div class="flash-frente">${d.frente}</div>
        <div class="flash-verso oculto">${d.verso}</div>
        <p class="dica" id="dica">toque para revelar</p>
      </div>
      <div class="acoes oculto" id="acoes">
        <button class="btn secundario" id="errei">Errei</button>
        <button class="btn" id="acertei">Acertei</button>
      </div>`;

    const flash = container.querySelector('#flash');
    flash.addEventListener('click', () => {
      container.querySelector('.flash-verso').classList.remove('oculto');
      container.querySelector('#dica').classList.add('oculto');
      container.querySelector('#acoes').classList.remove('oculto');
    });
    const responder = (correct) => { registrar(d.itemId, correct); proximo(); };
    container.querySelector('#acertei').addEventListener('click', () => responder(true));
    container.querySelector('#errei').addEventListener('click', () => responder(false));
  }

  function fim() {
    const pct = Math.round((acertos / desafios.length) * 100);
    container.innerHTML = `
      <div class="fim">
        <h1>よくできました！</h1>
        <p class="sub">Você acertou ${acertos} de ${desafios.length} (${pct}%).</p>
        <p>
          <a class="btn" href="#/sessao/${aulaId}">Praticar de novo</a>
          <a class="btn secundario" href="#/">Início</a>
        </p>
      </div>`;
  }

  tela();
}
