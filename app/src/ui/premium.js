// Página do Premium: o que inclui, os planos (passe mensal/anual) e a validade.
// A compra abre o checkout do Mercado Pago; quem libera é o webhook no servidor.
import { PLANOS, dataBR } from '../engine/premium.js';

const BENEFICIOS = [
  ['📊', 'Estatísticas completas', 'cada kanji, hiragana e katakana com seu % de acerto, tempo de estudo, sequência de dias e mais'],
  ['📝', 'Simulados do JLPT', 'provas N5 e N4 no formato do exame, com tempo, nota por seção e revisão'],
  ['🎯', 'Treino dos seus erros', 'uma sessão só com o que você mais erra'],
  ['文', 'Mon em dobro', 'todas as moedas Mon que você ganha nas lições valem 2×'],
];

export async function mountPremium(container, _params, deps) {
  const { ctx } = deps;
  let msg = '';

  function render() {
    const p = ctx.premium;
    const status = !ctx.user ? '<p class="sub">Entre na sua conta para assinar.</p>'
      : p && p.ativo ? `<p class="premium-ativo">金 Premium ativo até <strong>${dataBR(p.ate)}</strong> (${p.dias} ${p.dias === 1 ? 'dia' : 'dias'}). Comprar de novo soma os dias.</p>`
      : '';
    container.innerHTML = `
      <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><h1>金 Premium</h1></header>
      ${status}
      <ul class="premium-lista">${BENEFICIOS.map(([i, t, d]) => `<li><span class="premium-ico" aria-hidden="true">${i}</span><div><strong>${t}</strong><br><span class="sub">${d}</span></div></li>`).join('')}</ul>
      <div class="premium-planos">
        ${PLANOS.map((pl) => `<div class="premium-plano${pl.id === 'anual' ? ' destaque' : ''}">
          <h2>${pl.nome}</h2><p class="premium-preco">${pl.preco}</p><p class="sub">${pl.detalhe}</p>
          ${ctx.user ? `<button class="btn" data-plano="${pl.id}">${ctx.premium && ctx.premium.ativo ? 'Renovar' : 'Assinar'}</button>`
            : '<a class="btn" href="#/entrar">Entrar para assinar</a>'}
        </div>`).join('')}
      </div>
      <p class="sub premium-nota">Pagamento único por Pix, cartão ou boleto, pelo Mercado Pago. Não renova sozinho.</p>
      <p class="lat-msg" role="status">${msg}</p>`;
    container.querySelectorAll('[data-plano]').forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      msg = 'Abrindo o pagamento seguro do Mercado Pago…';
      render();
      const { assinarPremium } = await import('../auth/loja.js');
      const r = await assinarPremium(b.dataset.plano);
      if (r.ok) { location.href = r.url; return; }
      msg = /configurad/.test(r.erro) ? 'Pagamentos ainda não estão ativos. Volte em breve!' : 'Não foi possível abrir o pagamento agora.';
      render();
    }));
  }
  render();

  // Voltou do Mercado Pago: com pedido de premium pendente, confere a validade
  // por alguns segundos (o webhook costuma confirmar em instantes).
  if (!ctx.user) return;
  const { pedidosPendentes } = await import('../auth/loja.js');
  const pend = (await pedidosPendentes(ctx.user.id)).filter((x) => x.tipo === 'premium');
  if (!pend.length) return;
  const antes = ctx.premium && ctx.premium.ate;
  msg = 'Pagamento em processamento… o Premium é ativado assim que o Mercado Pago confirmar.';
  render();
  const { carregarPremium } = await import('../auth/carteira.js');
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    if (!container.isConnected) return;
    const p = await carregarPremium(ctx.user.id);
    if (p.ativo && p.ate !== antes) {
      ctx.premium = p;
      msg = 'Pagamento confirmado! Seu Premium está ativo. 🎉';
      render();
      deps.atualizarLaterais?.();
      return;
    }
  }
  msg = 'Ainda aguardando a confirmação. Se você pagou por boleto, pode levar até 3 dias úteis.';
  render();
}
