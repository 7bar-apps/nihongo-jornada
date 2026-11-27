// Loja e inventário (rotas #/loja e #/inventario). Carregada sob demanda.
// Inventário no estilo Tibia: o boneco vestido, os espaços do corpo (cabeça,
// tronco, pernas, pés, ataque, defesa, companheiro) e a sacola com o resto.
import { porSlot, estadoItem, equipados, precoTexto, SLOTS } from '../engine/loja.js';
import { carregarCatalogo, carregarInventario, comprar, equipar, comprarReais, pedidosPendentes } from '../auth/loja.js';
import { personagemSvg, equipDe } from './samurai.js';
import { escapeHtml } from './ruby.js';

export async function mountLoja(container, _params, deps, aba = 'loja') {
  const { ctx } = deps;
  container.innerHTML = `<header class="topo"><a class="voltar" href="#/">‹ Mapa</a><p class="sub">Carregando…</p></header>`;
  if (!ctx.catalogo) ctx.catalogo = await carregarCatalogo();
  if (ctx.user && !ctx.inventario) ctx.inventario = await carregarInventario(ctx.user.id);
  let msg = '';
  // Aba de tipo da loja (Cabeça, Tronco… e Especiais por último). Começa na
  // primeira seção do corpo (cabeça), não nos especiais pagos, para não dar a
  // impressão de que é preciso pagar por tudo.
  let tipo = (porSlot(ctx.catalogo.filter((i) => i.moeda !== 'brl'))[0] || { slot: SLOTS[0].id }).slot;

  const saldoHtml = () => (ctx.carteira
    ? `<span class="saldo"><span class="moeda moeda-mon">文</span>${ctx.carteira.mon}<span class="moeda moeda-koban">金</span>${ctx.carteira.koban}</span>` : '');

  function lojaHtml(inv) {
    const card = (it) => {
      const est = estadoItem(it, inv, ctx.carteira);
      const botao = {
        entrar: `<a class="btn secundario" href="#/entrar">Entrar para comprar</a>`,
        'sem-saldo': `<button class="btn secundario" disabled>Saldo insuficiente</button>`,
        comprar: `<button class="btn" data-acao="comprar" data-id="${it.id}">Comprar</button>`,
        reais: `<button class="btn btn-reais" data-acao="reais" data-id="${it.id}">Comprar por ${precoTexto(it)}</button>`,
        possui: `<button class="btn secundario" data-acao="equipar" data-id="${it.id}">Equipar</button>`,
        equipado: `<button class="btn secundario" data-acao="tirar" data-id="${it.id}">✓ Equipado · tirar</button>`,
      }[est];
      return `<li class="item-card${est === 'equipado' ? ' item-eq' : ''}">
        <svg viewBox="-26 -62 52 68" class="item-preview" aria-hidden="true">${personagemSvg(ctx.personagem, { [it.slot]: it.id })}</svg>
        <span class="item-nome">${it.icone} ${escapeHtml(it.nome)}</span>
        ${est === 'possui' || est === 'equipado' ? '<span class="item-preco">na sua sacola</span>' : `<span class="item-preco${it.moeda === 'koban' ? ' koban' : ''}">${precoTexto(it)}</span>`}
        ${botao}</li>`;
    };
    const especiais = ctx.catalogo.filter((i) => i.moeda === 'brl');
    const comuns = porSlot(ctx.catalogo.filter((i) => i.moeda !== 'brl'));
    const abas = [...comuns.map((g) => ({ id: g.slot, nome: g.nome })), ...(especiais.length ? [{ id: 'especiais', nome: '✨ Especiais' }] : [])];
    const lista = tipo === 'especiais' ? especiais : (comuns.find((g) => g.slot === tipo) || comuns[0] || { itens: [] }).itens;
    return `<nav class="loja-tipos" role="tablist">${abas.map((a) => `<button role="tab" class="loja-tipo${a.id === tipo ? ' ativa' : ''}" aria-selected="${a.id === tipo}" data-tipo="${a.id}">${a.nome}</button>`).join('')}</nav>
      ${tipo === 'especiais' ? '<p class="sub">Companheiros míticos e peças lendárias. Pagamento seguro pelo Mercado Pago (Pix, cartão ou boleto); o item entra na sua sacola assim que o pagamento for confirmado.</p>' : ''}
      <ul class="loja-grade${tipo === 'especiais' ? ' especiais' : ''}">${lista.map(card).join('')}</ul>`;
  }

  function inventarioHtml(inv) {
    if (!ctx.user) return '<p class="centro sub">Entre na sua conta para ter um inventário.</p>';
    const eq = equipados(inv, ctx.catalogo);
    const celula = (s) => {
      const it = eq[s.id];
      return `<button class="inv-slot${it ? ' cheio' : ''}" style="grid-column:${s.pos[0]};grid-row:${s.pos[1]}"
        ${it ? `data-acao="tirar" data-id="${it.id}" title="Tirar ${escapeHtml(it.nome)}"` : 'disabled'}
        aria-label="${s.nome}${it ? `: ${escapeHtml(it.nome)}` : ' (vazio)'}">
        <span class="inv-icone">${it ? it.icone : ''}</span><span class="inv-rotulo">${s.nome}</span></button>`;
    };
    const naSacola = ctx.catalogo.filter((i) => inv.some((v) => v.item_id === i.id && !v.equipado));
    return `
      <div class="inv">
        <svg viewBox="-26 -62 52 68" class="inv-boneco" aria-hidden="true">${personagemSvg(ctx.personagem, equipDe(inv, ctx.catalogo))}</svg>
        <div class="inv-grade">${SLOTS.map(celula).join('')}</div>
      </div>
      <h2 class="loja-slot">🎒 Sacola</h2>
      ${naSacola.length ? `<ul class="sacola">${naSacola.map((it) => `
        <li><button class="sacola-item" data-acao="equipar" data-id="${it.id}" title="Equipar ${escapeHtml(it.nome)}">
          <span class="inv-icone">${it.icone}</span><span>${escapeHtml(it.nome)}</span></button></li>`).join('')}</ul>`
        : '<p class="sub">Vazia. Compre itens na loja com os Mon que você ganha estudando.</p>'}
      <p class="sub loja-nota">Toque num espaço para tirar o item; toque na sacola para vestir. Um item por espaço — o anterior volta para a sacola.</p>`;
  }

  function render() {
    const inv = ctx.user ? ctx.inventario || [] : [];
    container.innerHTML = `
      <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><p class="sub">${aba === 'loja' ? 'Loja' : 'Inventário'}</p>${saldoHtml()}</header>
      <nav class="abas">
        <a href="#/loja" class="${aba === 'loja' ? 'ativa' : ''}">🏮 Loja</a>
        <a href="#/inventario" class="${aba !== 'loja' ? 'ativa' : ''}">🎒 Inventário</a>
      </nav>
      ${msg ? `<p class="aviso-loja" role="status">${escapeHtml(msg)}</p>` : ''}
      ${aba === 'loja' ? lojaHtml(inv) : inventarioHtml(inv)}`;

    container.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => { tipo = b.dataset.tipo; msg = ''; render(); }));
    container.querySelectorAll('[data-acao]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      const id = b.dataset.id;
      const it = ctx.catalogo.find((i) => i.id === id);
      if (b.dataset.acao === 'reais') {
        msg = 'Abrindo o pagamento seguro do Mercado Pago…';
        render();
        const r = await comprarReais(id);
        if (r.ok) { location.href = r.url; return; }
        msg = /configurad/.test(r.erro) ? 'Pagamentos em reais ainda não estão ativos. Volte em breve!' : /já tem/.test(r.erro) ? 'Você já tem este item.' : 'Não foi possível abrir o pagamento agora.';
        render();
        return;
      }
      if (b.dataset.acao === 'comprar') {
        const r = await comprar(id);
        if (r.ok) { ctx.carteira = r.carteira; msg = `Você comprou: ${it.nome}! Está na sua sacola.`; }
        else msg = /insuficiente/.test(r.erro) ? 'Saldo insuficiente.' : /já tem/.test(r.erro) ? 'Você já tem este item.' : 'Não foi possível comprar agora.';
      } else {
        const sim = b.dataset.acao === 'equipar';
        const r = await equipar(id, sim);
        msg = r.ok ? (sim ? `${it.nome} equipado.` : `${it.nome} voltou para a sacola.`) : 'Não foi possível agora.';
      }
      ctx.inventario = await carregarInventario(ctx.user.id);
      render();
      deps.atualizarLaterais?.();
    }));
  }
  render();

  // Voltou do Mercado Pago: se houver pedido pendente, avisa e confere a sacola
  // por alguns segundos (o webhook costuma confirmar em instantes).
  if (ctx.user && aba !== 'loja') {
    const pend = await pedidosPendentes(ctx.user.id);
    if (pend.length) {
      msg = 'Pagamento em processamento… o item aparece na sacola assim que o Mercado Pago confirmar.';
      render();
      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        if (!container.isConnected) return;
        ctx.inventario = await carregarInventario(ctx.user.id);
        if (pend.some((p) => ctx.inventario.some((v) => v.item_id === p.item_id))) {
          msg = 'Pagamento confirmado! O item já está na sua sacola. 🎉';
          render();
          deps.atualizarLaterais?.();
          return;
        }
      }
      msg = 'Ainda aguardando a confirmação do pagamento. Se você pagou por boleto, pode levar até 3 dias úteis.';
      render();
    }
  }
}
