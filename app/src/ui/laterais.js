// Laterais do site. Esquerda: perfil, inventário, estatísticas e ajustes.
// Direita: premium, apoio, contato e sugestões. Em telas largas ficam fixas ao
// lado do app; em telas estreitas abrem como gaveta pelos botões ☰ e ♡ do mapa.
import { statsModel } from './stats.js';
import { equipados, SLOTS } from '../engine/loja.js';
import { personagemSvg, equipDe } from './samurai.js';
import { escapeHtml } from './ruby.js';

const CONTATO = 'edu.franca13@gmail.com';

export function montarLaterais(deps) {
  const esq = document.getElementById('lateral-esq');
  const dir = document.getElementById('lateral-dir');
  if (!esq || !dir) return;
  const { ctx } = deps;
  const st = ctx.content ? statsModel(ctx.content, ctx.progress) : null;
  const eq = equipados(ctx.inventario || [], ctx.catalogo || []);
  const nome = ctx.user ? escapeHtml(ctx.user.email || 'Sua conta') : 'Visitante';
  const fechar = '<button class="lateral-fechar" data-fechar aria-label="Fechar">×</button>';

  const rota = location.hash.replace(/^#/, '') || '/';
  const item = (href, icone, rotulo, extra = '') => {
    const ativo = href === '/' ? rota === '/' || rota.startsWith('/parada') : rota.startsWith(href);
    return `<a class="lat-menu-item${ativo ? ' ativo' : ''}${extra}" href="#${href}"><span aria-hidden="true">${icone}</span>${rotulo}</a>`;
  };
  esq.innerHTML = `${fechar}
    <a class="lat-logo" href="#/">Nihongo <span>no tabi</span></a>
    <nav class="lat-menu" aria-label="Menu principal">
      ${item('/', '🗺️', 'Jornada')}
      ${item('/loja', '🏮', 'Loja')}
      ${item('/inventario', '🎒', 'Inventário')}
      ${item('/progresso', '📊', 'Progresso')}
      ${item('/ajustes', '⚙️', 'Ajustes')}
      ${item('/entrar', '👤', ctx.user ? 'Conta' : 'Entrar', ctx.user ? ' conta-logada' : '')}
    </nav>
    <section class="lat-bloco lat-perfil">
      <svg viewBox="-26 -62 52 68" class="lat-boneco" aria-hidden="true">${personagemSvg(ctx.personagem, equipDe(ctx.inventario, ctx.catalogo))}</svg>
      <div>
        <strong class="lat-nome">${nome}</strong>
        ${ctx.carteira ? `<div class="saldo"><span class="moeda moeda-mon">文</span>${ctx.carteira.mon}<span class="moeda moeda-koban">金</span>${ctx.carteira.koban}</div>`
          : '<a class="lat-link" href="#/entrar">Entrar para salvar e ganhar Mon</a>'}
      </div>
    </section>
    <section class="lat-bloco">
      <h3>🎒 Inventário</h3>
      <div class="lat-eq">${SLOTS.map((s) => `<span class="lat-eq-slot" title="${s.nome}">${eq[s.id] ? eq[s.id].icone : '·'}</span>`).join('')}</div>
      <a class="lat-link" href="#/inventario">Abrir inventário</a> · <a class="lat-link" href="#/loja">Loja 🏮</a>
    </section>
    ${st ? `<section class="lat-bloco">
      <h3>📊 Estatísticas</h3>
      <p class="lat-stat"><strong>${st.paradasConcluidas}</strong> de ${st.totalParadas} paradas concluídas</p>
      <p class="lat-stat"><strong>${st.dominados}</strong> de ${st.totalItens} itens dominados</p>
      <div class="barra"><div class="barra-fill" style="width:${Math.round(st.pctGeral * 100)}%"></div></div>
      <a class="lat-link" href="#/progresso">Ver progresso completo</a>
    </section>` : ''}`;

  dir.innerHTML = `${fechar}
    <section class="lat-bloco lat-premium">
      <h3>金 Premium</h3>
      <p>Pacotes de Koban e assinatura premium, com itens exclusivos e apoio ao projeto.</p>
      <button class="btn" disabled>Em breve</button>
    </section>
    <section class="lat-bloco">
      <h3>♡ Apoie o projeto</h3>
      <p>O Nihongo no tabi é feito por uma pessoa só. Doações ajudam a manter o site no ar.</p>
      <button class="btn secundario" disabled>Doações em breve</button>
    </section>
    <section class="lat-bloco">
      <h3>✉ Contato</h3>
      <a class="lat-link" href="mailto:${CONTATO}?subject=Nihongo%20no%20tabi">${CONTATO}</a>
    </section>
    <section class="lat-bloco">
      <h3>💡 Sugestões</h3>
      ${ctx.user ? `<form id="sugestao">
          <textarea id="sug-texto" rows="3" maxlength="2000" placeholder="O que podemos melhorar?" required></textarea>
          <button class="btn secundario" type="submit">Enviar</button>
          <p class="lat-msg" id="sug-msg" role="status"></p>
        </form>`
        : `<p>Entre na conta para enviar sugestões aqui, ou escreva para <a class="lat-link" href="mailto:${CONTATO}?subject=Sugest%C3%A3o">${CONTATO}</a>.</p>`}
    </section>`;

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
