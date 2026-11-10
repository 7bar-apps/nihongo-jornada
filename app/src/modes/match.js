// Exercício de parear. evaluatePick é puro (testável); mountMatch monta a tela.
import { buildMatchRound } from '../engine/exercise-factory.js';
import { recordResult } from '../progress.js';

// Avalia uma tentativa de parear. Não muta o round.
// Correto quando os dois lados têm o mesmo id e ele ainda não foi pareado.
export function evaluatePick(round, leftId, rightId) {
  const jaPareado = round.matched.includes(leftId);
  const correct = leftId === rightId && !jaPareado;
  const total = round.pairs.length;
  const feitos = round.matched.length + (correct ? 1 : 0);
  return { correct, remaining: total - feitos };
}

// Embaralha uma cópia (Fisher-Yates).
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SIZE = 6;

export function mountMatch(container, { items, side, aulaId }, deps) {
  const round = { ...buildMatchRound(items, { side, size: SIZE }), matched: [] };

  if (round.pairs.length === 0) {
    container.innerHTML = `<p class="aviso">Esta aula não tem itens para este exercício.</p>
      <p><a class="btn secundario" href="#/aula/${aulaId}">Voltar</a></p>`;
    return;
  }

  container.innerHTML = `
    <header class="topo">
      <a class="voltar" href="#/aula/${aulaId}">‹ Voltar</a>
      <h1>Parear</h1>
      <p class="sub" id="placar"></p>
    </header>
    <div class="parear">
      <div class="coluna" id="col-esq"></div>
      <div class="coluna" id="col-dir"></div>
    </div>`;

  const placar = container.querySelector('#placar');
  const colEsq = container.querySelector('#col-esq');
  const colDir = container.querySelector('#col-dir');

  let selEsq = null; // elemento selecionado à esquerda
  let restantes = round.pairs.length;

  const atualizaPlacar = () => (placar.textContent = `Faltam ${restantes} de ${round.pairs.length}`);

  function tile(pair, lado) {
    const el = document.createElement('button');
    el.className = 'tile';
    el.dataset.id = pair.id;
    el.textContent = lado === 'esq' ? pair.left : pair.right;
    return el;
  }

  shuffle(round.pairs).forEach((p) => colEsq.appendChild(tile(p, 'esq')));
  shuffle(round.pairs).forEach((p) => colDir.appendChild(tile(p, 'dir')));
  atualizaPlacar();

  function limpaSelecao() {
    if (selEsq) selEsq.classList.remove('sel');
    selEsq = null;
  }

  colEsq.addEventListener('click', (e) => {
    const el = e.target.closest('.tile');
    if (!el || el.classList.contains('ok')) return;
    limpaSelecao();
    selEsq = el;
    el.classList.add('sel');
  });

  colDir.addEventListener('click', (e) => {
    const elDir = e.target.closest('.tile');
    if (!elDir || elDir.classList.contains('ok') || !selEsq) return;

    const leftId = selEsq.dataset.id;
    const rightId = elDir.dataset.id;
    const { correct, remaining } = evaluatePick(round, leftId, rightId);

    if (correct) {
      round.matched.push(leftId);
      restantes = remaining;
      selEsq.classList.add('ok');
      elDir.classList.add('ok');
      deps.ctx.progress = recordResult(deps.ctx.progress, leftId, true, Date.now());
      deps.ctx.save();
      atualizaPlacar();
      if (restantes === 0) fim();
    } else {
      // pisca vermelho e registra erro no item da esquerda
      selEsq.classList.add('erro');
      elDir.classList.add('erro');
      const esq = selEsq, dir = elDir;
      setTimeout(() => { esq.classList.remove('erro'); dir.classList.remove('erro'); }, 450);
      deps.ctx.progress = recordResult(deps.ctx.progress, leftId, false, Date.now());
      deps.ctx.save();
    }
    limpaSelecao();
  });

  function fim() {
    container.innerHTML = `
      <div class="fim">
        <h1>よくできました！</h1>
        <p class="sub">Você pareou todos os ${round.pairs.length} itens.</p>
        <p>
          <a class="btn" href="#/exercicio/${aulaId}/match-${side}">De novo</a>
          <a class="btn secundario" href="#/aula/${aulaId}">Voltar</a>
        </p>
      </div>`;
  }
}
