// Simulados do JLPT (Premium). #/simulados lista N5 e N4; #/simulado/n5|n4 faz a prova:
// cronômetro, uma questão por vez, pode voltar e trocar; sem mostrar certo/errado
// até entregar (como no exame). No fim: nota por seção, aprovado/reprovado e revisão.
import { montarSimulado, corrigirSimulado, FORMATO, NOMES_SECAO } from '../engine/simulado.js';
import { registrarSimulado, recordResult } from '../progress.js';
import { escapeHtml, leituraHint, rotuloOpcao } from '../ui/ruby.js';
import { speakSequence } from '../ui/speak.js';
import { ehPremium } from '../engine/premium.js';

const falar = (t) => speakSequence([{ text: t, lang: 'ja-JP' }]);

export function mountSimulados(container, _p, deps) {
  const { ctx } = deps;
  const ultimo = (nivel) => [...(ctx.progress.simulados || [])].reverse().find((r) => r.nivel === nivel);
  const cartao = (nivel) => {
    const f = FORMATO[nivel], u = ultimo(nivel);
    const n = Object.values(f.secoes).reduce((a, b) => a + b, 0);
    return `<div class="sim-cartao">
      <h2>JLPT ${nivel}</h2>
      <p class="sub">${n} questões · ${f.minutos} minutos · vocabulário, gramática, leitura e escuta</p>
      ${u ? `<p>Última nota: <strong class="${u.aprovado ? 'c-bom' : 'c-ruim'}">${u.total}/180</strong> (${u.aprovado ? 'aprovado' : 'reprovado'})</p>` : ''}
      ${ehPremium(ctx.premium) ? `<a class="btn" href="#/simulado/${nivel.toLowerCase()}">Começar simulado</a>`
        : '<a class="btn" href="#/premium">🔒 Liberar com Premium</a>'}
    </div>`;
  };
  container.innerHTML = `
    <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><h1>📝 Simulados JLPT</h1></header>
    <p class="sub">Provas no formato do JLPT (N5 a N1) montadas com o que você estuda aqui. Cada simulado é diferente.
      Nota como no exame: Conhecimento + Leitura (0–120) e Escuta (0–60); cada nível tem a sua nota de corte e os mínimos de cada parte.</p>
    ${['N5', 'N4', 'N3', 'N2', 'N1'].map(cartao).join('')}`;
}

export function mountSimulado(container, { nivel }, deps) {
  const { ctx } = deps;
  const N = String(nivel || '').toUpperCase();
  if (!FORMATO[N]) { deps.go('/simulados'); return; }
  if (!ehPremium(ctx.premium)) { deps.go('/premium'); return; }

  const sim = montarSimulado(ctx.content, N);
  const respostas = new Array(sim.questoes.length).fill(null);
  const fimEm = Date.now() + sim.minutos * 60000;
  let i = 0, timer = null, entregue = false;

  const relogio = () => {
    const s = Math.max(0, Math.round((fimEm - Date.now()) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const tick = () => {
    if (!container.isConnected) { clearInterval(timer); return; }
    const el = container.querySelector('#sim-relogio');
    if (el) el.textContent = relogio();
    if (Date.now() >= fimEm && !entregue) entregar();
  };

  function tela() {
    const q = sim.questoes[i];
    const respondidas = respostas.filter((r) => r !== null).length;
    container.innerHTML = `
      <header class="topo sim-topo">
        <span class="sub">JLPT ${N} · ${NOMES_SECAO[q.secao]}</span>
        <span class="sim-relogio" id="sim-relogio" aria-label="Tempo restante">${relogio()}</span>
      </header>
      <div class="progresso"><div class="progresso-fill" style="width:${Math.round((respondidas / sim.questoes.length) * 100)}%"></div></div>
      <p class="sub">Questão ${i + 1} de ${sim.questoes.length}</p>
      <div class="enunciado">
        <div class="pergunta">${escapeHtml(q.enunciado)}</div>
        ${q.audio ? '<button class="btn secundario" id="ouvir">🔊 Ouvir de novo</button>'
          : `<div class="sim-prompt">${leituraHint(q.prompt, {})}</div>`}
      </div>
      <div class="opcoes-grade duas" id="opcoes">${q.opcoes.map((o) => `<button class="opcao${respostas[i] === o ? ' sim-marcada' : ''}" data-valor="${escapeHtml(o)}"><span class="opcao-rotulo${/[぀-ヿ一-鿿]/.test(o) ? ' rotulo-jp' : ''}">${rotuloOpcao(o, { kana: (q.opcoesLeitura || {})[o] })}</span></button>`).join('')}</div>
      <div class="sim-nav">
        <button class="btn secundario" id="ant" ${i === 0 ? 'disabled' : ''}>‹ Anterior</button>
        ${i < sim.questoes.length - 1 ? '<button class="btn secundario" id="prox">Próxima ›</button>' : ''}
        <button class="btn" id="entregar">Entregar</button>
      </div>
      <div class="sim-mapa">${sim.questoes.map((_, k) => `<button class="sim-num${k === i ? ' atual' : ''}${respostas[k] !== null ? ' feita' : ''}" data-ir="${k}">${k + 1}</button>`).join('')}</div>`;
    if (q.audio) { falar(q.audio); container.querySelector('#ouvir').addEventListener('click', () => falar(q.audio)); }
    container.querySelectorAll('#opcoes .opcao').forEach((b) => b.addEventListener('click', () => {
      respostas[i] = b.dataset.valor;
      if (i < sim.questoes.length - 1) i += 1;
      tela();
    }));
    container.querySelector('#ant').addEventListener('click', () => { i -= 1; tela(); });
    container.querySelector('#prox')?.addEventListener('click', () => { i += 1; tela(); });
    container.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => { i = Number(b.dataset.ir); tela(); }));
    container.querySelector('#entregar').addEventListener('click', () => {
      const faltam = respostas.filter((r) => r === null).length;
      if (faltam && !confirm(`Ainda faltam ${faltam} questões. Entregar mesmo assim?`)) return;
      entregar();
    });
  }

  function entregar() {
    entregue = true;
    clearInterval(timer);
    const nota = corrigirSimulado(sim, respostas);
    let p = registrarSimulado(ctx.progress, { t: Date.now(), nivel: N, ...nota });
    // O que errou entra na revisão (alimenta o treino dos erros).
    sim.questoes.forEach((q, k) => { if (q.itemId && respostas[k] !== q.resposta) p = recordResult(p, q.itemId, false, Date.now()); });
    ctx.progress = p;
    ctx.save();
    deps.atualizarLaterais?.();

    const linhaSecao = ([s, [a, n]]) => `<div class="stat-linha"><span>${NOMES_SECAO[s]}</span><div class="barra"><div class="barra-fill" style="width:${n ? Math.round((a / n) * 100) : 0}%"></div></div><span class="cartao-pct">${a}/${n}</span></div>`;
    const revisao = sim.questoes.map((q, k) => {
      const certo = respostas[k] === q.resposta;
      return `<li class="${certo ? 'c-bom' : 'c-ruim'}"><span class="sub">${k + 1}. ${escapeHtml(q.enunciado)}</span>
        <div class="sim-rev-prompt">${q.audio ? `🔊 ${escapeHtml(q.audio)}` : escapeHtml(q.prompt)}</div>
        <div>${certo ? '✓' : '✗'} Sua resposta: <strong>${escapeHtml(respostas[k] ?? '— (em branco)')}</strong>${certo ? '' : ` · Certa: <strong>${escapeHtml(q.resposta)}</strong>`}</div>
        ${q.pt ? `<div class="sub">${escapeHtml(q.pt)}</div>` : ''}</li>`;
    }).join('');
    container.innerHTML = `
      <header class="topo"><a class="voltar" href="#/simulados">‹ Simulados</a><h1>Resultado · JLPT ${N}</h1></header>
      <div class="stat-destaque">
        <div class="stat-numero ${nota.aprovado ? 'c-bom' : 'c-ruim'}">${nota.total}<span>/180</span></div>
        <div class="sub">${nota.aprovado ? '合格 Aprovado (simulação)' : '不合格 Reprovado (simulação)'} · corte ${FORMATO[N].corte}</div>
        <p>Conhecimento + Leitura: <strong>${nota.conhecimento}/120</strong> (mín. 38) · Escuta: <strong>${nota.escuta}/60</strong> (mín. 19)</p>
      </div>
      ${Object.entries(nota.secoes).map(linhaSecao).join('')}
      <p class="centro"><a class="btn" href="#/simulado/${N.toLowerCase()}">Fazer outro simulado</a> <a class="btn secundario" href="#/treino">🎯 Treinar meus erros</a></p>
      <h2 class="stat-sub">Revisão das questões</h2><ol class="sim-revisao">${revisao}</ol>`;
    container.querySelectorAll('a[href="#/simulado/' + N.toLowerCase() + '"]').forEach((a) => a.addEventListener('click', (e) => {
      // Mesma rota: força remontar a prova.
      e.preventDefault(); container.innerHTML = ''; mountSimulado(container, { nivel }, deps);
    }));
  }

  tela();
  timer = setInterval(tick, 1000);
}
