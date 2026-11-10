// Roteador simples baseado em hash (#/rota). Sem dependências.

// Converte um padrão "/aula/:id" num regex + nomes de parâmetros.
function compile(pattern) {
  const names = [];
  const re = pattern.replace(/:[^/]+/g, (m) => {
    names.push(m.slice(1));
    return '([^/]+)';
  });
  return { re: new RegExp('^' + re + '$'), names };
}

export function createRouter(routes, { render }) {
  const compiled = routes.map((r) => ({ ...r, ...compile(r.pattern) }));

  function resolve() {
    const path = (location.hash || '#/').replace(/^#/, '') || '/';
    for (const route of compiled) {
      const m = path.match(route.re);
      if (m) {
        const params = {};
        route.names.forEach((n, i) => (params[n] = decodeURIComponent(m[i + 1])));
        render(route.handler, params);
        return;
      }
    }
    // rota não encontrada → início
    location.hash = '#/';
  }

  window.addEventListener('hashchange', resolve);
  return { start: resolve, go: (path) => (location.hash = '#' + path) };
}
