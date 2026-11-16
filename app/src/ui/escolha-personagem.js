// Escolha do personagem (samurai ou geisha), no primeiro acesso logado.
import { personagemSvg } from './samurai.js';
import { definirPersonagem } from '../auth/profile.js';

export function mountEscolha(container, _params, deps) {
  // Sessão ainda não carregada (ou visitante): volta ao mapa; o app traz de
  // volta para cá se, com o perfil lido, faltar o personagem.
  if (!deps.ctx.user) { deps.go('/'); return; }
  const jaTem = !!deps.ctx.personagem;

  const card = (tipo, nome) => `
    <button class="escolha-card" data-tipo="${tipo}" aria-label="${nome}">
      <svg viewBox="-26 -62 52 68" class="escolha-svg" aria-hidden="true">${personagemSvg(tipo)}</svg>
    </button>`;

  container.innerHTML = `
    <header class="topo">${jaTem ? '<a class="voltar" href="#/">‹ Mapa</a>' : ''}<p class="sub">Sua jornada</p></header>
    <div class="escolha">
      <h1 class="auth-titulo">Escolha seu personagem</h1>
      <p class="sub centro">Será a sua figura ao longo da jornada. Dá para trocar depois.</p>
      <div class="escolha-grade">
        ${card('samurai', 'Samurai')}
        ${card('geisha', 'Geisha')}
      </div>
    </div>`;

  container.querySelectorAll('.escolha-card').forEach((b) =>
    b.addEventListener('click', async () => {
      const tipo = b.dataset.tipo;
      deps.ctx.personagem = tipo;
      try { await definirPersonagem(deps.ctx.user.id, tipo); } catch (e) { console.warn(e); }
      deps.go('/');
    }));
}
