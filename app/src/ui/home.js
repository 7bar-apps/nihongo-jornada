// Tela inicial com barras de progresso. homeModel é puro (testável).
import { aulaProgress } from '../progress.js';

// entries: [{ id, titulo, tipos, itemIds }]  →  { aulas: [{ id, titulo, tipos, pct }] }
export function homeModel(entries, state) {
  return {
    aulas: entries.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      tipos: e.tipos,
      pct: aulaProgress(state, e.itemIds),
    })),
  };
}

export function mountHome(container, _params, deps) {
  const { index, content, progress } = deps.ctx;

  // Monta as entries juntando o index com os ids de itens de cada aula.
  const entries = index.aulas.map((a) => ({
    id: a.id,
    titulo: a.titulo,
    tipos: a.tipos,
    itemIds: content.byAula(a.id).map((it) => it.id),
  }));
  const model = homeModel(entries, progress);

  const header = document.createElement('header');
  header.className = 'topo topo-home';
  header.innerHTML = `
    <div>
      <h1>${index.titulo || 'Nihongo'}</h1>
      <p class="sub">Escolha uma aula para estudar</p>
    </div>
    <div class="topo-acoes">
      <a class="engrenagem" href="#/progresso" aria-label="Progresso">📊</a>
      <a class="engrenagem" href="#/ajustes" aria-label="Ajustes">⚙</a>
    </div>`;
  container.appendChild(header);

  const list = document.createElement('div');
  list.className = 'lista';
  for (const aula of model.aulas) {
    const pct = Math.round(aula.pct * 100);
    const a = document.createElement('a');
    a.className = 'cartao-aula';
    a.href = `#/sessao/${aula.id}`;
    a.innerHTML = `
      <div class="cartao-corpo">
        <span class="cartao-titulo">${aula.titulo}</span>
        <div class="barra"><div class="barra-fill" style="width:${pct}%"></div></div>
        <span class="cartao-pct">${pct}% dominado</span>
      </div>
      <span class="cartao-seta">›</span>`;
    list.appendChild(a);
  }
  container.appendChild(list);
}
