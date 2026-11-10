// Tela inicial (versão mínima; a Tarefa 9 acrescenta barras de progresso).
export function mountHome(container, _params, deps) {
  const { index } = deps.ctx;
  const header = document.createElement('header');
  header.className = 'topo';
  header.innerHTML = `<h1>${index.titulo || 'Nihongo'}</h1>
    <p class="sub">Escolha uma aula para estudar</p>`;
  container.appendChild(header);

  const list = document.createElement('div');
  list.className = 'lista';
  for (const aula of index.aulas) {
    const a = document.createElement('a');
    a.className = 'cartao-aula';
    a.href = `#/aula/${aula.id}`;
    a.innerHTML = `<span class="cartao-titulo">${aula.titulo}</span>
      <span class="cartao-seta">›</span>`;
    list.appendChild(a);
  }
  container.appendChild(list);
}
