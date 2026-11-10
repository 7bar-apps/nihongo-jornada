// Menu de uma aula: lista os tipos de exercício disponíveis.
import { TIPO_LABEL } from './labels.js';

export function mountAulaMenu(container, params, deps) {
  const { index } = deps.ctx;
  const aula = index.aulas.find((a) => a.id === params.id);
  if (!aula) {
    container.innerHTML = `<p class="aviso">Aula não encontrada.</p>`;
    return;
  }

  const header = document.createElement('header');
  header.className = 'topo';
  header.innerHTML = `<a class="voltar" href="#/">‹ Início</a>
    <h1>${aula.titulo}</h1>`;
  container.appendChild(header);

  const list = document.createElement('div');
  list.className = 'lista';
  for (const tipo of aula.tipos) {
    const a = document.createElement('a');
    a.className = 'cartao-tipo';
    a.href = `#/exercicio/${aula.id}/${tipo}`;
    a.textContent = TIPO_LABEL[tipo] || tipo;
    list.appendChild(a);
  }
  container.appendChild(list);
}
