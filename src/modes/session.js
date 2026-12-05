// Sessão de uma PARADA da jornada. Fluxo: card de gramática (na 1ª lição do
// módulo) → ensino dos itens novos → prática misturada → resultado gravado na
// parada. Furigana aparece em cima do kanji, menos quando a leitura é a resposta.
import { buildStopSession, selectNewItems, teachOptions, sessionPct } from '../engine/session-builder.js';
import { recordResult, recordStop, stopInfo, PASS_PCT } from '../progress.js';
import { renderChallenge, makeOptionFiller } from './challenge-view.js';
import { ruby, escapeHtml } from '../ui/ruby.js';
import { speakSequence } from '../ui/speak.js';
import { grammarCardHtml } from '../ui/grammar-card.js';

const LENGTH = 12;
const TEACH_CAP = 8;
const falarJa = (texto) => speakSequence([{ text: texto, lang: 'ja-JP' }]);
const ehKana = (it) => typeof it.char === 'string';

export function mountSession(container, { stopId }, deps) {
  const { content, stops } = deps.ctx;
  const stop = stops.find((s) => s.id === stopId);
  if (!stop) {
    container.innerHTML = `<p class="aviso">Parada não encontrada.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }

  const modulo = content.curriculo.modulos.find((m) => m.id === stop.moduloId);
  const itens = content.stopItems(stop);
  const pool = [...itens.novos, ...itens.revisao];
  const byId = content.byId;
  const romajiOn = deps.ctx.progress.settings.romaji;
  const tituloParada = `${modulo.titulo} · ${stop.tipo === 'desafio' ? 'Desafio' : `Lição ${stop.indice + 1}`}`;

  // Preenche os botões de opção (cartões com emoji + furigana) a partir do pool.
  const preencherOpcao = makeOptionFiller(pool);

  const salvar = (novoEstado) => {
    deps.ctx.progress = novoEstado;
    deps.ctx.save();
  };
  const topo = (sub) => `
    <header class="topo">
      <a class="voltar" href="#/">‹ Mapa</a>
      <p class="sub">${escapeHtml(tituloParada)}${sub ? ` · ${sub}` : ''}</p>
    </header>`;

  // ---------- FASE 0: GRAMÁTICA (só na 1ª lição do módulo) ----------
  function gramatica() {
    const html = stop.indice === 0 ? grammarCardHtml(content.gramatica(stop.moduloId), byId) : '';
    if (!html) return ensinar();
    container.innerHTML = `${topo('')}${html}
      <div class="rodape-fixo"><button class="btn" id="continuar">Começar a lição →</button></div>`;
    container.querySelector('#continuar').addEventListener('click', ensinar);
  }

  // ---------- FASE 1: ENSINO dos itens novos ----------
  const aEnsinar = selectNewItems(itens.novos, deps.ctx.progress, TEACH_CAP);
  let iEnsino = 0;

  function ensinar() {
    if (iEnsino >= aEnsinar.length) return praticar();
    const it = aEnsinar[iEnsino];
    const kana = ehKana(it);
    const frente = kana ? it.char : it.kanji || it.kana;
    const som = kana ? it.char : it.kana;
    const correta = kana ? it.romaji : it.pt;
    const opcoes = teachOptions(it, pool);

    container.innerHTML = `
      ${topo(`Aprendendo ${iEnsino + 1} de ${aEnsinar.length}`)}
      <div class="ensino">
        <p class="ensino-rotulo">${kana ? 'Caractere novo' : 'Palavra nova'}</p>
        <button class="ensino-palavra${kana ? ' ensino-kana' : ''}" id="palavra" title="Ver a resposta">
          ${kana ? escapeHtml(frente) : ruby(frente, frente !== it.kana ? it.kana : null)}
        </button>
        ${!kana && romajiOn && it.romaji ? `<div class="ensino-romaji espiar oculto">${escapeHtml(it.romaji)}</div>` : ''}
        <div class="ensino-pt espiar oculto">${escapeHtml(correta)}</div>
        <button class="btn secundario" id="ouvir">🔊 Ouvir</button>
      </div>
      <p class="sub ensino-instr">${kana ? 'Que som é este?' : 'Qual é a tradução?'} (toque no ${kana ? 'caractere' : 'kanji'} para espiar)</p>
      <div class="opcoes-grade duas" id="opcoes"></div>
      <div class="rodape-fixo oculto" id="cont"><button class="btn" id="continuar">Continuar →</button></div>`;

    falarJa(som);
    container.querySelector('#ouvir').addEventListener('click', () => falarJa(som));

    // Romaji e tradução só aparecem ao passar por cima / tocar.
    const palavra = container.querySelector('#palavra');
    const espiaveis = [...container.querySelectorAll('.espiar')];
    const mostrar = () => espiaveis.forEach((el) => el.classList.remove('oculto'));
    const esconder = () => espiaveis.forEach((el) => { if (!el.dataset.fixo) el.classList.add('oculto'); });
    const fixar = () => espiaveis.forEach((el) => { el.dataset.fixo = '1'; el.classList.remove('oculto'); });
    palavra.addEventListener('mouseenter', mostrar);
    palavra.addEventListener('mouseleave', esconder);
    palavra.addEventListener('click', fixar);

    const grade = container.querySelector('#opcoes');
    opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      preencherOpcao(b, op, kana ? 'texto' : 'pt');
      b.addEventListener('click', () => {
        if (grade.dataset.respondido) return;
        grade.dataset.respondido = '1';
        const correct = op === correta;
        // grava o SRS do item; o ensino não entra na nota da parada
        salvar(recordResult(deps.ctx.progress, it.id, correct, Date.now()));
        fixar();
        if (correct) b.classList.add('ok');
        else {
          b.classList.add('erro');
          [...grade.children].find((el) => el.dataset.valor === correta)?.classList.add('ok');
        }
        container.querySelector('#cont').classList.remove('oculto');
      });
      grade.appendChild(b);
    });

    container.querySelector('#continuar').addEventListener('click', () => {
      iEnsino += 1;
      ensinar();
    });
  }

  // ---------- FASE 2: PRÁTICA MISTURADA ----------
  let desafios = [];
  let index = 0;
  let acertos = 0;

  function praticar() {
    // Da lição, entram só os itens já vistos (inclui os recém-ensinados).
    const vistos = itens.novos.filter((it) => deps.ctx.progress.cards[it.id]).map((it) => it.id);
    desafios = buildStopSession(itens, deps.ctx.progress, Date.now(), { length: LENGTH, apenas: vistos });
    index = 0;
    acertos = 0;
    if (desafios.length === 0) return fim();
    tela();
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

  function registrar(id, correct) {
    if (correct) acertos += 1;
    salvar(recordResult(deps.ctx.progress, id, correct, Date.now()));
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
      pool,
      headerHtml: cabecalho(),
      onDone: (correct) => {
        registrar(d.itemId, correct);
        proximo();
      },
    });
  }

  // ---------- RESULTADO ----------
  function fim() {
    const pct = sessionPct(acertos, desafios.length);
    const faltam = itens.novos.filter((it) => !deps.ctx.progress.cards[it.id]).length;
    const jaConcluida = stopInfo(deps.ctx.progress, stop.id).concluida;
    salvar(recordStop(deps.ctx.progress, stop.id, pct, faltam === 0));
    const concluida = stopInfo(deps.ctx.progress, stop.id).concluida;

    let titulo, texto, botao;
    if (concluida && !jaConcluida) {
      titulo = 'Parada concluída';
      texto = stop.tipo === 'desafio'
        ? `Você venceu o desafio de ${modulo.titulo}. Novos caminhos se abriram no mapa.`
        : 'O caminho até a próxima parada está aberto.';
      botao = null;
    } else if (concluida) {
      titulo = 'Boa revisão';
      texto = 'Esta parada já estava concluída.';
      botao = 'Refazer';
    } else if (pct >= PASS_PCT) {
      titulo = 'Muito bem';
      texto = `Ainda faltam ${faltam} ${faltam === 1 ? 'item' : 'itens'} desta lição para concluir a parada.`;
      botao = 'Continuar a lição';
    } else {
      titulo = 'Quase lá';
      texto = `Para concluir a parada é preciso acertar ${PASS_PCT}%.`;
      botao = 'Tentar de novo';
    }

    container.innerHTML = `
      <div class="fim">
        <h1>${titulo}</h1>
        <p class="fim-pct">${pct}%</p>
        <p class="sub">Você acertou ${acertos} de ${desafios.length}. ${texto}</p>
        <p>
          <a class="btn" href="#/">Voltar ao mapa</a>
          ${botao ? `<button class="btn secundario" id="denovo">${botao}</button>` : ''}
        </p>
      </div>`;
    container.querySelector('#denovo')?.addEventListener('click', () => {
      container.innerHTML = '';
      mountSession(container, { stopId }, deps);
    });
  }

  gramatica();
}
