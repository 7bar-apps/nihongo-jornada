// Laterais do site. Esquerda: perfil, inventário, estatísticas e ajustes.
// Direita: premium, apoio, contato e sugestões. Em telas largas ficam fixas ao
// lado do app; em telas estreitas abrem como gaveta pelos botões ☰ e ♡ do mapa.
import { statsModel } from './stats.js';
import { equipados, SLOTS } from '../engine/loja.js';
import { personagemSvg, equipDe } from './samurai.js';
import { escapeHtml } from './ruby.js';
import { dataBR } from '../engine/premium.js';

const CONTATO = 'edu.franca13@gmail.com';

// Nome para mostrar: o do Google (ou definido na conta); sem nome, o começo do e-mail.
export function nomeDoUsuario(user) {
  const m = (user && user.user_metadata) || {};
  return m.full_name || m.name || (user && user.email ? user.email.split('@')[0] : 'Sua conta');
}

export function montarLaterais(deps) {
  const esq = document.getElementById('lateral-esq');
  const dir = document.getElementById('lateral-dir');
  if (!esq || !dir) return;
  const { ctx } = deps;
  const st = ctx.content ? statsModel(ctx.content, ctx.progress) : null;
  const eq = equipados(ctx.inventario || [], ctx.catalogo || []);
  const nome = ctx.user ? escapeHtml(nomeDoUsuario(ctx.user)) : 'Visitante';
  const prem = ctx.premium;
  const fechar = '<button class="lateral-fechar" data-fechar aria-label="Fechar">×</button>';

  const rota = location.hash.replace(/^#/, '') || '/';
  const ativo = (href) => (href === '/' ? rota === '/' || rota.startsWith('/parada') : rota.startsWith(href));
  // Ordem: logo · Jornada · perfil (conta no boneco/nome) · Inventário + Loja ·
  // Progresso · Ajustes (no fim de tudo).
  esq.innerHTML = `${fechar}
    <a class="lat-logo" href="#/">Nihongo no tabi</a>
    <nav class="lat-menu" aria-label="Menu principal">
      <a class="lat-menu-item${ativo('/') ? ' ativo' : ''}" href="#/"><span aria-hidden="true">🗺️</span>Jornada</a>
    </nav>
    <section class="lat-bloco lat-perfil">
      <a href="#/entrar" class="lat-boneco-link${ctx.user ? ' conta-logada' : ''}" aria-label="${ctx.user ? 'Sua conta' : 'Entrar'}">
        <svg viewBox="-26 -62 52 68" class="lat-boneco" aria-hidden="true">${personagemSvg(ctx.personagem, equipDe(ctx.inventario, ctx.catalogo))}</svg>
      </a>
      <div>
        <a class="lat-nome" href="#/entrar">${nome}</a>${prem && prem.ativo ? ' <a class="selo-premium" href="#/premium" title="Premium ativo">金 Premium</a>' : ''}
        ${ctx.carteira ? `<div class="saldo"><span class="moeda moeda-mon">文</span>${ctx.carteira.mon}<span class="moeda moeda-koban">金</span>${ctx.carteira.koban}</div>`
          : '<a class="lat-link" href="#/entrar">Entrar para salvar e ganhar Mon</a>'}
      </div>
    </section>
    <section class="lat-bloco${ativo('/inventario') || ativo('/loja') ? ' lat-ativo' : ''}">
      <h3 class="lat-titulo-duplo"><a href="#/inventario">🎒 Inventário</a><a href="#/loja">🏮 Loja</a></h3>
      <a class="lat-eq" href="#/inventario" aria-label="Abrir inventário">${SLOTS.map((s) => `<span class="lat-eq-slot" title="${s.nome}">${eq[s.id] ? eq[s.id].icone : '·'}</span>`).join('')}</a>
    </section>
    ${st ? `<section class="lat-bloco${ativo('/progresso') ? ' lat-ativo' : ''}">
      <h3><a href="#/progresso">📊 Progresso</a></h3>
      <p class="lat-stat"><strong>${st.paradasConcluidas}</strong> de ${st.totalParadas} paradas concluídas</p>
      <p class="lat-stat"><strong>${st.dominados}</strong> de ${st.totalItens} itens dominados</p>
      <div class="barra"><div class="barra-fill" style="width:${Math.round(st.pctGeral * 100)}%"></div></div>
      <a class="lat-link" href="#/progresso">Ver progresso completo</a>
      <a class="lat-link" href="#/treino">🎯 Treinar meus erros</a>
    </section>` : ''}
    <section class="lat-bloco${ativo('/simulado') ? ' lat-ativo' : ''}">
      <h3><a href="#/simulados">📝 Simulados JLPT</a>${prem && prem.ativo ? '' : ' <span class="lat-cadeado" title="Premium">🔒</span>'}</h3>
      <div class="lat-simulados">${['N5', 'N4'].map((n) => {
        const u = [...((ctx.progress && ctx.progress.simulados) || [])].reverse().find((r) => r.nivel === n);
        return `<a class="lat-sim" href="${prem && prem.ativo ? `#/simulado/${n.toLowerCase()}` : '#/premium'}">${n}${u ? ` <span class="${u.aprovado ? 'c-bom' : 'c-ruim'}">${u.total}</span>` : ''}</a>`;
      }).join('')}</div>
      <a class="lat-link" href="${prem && prem.ativo ? '#/nivelamento' : '#/premium'}">🎚️ Teste de nivelamento</a>
    </section>
    <section class="lat-bloco lat-ajustes${ativo('/ajustes') ? ' lat-ativo' : ''}">
      <h3><a href="#/ajustes">⚙️ Ajustes</a></h3>
    </section>`;

  dir.innerHTML = `${fechar}
    <section class="lat-bloco lat-premium">
      <h3>金 Premium</h3>
      ${prem && prem.ativo
        ? `<p>Ativo até <strong>${dataBR(prem.ate)}</strong>.${prem.acabando ? ` <span class="premium-aviso">Acaba em ${prem.dias} ${prem.dias === 1 ? 'dia' : 'dias'}.</span>` : ''}</p>
           <a class="btn${prem.acabando ? '' : ' secundario'}" href="#/premium">Renovar</a>`
        : `<p>Simulados do JLPT no formato do exame, com tempo e nota por seção, e Mon em dobro.</p>
           <p class="premium-precos">R$ 9,90/mês · R$ 79,90/ano</p>
           <a class="btn" href="#/premium">Conhecer o Premium</a>`}
    </section>
    <section class="lat-bloco">
      <h3>♡ Apoie o projeto</h3>
      <p>O Nihongo no tabi é feito por uma pessoa só. Doações ajudam a manter o site no ar.</p>
      <div class="doar-valores">
        <button class="btn secundario" data-doar="500">R$ 5</button>
        <button class="btn secundario" data-doar="1000">R$ 10</button>
        <button class="btn secundario" data-doar="2000">R$ 20</button>
      </div>
      <form class="doar-outro" id="doar-outro">
        <label>Outro valor (R$)<input id="doar-valor" type="number" min="2" max="500" step="1" inputmode="numeric" placeholder="ex.: 15"></label>
        <button class="btn" type="submit">Doar</button>
      </form>
      <p class="lat-msg" id="doar-msg" role="status">Pix, cartão ou boleto, pelo Mercado Pago.</p>
    </section>
    <section class="lat-bloco">
      <h3>✉ Contato</h3>
      <a class="lat-link" href="mailto:${CONTATO}?subject=Nihongo%20no%20tabi">${CONTATO}</a>
    </section>
    <section class="lat-bloco">
      <h3>💡 Sugestões</h3>
      ${ctx.user ? `<form id="sugestao">
          <textarea id="sug-texto" rows="2" maxlength="2000" placeholder="O que podemos melhorar?" required></textarea>
          <button class="btn secundario" type="submit">Enviar</button>
          <p class="lat-msg" id="sug-msg" role="status"></p>
        </form>`
        : `<p>Entre na conta para enviar sugestões aqui, ou escreva para <a class="lat-link" href="mailto:${CONTATO}?subject=Sugest%C3%A3o">${CONTATO}</a>.</p>`}
    </section>`;

  // Doação: abre o checkout do Mercado Pago com o valor escolhido.
  const doarMsg = dir.querySelector('#doar-msg');
  const iniciarDoacao = async (centavos) => {
    if (!(centavos >= 200 && centavos <= 50000)) { doarMsg.textContent = 'Escolha um valor entre R$ 2 e R$ 500.'; return; }
    doarMsg.textContent = 'Abrindo o pagamento seguro…';
    const { doar } = await import('../auth/loja.js');
    const r = await doar(centavos);
    if (r.ok) location.href = r.url;
    else doarMsg.textContent = 'Não foi possível abrir a doação agora. Tente de novo em instantes.';
  };
  dir.querySelectorAll('[data-doar]').forEach((b) => b.addEventListener('click', () => iniciarDoacao(Number(b.dataset.doar))));
  dir.querySelector('#doar-outro').addEventListener('submit', (e) => {
    e.preventDefault();
    iniciarDoacao(Math.round(Number(dir.querySelector('#doar-valor').value) * 100));
  });

  for (const el of [esq, dir]) el.querySelector('[data-fechar]').addEventListener('click', () => el.classList.remove('aberta'));
  dir.querySelector('#sugestao')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = dir.querySelector('#sug-texto').value.trim();
    const out = dir.querySelector('#sug-msg');
    if (texto.length < 3) { out.textContent = 'Escreva um pouco mais.'; return; }
    const { enviarSugestao } = await import('../auth/loja.js');
    const r = await enviarSugestao(ctx.user.id, texto);
    out.textContent = r.ok ? 'Obrigado! Sugestão enviada.' : 'Não foi possível enviar agora.';
    if (r.ok) dir.querySelector('#sug-texto').value = '';
  });
}

// Abre uma lateral como gaveta (telas estreitas).
export function abrirLateral(lado) {
  document.getElementById(lado === 'dir' ? 'lateral-dir' : 'lateral-esq')?.classList.add('aberta');
}
