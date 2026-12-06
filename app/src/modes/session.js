// Sessão de uma PARADA da jornada. Fluxo: card de gramática (na 1ª lição do
// módulo) → ensino dos itens novos → prática misturada → resultado gravado na
// parada. Furigana aparece em cima do kanji, menos quando a leitura é a resposta.
import { buildStopSession, buildVocabDrill, buildEscritaDrill, selectNewItems, teachOptions, sessionPct, escondeLeituraOpcao } from '../engine/session-builder.js';
import { recordResult, recordStop, stopInfo, PASS_PCT, nivelDe, NIVEL_MAX, registrarSessao, segundosSessao } from '../progress.js';
import { tipoExercicio } from '../engine/estatisticas.js';
import { renderPrompt } from './fill-blank.js';
import { toKana, respostaCerta, normalizarResposta } from '../engine/romaji-kana.js';
import { escapeHtml, leituraHint, kanaToRomaji, rotuloOpcao } from '../ui/ruby.js';
import { speakSequence } from '../ui/speak.js';
import { grammarCardHtml } from '../ui/grammar-card.js';
import { renderWrite } from '../ui/write-canvas.js';
import { pedidoRecompensa, textoGanho } from '../engine/recompensa.js';
import { aplicarEscrita } from '../engine/kanji-gate.js';
import { textoRevelado } from '../ui/feedback.js';
import { fraseIncentivo } from '../engine/mascote.js';
import { rostoFaixa } from '../ui/mascote-svg.js';
import { mostrarDoacaoFim } from '../engine/doacao-fim.js';
import { abrirLateral } from '../ui/laterais.js';

const LENGTH = 12;
const TEACH_CAP = 8;
const falarJa = (texto) => speakSequence([{ text: texto, lang: 'ja-JP' }]);
const ehKana = (it) => typeof it.char === 'string';

export function mountSession(container, { stopId, treino }, deps) {
  const { content, stops } = deps.ctx;
  // Treino dos erros (grátis): parada virtual com os itens que você mais erra.
  const ehTreino = stopId === 'treino';
  // Treino paralelo de uma lição (só vocabulário / só escrita): usa a parada real
  // (itens e título), mas sem gramática/ensino e sem gravar progressão.
  const ehTreinoDrill = treino === 'vocab' || treino === 'escrita';
  const stop = ehTreino ? { id: 'treino', moduloId: null, tipo: 'treino', indice: -1, titulo: 'Treino dos erros' }
    : stops.find((s) => s.id === stopId);
  if (!stop) {
    container.innerHTML = `<p class="aviso">Parada não encontrada.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }

  if (!ehTreino) deps.ctx.ultimaParada = stop.id; // o mapa volta com o personagem aqui
  // Nível de domínio ANTES desta sessão: 0 = 1ª vez (fácil); sobe a cada conclusão.
  const nivelSessao = nivelDe(stopInfo(deps.ctx.progress, stop.id));
  const modulo = ehTreino ? { titulo: 'Treino dos erros' } : content.curriculo.modulos.find((m) => m.id === stop.moduloId);
  // Palavras e frases já com a escrita ajustada: kanji só depois de ensinado.
  const brutos = ehTreino ? content.treinoItems(deps.ctx.progress, stops) : content.stopItems(stop);
  if (ehTreino && brutos.revisao.length < 3) {
    container.innerHTML = `<header class="topo"><a class="voltar" href="#/progresso">‹ Progresso</a><h1>🎯 Treino dos erros</h1></header>
      <p class="aviso">Você ainda quase não errou nada! Continue a jornada e volte aqui para treinar o que errar.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
    return;
  }
  const itens = aplicarEscrita(brutos, brutos.permitidos);
  const fraseVisivel = (id) => {
    const f = content.byId(id);
    return f && f.template ? aplicarEscrita({ frases: [f] }, brutos.permitidos).frases[0] : f;
  };
  const pool = [...itens.novos, ...itens.revisao];
  // Fallback de distratores (todo o módulo + kana), para o ensino sempre ter 4
  // alternativas mesmo quando a parada tem poucos itens novos.
  const fallbackEnsino = ehTreino ? pool
    : [...((content.modulo(stop.moduloId) || {}).vocab || []), ...content.kana];
  const byId = content.byId;
  const romajiOn = deps.ctx.progress.settings.romaji;
  const rotuloParada = stop.tipo === 'desafio' ? 'Desafio'
    : ehTreino ? 'os itens que você mais erra'
    : ehTreinoDrill ? `Lição ${stop.indice + 1} · ${treino === 'escrita' ? 'Escrita' : 'Vocabulário'}`
    : `Lição ${stop.indice + 1}`;
  const tituloParada = `${modulo.titulo} · ${rotuloParada}`;

  // Mapa palavra→leitura, para pôr furigana nas opções em japonês.
  const readingMap = {};
  for (const it of pool) {
    if (!ehKana(it) && it.kana) readingMap[it.kanji || it.kana] = it.kana;
  }
  // Opções viram cartões com desenho quando correspondem a uma palavra com emoji.
  // tipo: 'pt' (traduções), 'jp' (palavras em japonês) ou 'texto' (sem desenho).
  const porPt = {};
  const porPalavra = {};
  for (const it of pool) {
    if (ehKana(it)) continue;
    porPt[it.pt] = it;
    porPalavra[it.kanji || it.kana] = it;
  }
  function preencherOpcao(botao, op, tipo, lado) {
    const it = tipo === 'pt' ? porPt[op] : tipo === 'jp' ? porPalavra[op] : null;
    // Opções em japonês (jp ou texto) revelam a leitura no hover: kanji → hiragana
    // (quando conhecida) e kana → romaji. Em 'romaji-kana' a leitura É a resposta,
    // então `escondeLeituraOpcao` a oculta. Opções em português (pt) ficam puras.
    const rotulo = (tipo === 'jp' || tipo === 'texto')
      ? rotuloOpcao(op, { kana: readingMap[op], esconder: escondeLeituraOpcao(lado) })
      : escapeHtml(op);
    botao.dataset.valor = op;
    // Japonês (kanji/kana) nas opções em letra maior, para ler bem o kanji.
    const jp = tipo === 'jp' || (tipo === 'texto' && /[぀-ヿ一-鿿]/.test(op));
    const cls = jp ? 'opcao-rotulo rotulo-jp' : 'opcao-rotulo';
    if (it && it.emoji) {
      botao.classList.add('com-figura');
      botao.innerHTML = `<span class="opcao-figura" aria-hidden="true">${it.emoji}</span><span class="${cls}">${rotulo}</span>`;
    } else {
      botao.innerHTML = `<span class="${cls}">${rotulo}</span>`;
    }
  }

  const salvar = (novoEstado) => {
    deps.ctx.progress = novoEstado;
    deps.ctx.save();
  };
  const topo = (sub) => `
    <header class="topo topo-sessao">
      <a class="voltar" href="#/" aria-label="Voltar ao mapa">‹</a>
      <p class="sub">${escapeHtml(tituloParada)}${sub ? ` · ${sub}` : ''}</p>
    </header>`;

  // ---------- FASE 0: GRAMÁTICA (só na 1ª lição do módulo) ----------
  function gramatica() {
    const html = stop.indice === 0 ? grammarCardHtml(content.gramatica(stop.moduloId), fraseVisivel, { cena: (content.modulo(stop.moduloId) || {}).cena, permitidos: brutos.permitidos }) : '';
    if (!html) return ensinar();
    container.innerHTML = `${topo('')}${html}
      <div class="rodape-fixo"><button class="btn" id="continuar">Começar a lição →</button></div>`;
    container.querySelector('#continuar').addEventListener('click', ensinar);
  }

  // ---------- FASE 1: ENSINO dos itens novos ----------
  // Na lição de kana, depois dos caracteres, ensina as palavras novas da lição
  // (só depois disso elas entram nos exercícios de pares/tradução).
  const aEnsinar = [
    ...selectNewItems(itens.novos, deps.ctx.progress, TEACH_CAP),
    ...(stop.tipo === 'licao' ? selectNewItems(itens.palavras || [], deps.ctx.progress, 5) : []),
  ];
  let iEnsino = 0;

  function ensinar() {
    if (iEnsino >= aEnsinar.length) return praticar();
    const it = aEnsinar[iEnsino];
    const kana = ehKana(it);
    const frente = kana ? it.char : it.kanji || it.kana;
    const som = kana ? it.char : it.kana;
    const correta = kana ? it.romaji : it.pt;
    const opcoes = teachOptions(it, pool, undefined, fallbackEnsino);

    container.innerHTML = `
      ${cabecalho()}
      <div class="ensino">
        <p class="ensino-rotulo">${kana ? 'Caractere novo' : 'Palavra nova'}</p>
        <button class="ensino-palavra${kana ? ' ensino-kana' : ''}" id="palavra" title="Ver a resposta">
          ${kana ? escapeHtml(frente) : leituraHint(frente, { kana: it.kana })}
        </button>
        ${!kana && romajiOn && it.romaji ? `<div class="ensino-romaji espiar oculto">${escapeHtml(it.romaji)}</div>` : ''}
        <div class="ensino-pt oculto" id="ensino-pt">${escapeHtml(correta)}</div>
        <button class="btn secundario" id="ouvir">🔊 Ouvir</button>
      </div>
      <div class="opcoes-grade duas" id="opcoes"></div>
      <div class="rodape-fixo oculto" id="cont"><button class="btn" id="continuar">Continuar →</button></div>`;

    falarJa(som);
    container.querySelector('#ouvir').addEventListener('click', () => falarJa(som));

    // Ao passar por cima / tocar aparece só a dica (romaji); a tradução é a
    // resposta e só aparece depois de responder.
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
        container.querySelector('#ensino-pt')?.classList.remove('oculto');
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
    if (treino === 'vocab') {
      desafios = buildVocabDrill(itens, deps.ctx.progress, { length: LENGTH });
    } else if (treino === 'escrita') {
      desafios = buildEscritaDrill(itens, content.strokes, {});
    } else {
      const vistos = itens.novos.filter((it) => deps.ctx.progress.cards[it.id]).map((it) => it.id);
      const ehKanaMod = (content.modulo(stop.moduloId) || {}).fonte === 'kana';
      const opts = { length: LENGTH, apenas: vistos, nivel: nivelSessao, desafio: stop.tipo === 'desafio', strokes: content.strokes };
      if (ehKanaMod) {
        // Lição de kana na trilha: teste de reconhecimento mais longo (2 sentidos + revisão).
        opts.kanaLicao = true;
        opts.length = 16;
      }
      // Módulos temáticos mantêm a escrita misturada (reforçada no construtor).
      desafios = buildStopSession(itens, deps.ctx.progress, Date.now(), opts);
    }
    index = 0;
    acertos = 0;
    if (desafios.length === 0) return ehTreinoDrill ? vazioTreino() : fim();
    tela();
  }

  // Treino paralelo sem material (acesso por URL a uma lição sem palavras/traços).
  function vazioTreino() {
    container.innerHTML = `${topo('')}
      <p class="aviso">Esta lição não tem material para este treino.</p>
      <p class="centro"><a class="btn secundario" href="#/">Voltar ao mapa</a></p>`;
  }

  // Resultado de um treino paralelo: NUNCA grava progressão (recordStop), nível,
  // moedas ou estatística de sessão. Só mostra o resultado e oferece repetir.
  function fimTreino() {
    const pct = sessionPct(acertos, desafios.length);
    const bom = pct >= PASS_PCT;
    const rotulo = treino === 'escrita' ? 'escrita' : 'vocabulário';
    container.innerHTML = `
      <div class="fim">
        ${rostoFaixa(bom ? 'feliz' : 'triste', 'fim-mascote')}
        <h1>Treino de ${rotulo}</h1>
        <p class="fim-frase">${fraseIncentivo(bom ? 'fimBom' : 'fimFraco')}</p>
        ${treino === 'vocab' ? `<p class="fim-pct">${pct}%</p>` : ''}
        <p class="sub">Você fez ${acertos} de ${desafios.length}. Treino livre — não altera sua jornada.</p>
        <p>
          <a class="btn" href="#/">Voltar ao mapa</a>
          <button class="btn secundario" id="denovo">Treinar de novo</button>
        </p>
      </div>`;
    container.querySelector('#denovo')?.addEventListener('click', () => {
      container.innerHTML = '';
      mountSession(container, { stopId, treino }, deps);
    });
  }

  function cabecalho() {
    const pct = Math.round((index / desafios.length) * 100);
    return `
      <header class="topo topo-sessao">
        <a class="voltar" href="#/" aria-label="Voltar ao mapa">‹</a>
        <div class="barra barra-sessao"><div class="barra-fill" style="width:${pct}%"></div></div>
      </header>`;
  }

  // Registro de uso: tempo de cada pergunta e acerto por tipo de exercício.
  const tempos = [];
  const porTipo = {};
  let inicioPergunta = Date.now();
  function marcar(correct) {
    tempos.push((Date.now() - inicioPergunta) / 1000);
    const t = tipoExercicio(desafios[index]);
    const par = porTipo[t] || (porTipo[t] = [0, 0]);
    if (correct) par[0] += 1;
    par[1] += 1;
  }

  function registrar(id, correct) {
    if (correct) acertos += 1;
    marcar(correct);
    salvar(recordResult(deps.ctx.progress, id, correct, Date.now()));
  }

  // Exercícios compostos (montar/leitura): contam na nota e nas estatísticas, mas
  // NÃO gravam card de SRS (seus ids não são itens do índice de conteúdo).
  function registrarComposto(correct) {
    if (correct) acertos += 1;
    marcar(correct);
  }

  function proximo() {
    index += 1;
    if (index >= desafios.length) fim();
    else tela();
  }

  function tela() {
    inicioPergunta = Date.now();
    const d = desafios[index];
    if (d.kind === 'flash') return telaFlash(d);
    if (d.kind === 'escrever') return telaEscrever(d);
    if (d.kind === 'escrever-palavra') return telaEscreverPalavra(d);
    if (d.kind === 'pares') return telaPares(d);
    if (d.kind === 'digitar') return telaDigitar(d);
    if (d.kind === 'montar') return telaMontar(d);
    if (d.kind === 'leitura') return telaLeitura(d);
    return telaEscolha(d);
  }

  // Ligar pares: toca um item da esquerda e o par na direita. Acertou, os dois
  // ficam verdes; errou, piscam em vermelho. Conta como acerto se não errar nenhum.
  function telaPares(d) {
    const porId = Object.fromEntries(d.pares.map((p) => [p.id, p]));
    const botao = (id, lado) => {
      const txt = porId[id][lado];
      const jp = /[぀-ヿ一-鿿]/.test(txt);
      // Kanji: a leitura aparece só ao passar o mouse.
      const it = byId(id);
      const comDica = d.dica !== false && lado === 'esq' && /[一-鿿]/.test(txt) && it && it.kana;
      const rotulo = comDica ? leituraHint(txt, { kana: it.kana }) : escapeHtml(txt);
      return `<button class="par-item${jp ? ' par-jp' : ''}" data-id="${id}" data-lado="${lado}">${rotulo}</button>`;
    };
    container.innerHTML = `
      ${cabecalho()}
      <div class="enunciado"><div class="pergunta">${escapeHtml(d.enunciado || 'Ligue os pares')}</div></div>
      <div class="pares">${d.esquerda.map((id, i) => botao(id, 'esq') + botao(d.direita[i], 'dir')).join('')}</div>`;
    const erros = {};
    let sel = null;
    let feitos = 0;
    container.querySelectorAll('.par-item').forEach((b) => b.addEventListener('click', () => {
      if (b.disabled) return;
      if (!sel || sel.dataset.lado === b.dataset.lado) {
        sel?.classList.remove('par-sel');
        sel = b;
        b.classList.add('par-sel');
        if (b.dataset.lado === 'esq') {
          const it = byId(b.dataset.id);
          const som = (it && (it.char || it.kana)) || b.textContent;
          if (/[぀-ヿ]/.test(som)) falarJa(som);
        }
        return;
      }
      const a = sel; sel = null;
      a.classList.remove('par-sel');
      if (a.dataset.id === b.dataset.id) {
        [a, b].forEach((x) => { x.classList.add('par-ok'); x.disabled = true; });
        feitos += 1;
        if (feitos === d.pares.length) {
          let total = 0;
          for (const p of d.pares) {
            total += erros[p.id] || 0;
            salvar(recordResult(deps.ctx.progress, p.id, !erros[p.id], Date.now()));
          }
          if (total === 0) acertos += 1;
          marcar(total === 0);
          setTimeout(() => mostrarFeedback(total === 0, d), 500);
        }
      } else {
        const id = a.dataset.lado === 'esq' ? a.dataset.id : b.dataset.id;
        erros[id] = (erros[id] || 0) + 1;
        [a, b].forEach((x) => { x.classList.add('par-erro'); setTimeout(() => x.classList.remove('par-erro'), 450); });
      }
    }));
  }

  // Escrever uma palavra letra por letra: cada letra com traços é traçada na
  // sequência; as sem traços (ex.: っ) já vêm prontas. Mostra a palavra montando.
  function telaEscreverPalavra(d) {
    const it = { pt: d.pt, kana: d.kana !== d.palavra ? d.kana : '' };
    const aFazer = d.glifos.map((g, k) => (g.livre ? -1 : k)).filter((k) => k >= 0);
    let passo = 0;
    const palavraHtml = (atual) => `<p class="escrita-palavra" aria-label="Palavra: ${escapeHtml(d.palavra)}">${d.glifos.map((g, k) => {
      const cls = g.livre ? 'pronta' : k === atual ? 'atual' : aFazer.indexOf(k) < passo ? 'feita' : 'falta';
      return `<span class="ep-${cls}">${cls === 'falta' ? '・' : escapeHtml(g.glifo)}</span>`;
    }).join('')}</p>`;
    function proximaLetra() {
      if (passo >= aFazer.length) { registrar(d.itemId, true); setTimeout(() => mostrarFeedback(true, d), 400); return; }
      const g = d.glifos[aFazer[passo]];
      renderWrite(container, { kanji: g.glifo, vb: g.vb, tracos: g.tracos, modo: d.modo }, it, {
        cabecalho: cabecalho() + palavraHtml(aFazer[passo]),
        onConcluido: () => { passo += 1; setTimeout(proximaLetra, 500); },
      });
    }
    proximaLetra();
  }

  function telaEscrever(d) {
    renderWrite(container, d, byId(d.itemId), {
      cabecalho: cabecalho(),
      onConcluido: () => { registrar(d.itemId, true); setTimeout(() => mostrarFeedback(true, d), 400); },
    });
  }

  // Frase com lacuna: ao passar o mouse, a leitura (se houver kanji) e o romaji da frase inteira.
  // Dica da frase (hover): kana + romaji. Aceita um valor preenchido (depois de
  // responder) e CONTINUA mostrando a leitura. O romaji é montado em pedaços
  // (antes / lacuna / depois) para a partícula は antes da lacuna virar "wa".
  function dicaFrase(d, valor) {
    const texto = renderPrompt(d.template, valor);
    if (!d.furigana) return leituraHint(texto, {});
    const semFuri = (s) => String(s || '').replace(/([一-鿿々]+)（([^）]*)）/g, '$2');
    const valKana = valor != null ? ((d.leituras && d.leituras[valor]) || valor) : '';
    const kanaFrase = semFuri(renderPrompt(d.furigana, valKana || '____'));
    const [antes, depois] = d.furigana.split('{0}');
    const romaji = [kanaToRomaji(semFuri(antes)), valKana ? kanaToRomaji(valKana) : '…', kanaToRomaji(semFuri(depois))]
      .join(' ').replace(/\s+/g, ' ').trim();
    return leituraHint(texto, { kana: `${kanaFrase} · ${romaji}` });
  }

  function promptHtmlDe(d) {
    if (d.kind === 'fill') {
      // Leitura dos kanji da frase só ao passar o mouse.
      return `<div class="frase-jp" id="frase">${dicaFrase(d)}</div>
        ${d.pt ? `<div class="frase-pt">${escapeHtml(d.pt)}</div>` : ''}`;
    }
    let promptHtml;
    if (d.lado === 'jp-pt') {
      // Enunciado é a palavra (kanji). Furigana no hover; romaji só se for kana.
      const it = byId(d.itemId);
      // Leitura (furigana) só ao passar o mouse, em qualquer nível.
      promptHtml = leituraHint(d.prompt, { kana: it && it.kana });
    } else {
      // reading (a leitura é a resposta), pt-jp e kana: sem dica (não entregar).
      promptHtml = escapeHtml(d.prompt);
    }
    const grande = d.lado === 'kana-romaji' ? ' frase-kana'
      : (d.lado === 'jp-pt' || d.lado === 'reading') ? ' frase-kanji' : '';
    return `<div class="pergunta">${escapeHtml(d.enunciado)}</div><div class="frase-jp${grande}">${promptHtml}</div>`;
  }

  // Barra de feedback compartilhada: desliza de baixo com o resultado, a resposta
  // revelada (quando faz sentido) e um "Continuar" que avança. Usada por mcq/fill,
  // pares e escrita. Remove o rodapé de Verificar, se houver.
  function mostrarFeedback(correct, d, revOverride) {
    container.querySelector('.rodape-fixo')?.remove();
    // Revelação: própria (montar/leitura passam a frase/opção certa) ou, para os
    // itens do índice, a leitura/tradução via textoRevelado.
    const rev = revOverride !== undefined ? revOverride
      : d && d.kind !== 'pares' ? textoRevelado(byId(d.itemId), { lado: d.lado, nivel: nivelSessao }) : '';
    const bar = document.createElement('div');
    bar.className = `feedback-bar ${correct ? 'ok' : 'erro'}`;
    const frase = fraseIncentivo(correct ? 'acerto' : 'erro') || (correct ? 'Isso mesmo!' : 'Veja a resposta');
    const mascoteSvg = rostoFaixa(correct ? 'feliz' : 'triste', 'feedback-mascote');
    bar.innerHTML = `
      <div class="feedback-lado">
        ${mascoteSvg}
        <div>
          <div class="feedback-titulo">${frase}</div>
          ${rev ? `<div class="feedback-corpo">${rev}</div>` : ''}
        </div>
      </div>
      <button class="btn-continuar" id="continuar">Continuar</button>`;
    container.appendChild(bar);
    container.querySelector('#continuar').addEventListener('click', proximo);
  }

  function telaEscolha(d) {
    container.innerHTML = `
      ${cabecalho()}
      <div class="enunciado">${promptHtmlDe(d)}</div>
      <div class="opcoes-grade duas${d.lado === 'romaji-kana' ? ' opcoes-kana' : ''}" id="opcoes"></div>
      <div class="rodape-fixo"><button class="btn-verificar" id="verificar" disabled>Verificar</button></div>`;

    const grade = container.querySelector('#opcoes');
    const verificar = container.querySelector('#verificar');
    const tipoOpcao = d.kind !== 'mcq' ? 'texto' : d.lado === 'pt-jp' ? 'jp' : d.lado === 'jp-pt' ? 'pt' : 'texto';
    let selecionada = null;

    // Tocar numa opção apenas SELECIONA (uma por vez); não corrige nada ainda.
    d.opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      preencherOpcao(b, op, tipoOpcao, d.lado);
      // Ouvir a alternativa em japonês ao passar o mouse / focar.
      if (/[぀-ヿ一-鿿]/.test(op)) {
        const ouvir = () => { if (!grade.dataset.respondido) falarJa(op); };
        b.addEventListener('mouseenter', ouvir);
        b.addEventListener('focus', ouvir);
      }
      b.addEventListener('click', () => {
        if (grade.dataset.respondido) return;
        grade.querySelectorAll('.opcao.sel').forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel');
        selecionada = b;
        verificar.disabled = false;
        if (d.kind === 'fill') {
          const fr = container.querySelector('#frase');
          if (fr) fr.innerHTML = dicaFrase(d, b.dataset.valor);
        }
      });
      grade.appendChild(b);
    });

    // Verificar: corrige a seleção uma única vez, pinta e mostra a barra.
    verificar.addEventListener('click', () => {
      if (grade.dataset.respondido || !selecionada) return;
      grade.dataset.respondido = '1';
      verificar.disabled = true;
      const op = selecionada.dataset.valor;
      const correct = op === d.resposta;
      registrar(d.itemId, correct);
      selecionada.classList.remove('sel');
      if (correct) {
        selecionada.classList.add('ok');
      } else {
        selecionada.classList.add('erro');
        [...grade.children].find((el) => el.dataset.valor === d.resposta)?.classList.add('ok');
      }
      if (d.kind === 'fill') {
        const fr = container.querySelector('#frase');
        if (fr) fr.innerHTML = dicaFrase(d, d.resposta);
      }
      mostrarFeedback(correct, d);
    });
  }

  // Leitura: texto (furigana conforme o ajuste de romaji) + uma pergunta de
  // múltipla escolha, no fluxo seleção → Verificar. Não grava SRS.
  function telaLeitura(d) {
    const mostrarFur = deps.ctx.progress.settings.romaji;
    // Escapa TUDO primeiro; depois converte 漢字（よみ） em <ruby> (k/r já escapados).
    const texto = escapeHtml(String(d.furigana || d.texto || '')).replace(
      /([一-鿿々]+)（([^）]*)）/g,
      (_, k, r) => (mostrarFur ? `<ruby>${k}<rt>${r}</rt></ruby>` : k),
    );
    container.innerHTML = `
      ${cabecalho()}
      <div class="leitura-texto rotulo-jp">${texto}</div>
      <div class="enunciado"><div class="pergunta">${escapeHtml(d.pergunta)}</div></div>
      <div class="opcoes-grade" id="opcoes"></div>
      <div class="rodape-fixo"><button class="btn-verificar" id="verificar" disabled>Verificar</button></div>`;
    const grade = container.querySelector('#opcoes');
    const verificar = container.querySelector('#verificar');
    let selecionada = null;
    d.opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      b.dataset.valor = op;
      b.innerHTML = `<span class="opcao-rotulo">${escapeHtml(op)}</span>`;
      b.addEventListener('click', () => {
        if (grade.dataset.respondido) return;
        grade.querySelectorAll('.opcao.sel').forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel'); selecionada = b; verificar.disabled = false;
      });
      grade.appendChild(b);
    });
    verificar.addEventListener('click', () => {
      if (grade.dataset.respondido || !selecionada) return;
      grade.dataset.respondido = '1'; verificar.disabled = true;
      const correto = selecionada.dataset.valor === d.resposta;
      registrarComposto(correto);
      selecionada.classList.remove('sel');
      selecionada.classList.add(correto ? 'ok' : 'erro');
      if (!correto) [...grade.children].find((el) => el.dataset.valor === d.resposta)?.classList.add('ok');
      mostrarFeedback(correto, d, `<span class="rev-pt">${escapeHtml(d.resposta)}</span>`);
    });
  }

  // Montar a frase: linha de resposta + banco. Tocar move o bloco; Verificar
  // compara a ordem. Não grava SRS; a barra mostra a frase correta.
  function telaMontar(d) {
    const rotulo = d.direcao === 'jp-pt' ? 'Monte a tradução em português' : 'Monte a frase em japonês';
    const sep = d.direcao === 'jp-pt' ? ' ' : '';
    container.innerHTML = `
      ${cabecalho()}
      <div class="enunciado"><div class="pergunta">${rotulo}</div><div class="frase-jp frase-kanji">${escapeHtml(d.prompt)}</div></div>
      <div class="montar-resposta" id="resposta" aria-label="Sua resposta"></div>
      <div class="montar-banco" id="banco"></div>
      <div class="rodape-fixo"><button class="btn-verificar" id="verificar" disabled>Verificar</button></div>`;
    const resposta = container.querySelector('#resposta');
    const banco = container.querySelector('#banco');
    const verificar = container.querySelector('#verificar');
    const addChip = (txt) => {
      const b = document.createElement('button');
      b.className = 'bloco';
      b.textContent = txt;
      b.addEventListener('click', () => {
        if (resposta.dataset.respondido) return;
        if (/[぀-ヿ一-鿿]/.test(txt)) falarJa(txt); // ouve a parte da frase ao tocar
        (b.parentElement === banco ? resposta : banco).appendChild(b);
        verificar.disabled = resposta.children.length === 0;
      });
      banco.appendChild(b);
    };
    d.banco.forEach(addChip);
    verificar.addEventListener('click', () => {
      if (resposta.dataset.respondido || !resposta.children.length) return;
      resposta.dataset.respondido = '1';
      verificar.disabled = true;
      const montada = [...resposta.children].map((c) => c.textContent);
      const correto = montada.length === d.blocos.length && montada.every((t, i) => t === d.blocos[i]);
      registrarComposto(correto);
      mostrarFeedback(correto, d, `<span class="rev-resposta">${escapeHtml(d.blocos.join(sep))}</span>`);
    });
  }

  // Digitar em japonês: o aluno TECLA no teclado comum; o romaji vira hiragana ao
  // vivo (IME simples) e, quando a leitura bate com a palavra-alvo que tem kanji,
  // o kanji aparece. A leitura em kana é a resposta. Produção = habilidade dura.
  function telaDigitar(d) {
    const it = byId(d.itemId);
    container.innerHTML = `
      ${cabecalho()}
      <div class="enunciado">
        <div class="pergunta">${escapeHtml(d.enunciado)}</div>
        <div class="frase-pt frase-digitar-pt">${escapeHtml(d.prompt)}</div>
      </div>
      <div class="digitar-caixa">
        <input id="campo" class="campo-digitar rotulo-jp" type="text"
          inputmode="latin" autocapitalize="off" autocomplete="off" autocorrect="off"
          spellcheck="false" aria-label="Escreva a palavra em japonês" placeholder="digite em romaji…" />
        <div class="digitar-kanji oculto" id="dica-kanji" aria-live="polite"></div>
        <p class="digitar-ajuda">Use o teclado normal: <b>romaji → hiragana</b> automático.</p>
      </div>
      <div class="rodape-fixo"><button class="btn-verificar" id="verificar" disabled>Verificar</button></div>`;

    const campo = container.querySelector('#campo');
    const verificar = container.querySelector('#verificar');
    const dicaKanji = container.querySelector('#dica-kanji');

    // Conversão ao vivo: troca o valor pelo kana, mantendo o cursor no fim.
    const converter = () => {
      const kana = toKana(campo.value);
      if (kana !== campo.value) {
        campo.value = kana;
        campo.setSelectionRange(kana.length, kana.length);
      }
      verificar.disabled = normalizarResposta(campo.value).length === 0;
      // Palavra-alvo com kanji: assim que a leitura bate, mostra o kanji (como num IME).
      if (d.kanji && normalizarResposta(campo.value) === normalizarResposta(d.resposta)) {
        dicaKanji.textContent = `→ ${d.kanji}`;
        dicaKanji.classList.remove('oculto');
      } else {
        dicaKanji.classList.add('oculto');
      }
    };
    campo.addEventListener('input', converter);
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); if (!verificar.disabled) verificar.click(); }
    });
    setTimeout(() => campo.focus(), 0);

    verificar.addEventListener('click', () => {
      if (campo.dataset.respondido || verificar.disabled) return;
      campo.dataset.respondido = '1';
      verificar.disabled = true;
      campo.disabled = true;
      const correct = respostaCerta(campo.value, d.resposta, d.aceita);
      registrar(d.itemId, correct);
      campo.classList.add(correct ? 'campo-ok' : 'campo-erro');
      if (correct && it) falarJa(it.kana);
      // Revelação: a forma escrita (kanji se houver) com a leitura e a tradução.
      const escrita = d.kanji ? `${d.kanji}（${d.resposta}）` : d.resposta;
      const rev = `<span class="rev-resposta rotulo-jp">${escapeHtml(escrita)}</span> · <span class="rev-pt">${escapeHtml(d.prompt)}</span>`;
      mostrarFeedback(correct, d, rev);
    });
  }

  function telaFlash(d) {
    const it = byId(d.itemId);
    const frenteHtml = it ? leituraHint(d.frente, { kana: it.kana }) : escapeHtml(d.frente);
    container.innerHTML = `
      ${cabecalho()}
      <div class="flash" id="flash">
        <div class="flash-frente">${frenteHtml}</div>
        <div class="flash-verso oculto">${escapeHtml(d.verso)}</div>
        <p class="dica" id="dica">Você lembra o significado? Toque para conferir</p>
      </div>
      <div class="acoes oculto" id="acoes">
        <button class="btn secundario" id="errei">Não lembrei</button>
        <button class="btn" id="acertei">Lembrei</button>
      </div>`;

    container.querySelector('#flash').addEventListener('click', () => {
      container.querySelector('.flash-verso').classList.remove('oculto');
      container.querySelector('#dica').classList.add('oculto');
      container.querySelector('#acoes').classList.remove('oculto');
      if (it) falarJa(it.kana);
    });
    const responder = (correct) => { registrar(d.itemId, correct); proximo(); };
    container.querySelector('#acertei').addEventListener('click', () => responder(true));
    container.querySelector('#errei').addEventListener('click', () => responder(false));
  }

  // ---------- RESULTADO ----------
  function fim() {
    if (ehTreinoDrill) return fimTreino();
    const pct = sessionPct(acertos, desafios.length);
    const faltam = itens.novos.filter((it) => !deps.ctx.progress.cards[it.id]).length;
    const jaConcluida = stopInfo(deps.ctx.progress, stop.id).concluida;
    const nivelAntes = nivelDe(stopInfo(deps.ctx.progress, stop.id));
    salvar(recordStop(deps.ctx.progress, stop.id, pct, faltam === 0));
    salvar(registrarSessao(deps.ctx.progress, {
      t: Date.now(), parada: stop.id, segundos: segundosSessao(tempos),
      acertos, total: desafios.length, porTipo,
    }));
    const concluida = stopInfo(deps.ctx.progress, stop.id).concluida;
    const nivel = nivelDe(stopInfo(deps.ctx.progress, stop.id));
    const estrelas = '★'.repeat(nivel) + '☆'.repeat(NIVEL_MAX - nivel);
    const nivelHtml = !concluida || ehTreino ? ''
      : `<p class="fim-nivel"><span class="fim-estrelas" aria-hidden="true">${estrelas}</span>
         ${nivel > nivelAntes && nivelAntes > 0 ? `Subiu para o nível ${nivel}!` : `Nível ${nivel} de ${NIVEL_MAX}`}
         ${nivel >= NIVEL_MAX ? ' · domínio completo 👑' : ''}</p>`;

    let titulo, texto, botao;
    if (ehTreino) {
      titulo = pct >= PASS_PCT ? 'Treino feito!' : 'Continue treinando';
      texto = 'Os itens que você errou voltam no próximo treino até você acertar.';
      botao = 'Treinar de novo';
    } else if (concluida && !jaConcluida) {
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

    const bomResultado = pct >= PASS_PCT;
    container.innerHTML = `
      <div class="fim">
        ${rostoFaixa(bomResultado ? 'feliz' : 'triste', 'fim-mascote')}
        <h1>${titulo}</h1>
        <p class="fim-frase">${fraseIncentivo(bomResultado ? 'fimBom' : 'fimFraco')}</p>
        <p class="fim-pct">${pct}%</p>
        <p class="sub">Você acertou ${acertos} de ${desafios.length}. ${texto}</p>
        ${nivelHtml}
        <p class="ganho oculto" id="ganho" aria-live="polite"></p>
        <p>
          <a class="btn" href="#/">Voltar ao mapa</a>
          ${botao ? `<button class="btn secundario" id="denovo">${botao}</button>` : ''}
        </p>
        ${mostrarDoacaoFim({ stop, concluida, jaConcluida })
          ? '<p class="fim-apoio"><button class="btn-texto" id="apoiar">♡ Gostou? Apoie o projeto</button></p>' : ''}
      </div>`;
    container.querySelector('#denovo')?.addEventListener('click', () => {
      container.innerHTML = '';
      mountSession(container, { stopId }, deps);
    });
    // Convite discreto de apoio ao concluir a unidade: abre a lateral de doação,
    // sem interromper o estudo.
    container.querySelector('#apoiar')?.addEventListener('click', () => abrirLateral('dir'));
    moedas(pedidoRecompensa({ stop, pct, jaConcluida, concluida }));
  }

  // Moedas: logado → pede ao servidor e mostra o ganho; visitante → convite.
  function moedas(pedido) {
    const el = container.querySelector('#ganho');
    if (!pedido || !el) return;
    if (!deps.ctx.user) {
      // Guarda o pedido: se a pessoa entrar agora, recebe por esta lição.
      try { sessionStorage.setItem('recompensaPendente', JSON.stringify(pedido)); } catch { /* sem storage */ }
      el.innerHTML = 'Entre na sua conta para ganhar <strong>Mon</strong> a cada lição. <a href="#/entrar">Entrar</a>';
      el.classList.remove('oculto');
      return;
    }
    import('../auth/carteira.js')
      .then(({ recompensar }) => recompensar(pedido))
      .then((res) => {
        if (!res) return;
        deps.ctx.carteira = { mon: res.mon, koban: res.koban };
        const txt = textoGanho(res);
        if (!txt) return;
        el.textContent = txt;
        el.classList.add('ganho-novo');
        el.classList.remove('oculto');
      })
      .catch(() => {});
  }

  if (ehTreinoDrill) praticar();
  else gramatica();
}
