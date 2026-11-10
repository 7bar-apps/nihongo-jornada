// Exercício "Completar a frase". Lógica pura + UI.
import { recordResult } from '../progress.js';

function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Troca a lacuna {0} pelo valor preenchido, ou por ____ quando vazio.
export function renderPrompt(template, preenchido) {
  return template.replace('{0}', preenchido != null ? preenchido : '____');
}

// Uma frase é válida se tem opcoes contendo a resposta.
function fraseValida(f) {
  return Array.isArray(f.opcoes) && typeof f.resposta === 'string' && f.opcoes.includes(f.resposta);
}

// Monta a rodada: só frases válidas, embaralhadas, até `size`, com opcoes embaralhadas.
export function buildFillRound(frases, { size, rng } = {}) {
  const validas = frases.filter(fraseValida);
  const escolhidas = shuffle(validas, rng).slice(0, Math.min(size, validas.length));
  const questions = escolhidas.map((f) => ({
    id: f.id,
    template: f.template,
    furigana: f.furigana,
    resposta: f.resposta,
    opcoes: shuffle(f.opcoes, rng),
    pt: f.pt,
  }));
  return { questions };
}

export function evaluateFill(question, escolha) {
  return { correct: escolha === question.resposta };
}

export function mountFill(container, { aulaId }, deps) {
  const aula = deps.ctx.content.aula(aulaId);
  const frases = (aula && aula.frases) || [];
  const { questions } = buildFillRound(frases, { size: 8 });

  if (questions.length === 0) {
    container.innerHTML = `<p class="aviso">Esta aula não tem frases para completar.</p>
      <p><a class="btn secundario" href="#/aula/${aulaId}">Voltar</a></p>`;
    return;
  }

  const romajiOn = deps.ctx.progress.settings.romaji;
  let index = 0;

  function tela() {
    const q = questions[index];
    container.innerHTML = `
      <header class="topo">
        <a class="voltar" href="#/aula/${aulaId}">‹ Voltar</a>
        <p class="sub">Frase ${index + 1} de ${questions.length}</p>
      </header>
      <div class="enunciado">
        <div class="frase-jp" id="frase">${renderPrompt(q.template)}</div>
        ${q.furigana ? `<div class="frase-furi">${renderPrompt(q.furigana)}</div>` : ''}
        <div class="frase-pt">${q.pt || ''}</div>
      </div>
      <div class="opcoes-grade" id="opcoes"></div>`;

    const frase = container.querySelector('#frase');
    const grade = container.querySelector('#opcoes');

    q.opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      b.textContent = op;
      b.addEventListener('click', () => escolher(b, op, q, frase, grade));
      grade.appendChild(b);
    });
  }

  function escolher(botao, escolha, q, frase, grade) {
    if (grade.dataset.respondido) return;
    const { correct } = evaluateFill(q, escolha);
    deps.ctx.progress = recordResult(deps.ctx.progress, q.id, correct, Date.now());
    deps.ctx.save();

    if (correct) {
      grade.dataset.respondido = '1';
      botao.classList.add('ok');
      frase.textContent = renderPrompt(q.template, q.resposta);
      setTimeout(proximo, 650);
    } else {
      botao.classList.add('erro');
      botao.disabled = true;
    }
  }

  function proximo() {
    index += 1;
    if (index >= questions.length) fim();
    else tela();
  }

  function fim() {
    container.innerHTML = `
      <div class="fim">
        <h1>よくできました！</h1>
        <p class="sub">Você completou ${questions.length} frases.</p>
        <p>
          <a class="btn" href="#/exercicio/${aulaId}/fill-blank">De novo</a>
          <a class="btn secundario" href="#/aula/${aulaId}">Voltar</a>
        </p>
      </div>`;
  }

  tela();
}
