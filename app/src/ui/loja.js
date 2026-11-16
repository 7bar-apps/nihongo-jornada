// Loja e inventário (rotas #/loja e #/inventario). Carregada sob demanda.
import { porSlot, estadoItem, equipados, precoTexto, SLOTS } from '../engine/loja.js';
import { carregarCatalogo, carregarInventario, comprar, equipar } from '../auth/loja.js';
import { escapeHtml } from './ruby.js';

export async function mountLoja(container, _params, deps, aba = 'loja') {
  const { ctx } = deps;
  container.innerHTML = `<header class="topo"><a class="voltar" href="#/">‹ Mapa</a><p class="sub">Carregando…</p></header>`;
  if (!ctx.catalogo) ctx.catalogo = await carregarCatalogo();
  if (ctx.user && !ctx.inventario) ctx.inventario = await carregarInventario(ctx.user.id);
  let msg = '';

  function render() {
    const inv = ctx.user ? ctx.inventario || [] : [];
    const meus = new Set(inv.map((v) => v.item_id));
    const lista = aba === 'loja' ? ctx.catalogo : ctx.catalogo.filter((i) => meus.has(i.id));
    const saldo = ctx.carteira
      ? `<span class="saldo"><span class="moeda moeda-mon">文</span>${ctx.carteira.mon}<span class="moeda moeda-koban">金</span>${ctx.carteira.koban}</span>` : '';
    const eq = equipados(inv, ctx.catalogo);

    const card = (it) => {
      const est = estadoItem(it, inv, ctx.carteira);
      const botao = {
        entrar: `<a class="btn secundario" href="#/entrar">Entrar para comprar</a>`,
        'sem-saldo': `<button class="btn secundario" disabled>Saldo insuficiente</button>`,
        comprar: `<button class="btn" data-acao="comprar" data-id="${it.id}">Comprar</button>`,
        possui: `<button class="btn secundario" data-acao="equipar" data-id="${it.id}">Equipar</button>`,
        equipado: `<button class="btn secundario" data-acao="tirar" data-id="${it.id}">✓ Equipado · tirar</button>`,
      }[est];
      return `<li class="item-card${est === 'equipado' ? ' item-eq' : ''}">
        <span class="item-icone" aria-hidden="true">${it.icone}</span>
        <span class="item-nome">${escapeHtml(it.nome)}</span>
        ${est === 'possui' || est === 'equipado' ? '<span class="item-preco">no inventário</span>' : `<span class="item-preco${it.moeda === 'koban' ? ' koban' : ''}">${precoTexto(it)}</span>`}
        ${botao}</li>`;
    };

    const grupos = porSlot(lista);
    container.innerHTML = `
      <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><p class="sub">${aba === 'loja' ? 'Loja' : 'Inventário'}</p>${saldo}</header>
      <nav class="abas">
        <a href="#/loja" class="${aba === 'loja' ? 'ativa' : ''}">🏮 Loja</a>
        <a href="#/inventario" class="${aba !== 'loja' ? 'ativa' : ''}">🎒 Inventário</a>
      </nav>
      ${aba !== 'loja' ? `<div class="equipados">${SLOTS.map((s) => `<div class="eq-slot"><span class="eq-icone">${eq[s.id] ? eq[s.id].icone : '·'}</span><span>${s.nome}</span></div>`).join('')}</div>` : ''}
      ${msg ? `<p class="aviso-loja" role="status">${escapeHtml(msg)}</p>` : ''}
      ${!ctx.user && aba !== 'loja' ? '<p class="centro sub">Entre na sua conta para ter um inventário.</p>' : ''}
      ${ctx.user && aba !== 'loja' && !grupos.length ? '<p class="centro sub">Seu inventário está vazio. Ganhe Mon estudando e visite a loja!</p>' : ''}
      ${grupos.map((g) => `<h2 class="loja-slot">${g.nome}</h2><ul class="loja-grade">${g.itens.map(card).join('')}</ul>`).join('')}
      ${aba === 'loja' ? '<p class="sub centro loja-nota">Os itens aparecem no seu personagem em breve.</p>' : ''}`;

    container.querySelectorAll('[data-acao]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      const id = b.dataset.id;
      const it = ctx.catalogo.find((i) => i.id === id);
      if (b.dataset.acao === 'comprar') {
        const r = await comprar(id);
        if (r.ok) { ctx.carteira = r.carteira; msg = `Você comprou: ${it.nome}!`; }
        else msg = /insuficiente/.test(r.erro) ? 'Saldo insuficiente.' : /já tem/.test(r.erro) ? 'Você já tem este item.' : 'Não foi possível comprar agora.';
      } else {
        const sim = b.dataset.acao === 'equipar';
        const r = await equipar(id, sim);
        msg = r.ok ? (sim ? `${it.nome} equipado.` : `${it.nome} guardado.`) : 'Não foi possível agora.';
      }
      ctx.inventario = await carregarInventario(ctx.user.id);
      render();
      deps.atualizarLaterais?.();
    }));
  }
  render();
}
