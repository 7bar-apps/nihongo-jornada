// Exercício "Perguntas" (quiz). Gera perguntas de tradução a partir do vocabulário.
import { recordResult } from '../progress.js';

function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const palavra = (it) => it.kanji || it.kana;
const elegivel = (it) => typeof it.pt === 'string' && !!palavra(it);

// Gera perguntas "Como se diz '[pt]' em japonês?" com 1 correta + até 3 distratores.
export function buildQuizQuestions(items, { size, rng } = {}) {
  const validos = items.filter(elegivel);
  const escolhidos = shuffle(validos, rng).slice(0, Math.min(size, validos.length));

  const questions = [];
  for (const item of escolhidos) {
    const correta = palavra(item);
    const distratores = shuffle(
      validos.filter((o) => o.id !== item.id).map(palavra).filter((p) => p !== correta),
      rng
    ).slice(0, 3);
    const opcoes = shuffle([correta, ...new Set(distratores)], rng);
    if (opcoes.length < 2) continue; // sem alternativas suficientes
    questions.push({
      id: item.id,
      enunciado: `Como se diz “${item.pt}” em japonês?`,
      resposta: correta,
      opcoes,
    });
  }
  return questions;
}

export function evaluateQuiz(question, escolha) {
  return { correct: escolha === question.resposta };
}

export function mountQuiz(container, { items, aulaId }, deps) {
  const questions = buildQuizQuestions(items, { size: 8 });

  if (questions.length === 0) {
    container.innerHTML = `<p class="aviso">Esta aula não tem itens suficientes para o quiz.</p>
      <p><a class="btn secundario" href="#/aula/${aulaId}">Voltar</a></p>`;
    return;
  }

  let index = 0;
  let acertos = 0;

  function tela() {
    const q = questions[index];
    container.innerHTML = `
      <header class="topo">
        <a class="voltar" href="#/aula/${aulaId}">‹ Voltar</a>
        <p class="sub">Pergunta ${index + 1} de ${questions.length}</p>
      </header>
      <div class="enunciado"><div class="pergunta">${q.enunciado}</div></div>
      <div class="opcoes-grade" id="opcoes"></div>`;

    const grade = container.querySelector('#opcoes');
    q.opcoes.forEach((op) => {
      const b = document.createElement('button');
      b.className = 'opcao';
      b.textContent = op;
      b.addEventListener('click', () => escolher(b, op, q, grade));
      grade.appendChild(b);
    });
  }

  function escolher(botao, escolha, q, grade) {
    if (grade.dataset.respondido) return;
    grade.dataset.respondido = '1';
    const { correct } = evaluateQuiz(q, escolha);
    deps.ctx.progress = recordResult(deps.ctx.progress, q.id, correct, Date.now());
    deps.ctx.save();

    if (correct) {
      acertos += 1;
      botao.classList.add('ok');
    } else {
      botao.classList.add('erro');
      // destaca a correta
      [...grade.children].find((el) => el.textContent === q.resposta)?.classList.add('ok');
    }
    setTimeout(proximo, 800);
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
        <p class="sub">Você acertou ${acertos} de ${questions.length}.</p>
        <p>
          <a class="btn" href="#/exercicio/${aulaId}/quiz">De novo</a>
          <a class="btn secundario" href="#/aula/${aulaId}">Voltar</a>
        </p>
      </div>`;
  }

  tela();
}
