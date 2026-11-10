// Sessão de prática. Começa ENSINANDO as palavras novas (emoji + furigana +
// áudio) e depois entra na prática MISTURADA. Furigana aparece em cima do kanji
// em todas as telas, menos quando a leitura é a própria resposta.
import { buildSession, selectNewItems, teachOptions } from '../engine/session-builder.js';
import { recordResult } from '../progress.js';
import { renderPrompt } from './fill-blank.js';
import { ruby } from '../ui/ruby.js';
import { speakSequence } from '../ui/speak.js';

const falarJa = (texto) => speakSequence([{ text: texto, lang: 'ja-JP' }]);

const LENGTH = 12;
const TEACH_CAP = 6;

export function mountSession(container, { aulaId }, deps) {
  const aula = deps.ctx.content.aula(aulaId);
  const items = deps.ctx.content.byAula(aulaId);
  const frases = (aula && aula.frases) || [];
  const byId = (id) => deps.ctx.content.byId(id);
  const romajiOn = deps.ctx.progress.settings.romaji;

  // Mapa palavra→leitura, para pôr furigana nas opções em japonês.
  const readingMap = {};
  for (const it of items) {
    const w = it.kanji || it.kana;
    if (it.kana) readingMap[w] = it.kana;
  }
  const rubyWord = (w) => ruby(w, readingMap[w]);

  const teachList = selectNewItems(items, deps.ctx.progress, TEACH_CAP);
  const desafios = buildSession(items, frases, deps.ctx.progress, Date.now(), { length: LENGTH });

  if (desafios.length === 0 && teachList.length === 0) {
    container.innerHTML = `<p class="aviso">Esta aula ainda não tem conteúdo para praticar.</p>
      <p><a class="btn secundario" href="#/">Início</a></p>`;
    return;
  }

  let acertos = 0;

  // ---------- FASE 1: ENSINO ----------
  let teachIndex = 0;
  function teach() {
    if (teachIndex >= teachList.length) return praticar();
    const it = teachList[teachIndex];
    const frente = it.kanji || it.kana;
    const opcoes = teachOptions(it, items);

    container.innerHTML = `
      <header class="topo">
        <a class="voltar" href="#/">‹ Sair</a>
        <p class="sub">Aprendendo ${teachIndex + 1} de ${teachList.length}</p>
      </header>
      <div class="ensino">
        <div class="ensino-emoji">${it.emoji || '📘'}</div>
        <button class="ensino-palavra" id="palavra" title="Ver a tradução">
          ${ruby(frente, frente !== it.kana ? it.kana : null)}
        </button>
        ${romajiOn && it.romaji ? `<div class="ensino-romaji espiar oculto">${it.romaji}</div>` : ''}
        <div class="ensino-pt espiar oculto" id="pt">${it.pt}</div>
        <button class="btn secundario" id="ouvir">🔊 Ouvir</button>
      </div>
      <p class="sub ensino-instr">Qual é a tradução? (toque no kanji para espiar)</p>
      <div class="opcoes-grade" id="opcoes"></div>
      <div class="acoes-centro oculto" id="cont">
        <button class="btn" id="continuar">Continuar →</button>
      </div>`;

    falarJa(it.kana); // fala só em japonês, automaticamente
    container.querySelector('#ouvir').addEventListener('click', () => falarJa(it.kana));

    // Romaji e tradução só aparecem ao passar por cima / tocar no kanji (furigana).
    const palavra = container.querySelector('#palavra');
    const espiaveis = [...container.querySelectorAll('.espiar')];
    const mostrar = () => espiaveis.forEach((el) => el.classList.remove('oculto'));
    const esconder = () => espiaveis.forEach((el) => { if (!el.dataset.fixo) el.classList.add('oculto'); });
    const fixar = () => espiaveis.forEach((el) => { el.dataset.fixo = '1'; el.classList.remove('oculto'); });
    palavra.addEventListener('mouseenter', mostrar);
    palavra.addEventListener('mouseleave', esconder);
    palavra.addEventListener('click', fixar);

    // 4 quadros de opção.
    const grade = container.querySelector('#opcoes');
    const cont = container.querySelector('#cont');
    opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      b.textContent = op;
      b.addEventListener('click', () => {
        if (grade.dataset.respondido) return;
        grade.dataset.respondido = '1';
        const correct = op === it.pt;
        // grava o progresso (sem mexer no placar da prática)
        deps.ctx.progress = recordResult(deps.ctx.progress, it.id, correct, Date.now());
        deps.ctx.save();
        fixar(); // revela romaji + tradução
        if (correct) {
          b.classList.add('ok');
        } else {
          b.classList.add('erro');
          [...grade.children].find((el) => el.textContent === it.pt)?.classList.add('ok');
        }
        cont.classList.remove('oculto');
      });
      grade.appendChild(b);
    });

    container.querySelector('#continuar').addEventListener('click', () => {
      teachIndex += 1;
      teach();
    });
  }

  // ---------- FASE 2: PRÁTICA MISTURADA ----------
  let index = 0;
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

  function praticar() {
    index = 0;
    if (desafios.length === 0) return fim();
    tela();
  }

  function tela() {
    const d = desafios[index];
    if (d.kind === 'flash') return telaFlash(d);
    return telaEscolha(d);
  }

  // Monta o enunciado conforme o tipo, aplicando furigana onde cabe.
  function promptHtmlDe(d) {
    if (d.kind === 'fill') {
      return `<div class="frase-jp" id="frase">${renderPrompt(d.template)}</div>
        ${d.furigana ? `<div class="frase-furi">${renderPrompt(d.furigana)}</div>` : ''}
        ${d.pt ? `<div class="frase-pt">${d.pt}</div>` : ''}`;
    }
    // mcq: jp-pt mostra a palavra com furigana; reading NÃO (a leitura é a resposta)
    let promptHtml;
    if (d.lado === 'jp-pt') {
      const it = byId(d.itemId);
      promptHtml = `<div class="frase-jp">${it ? ruby(d.prompt, d.prompt !== it.kana ? it.kana : null) : d.prompt}</div>`;
    } else if (d.lado === 'reading') {
      promptHtml = `<div class="frase-jp">${d.prompt}</div>`; // sem furigana de propósito
    } else {
      promptHtml = `<div class="frase-jp">${d.prompt}</div>`; // pt-jp: prompt é português
    }
    return `<div class="pergunta">${d.enunciado}</div>${promptHtml}`;
  }

  function telaEscolha(d) {
    container.innerHTML = `
      ${cabecalho()}
      <div class="enunciado">${promptHtmlDe(d)}</div>
      <div class="opcoes-grade" id="opcoes"></div>`;

    const grade = container.querySelector('#opcoes');
    // Nas opções em japonês (pt-jp) pomos furigana; nas demais, texto simples.
    const comFurigana = d.kind === 'mcq' && d.lado === 'pt-jp';

    d.opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      if (comFurigana) b.innerHTML = rubyWord(op);
      else b.textContent = op;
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
          [...grade.children].find((el) => (el.textContent || '').trim() === d.resposta)?.classList.add('ok');
        }
        setTimeout(proximo, correct ? 650 : 1050);
      });
      grade.appendChild(b);
    });
  }

  function telaFlash(d) {
    const it = byId(d.itemId);
    const frenteHtml = it ? ruby(d.frente, d.frente !== it.kana ? it.kana : null) : d.frente;
    container.innerHTML = `
      ${cabecalho()}
      <div class="flash" id="flash">
        <div class="flash-frente">${frenteHtml}</div>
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
      if (it) speakSequence([{ text: it.kana, lang: 'ja-JP' }]);
    });
    const responder = (correct) => { registrar(d.itemId, correct); proximo(); };
    container.querySelector('#acertei').addEventListener('click', () => responder(true));
    container.querySelector('#errei').addEventListener('click', () => responder(false));
  }

  function fim() {
    const pct = desafios.length ? Math.round((acertos / desafios.length) * 100) : 0;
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

  // Começa ensinando (se houver novos) e depois pratica.
  teach();
}
