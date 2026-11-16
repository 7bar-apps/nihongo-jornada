// Tela de conta: entrar, cadastrar e recuperar senha. Carregada sob demanda
// (import dinâmico), para o app educacional não depender do Supabase no boot.
import { signInGoogle, signInEmail, signUpEmail, resetPassword, signOut } from '../auth/session.js';
import { escapeHtml } from './ruby.js';
import { nomeDoUsuario } from './laterais.js';
import { personagemSvg, equipDe } from './samurai.js';

function traduzErro(m = '') {
  if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/already registered|already exists|user already/i.test(m)) return 'Este e-mail já tem conta. Tente entrar.';
  if (/password should be at least|at least 6/i.test(m)) return 'A senha precisa de ao menos 6 caracteres.';
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
  if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  return 'Não foi possível concluir. ' + m;
}

export function mountAuth(container, _params, deps) {
  // Já logado: mostra a conta e a opção de sair.
  if (deps.ctx && deps.ctx.user) {
    const { ctx } = deps;
    const email = ctx.user.email || '';
    const nome = nomeDoUsuario(ctx.user);
    const carteira = ctx.carteira
      ? `<span class="saldo"><span class="moeda moeda-mon">文</span>${ctx.carteira.mon}<span class="moeda moeda-koban">金</span>${ctx.carteira.koban}</span>` : '';
    container.innerHTML = `
      <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><p class="sub">Conta</p></header>
      <div class="auth conta">
        <svg viewBox="-26 -62 52 68" class="conta-boneco" aria-hidden="true">${personagemSvg(ctx.personagem, equipDe(ctx.inventario, ctx.catalogo))}</svg>
        <h1 class="auth-titulo">${escapeHtml(nome)}</h1>
        <p class="sub">${escapeHtml(email)}</p>
        ${carteira}
        <dl class="conta-dados">
          <dt>Personagem</dt><dd>${ctx.personagem === 'geisha' ? 'Geisha' : 'Samurai'} · <a href="#/personagem">trocar</a></dd>
          <dt>Progresso</dt><dd>salvo na nuvem · <a href="#/progresso">ver</a></dd>
          <dt>Itens</dt><dd>${(ctx.inventario || []).length} na sacola · <a href="#/inventario">inventário</a></dd>
        </dl>
        <button class="btn secundario" id="sair">Sair</button>
      </div>`;
    container.querySelector('#sair').addEventListener('click', async () => {
      await signOut();
      deps.go('/');
    });
    return;
  }

  let modo = 'entrar'; // 'entrar' | 'cadastrar' | 'recuperar'

  function render() {
    const titulo = modo === 'cadastrar' ? 'Criar conta' : modo === 'recuperar' ? 'Recuperar senha' : 'Entrar na jornada';
    const rotuloBotao = modo === 'cadastrar' ? 'Cadastrar' : modo === 'recuperar' ? 'Enviar link' : 'Entrar';
    container.innerHTML = `
      <header class="topo"><a class="voltar" href="#/">‹ Mapa</a><p class="sub">Conta</p></header>
      <div class="auth">
        <h1 class="auth-titulo">${titulo}</h1>
        ${modo !== 'recuperar' ? `
          <button class="btn secundario auth-google" id="google">Entrar com Google</button>
          <p class="auth-ou"><span>ou</span></p>` : ''}
        <form id="form" class="auth-form" novalidate>
          <label class="auth-campo">E-mail
            <input type="email" id="email" required autocomplete="email" placeholder="voce@exemplo.com">
          </label>
          ${modo !== 'recuperar' ? `
          <label class="auth-campo">Senha
            <input type="password" id="senha" required minlength="6"
              autocomplete="${modo === 'cadastrar' ? 'new-password' : 'current-password'}" placeholder="mínimo 6 caracteres">
          </label>` : ''}
          <button class="btn" type="submit" id="enviar">${rotuloBotao}</button>
        </form>
        <p class="auth-msg oculto" id="msg" aria-live="polite"></p>
        <nav class="auth-links">
          ${modo === 'entrar' ? `<a href="#" data-modo="recuperar">Esqueci a senha</a><a href="#" data-modo="cadastrar">Criar conta</a>` : ''}
          ${modo === 'cadastrar' ? `<a href="#" data-modo="entrar">Já tenho conta</a>` : ''}
          ${modo === 'recuperar' ? `<a href="#" data-modo="entrar">Voltar a entrar</a>` : ''}
        </nav>
        <p class="auth-legal">Ao criar uma conta você concorda com os <a href="termos.html">Termos de Uso</a> e a <a href="privacidade.html">Política de Privacidade</a>.</p>
      </div>`;
    liga();
  }

  function mostrarMsg(texto, erro) {
    const el = container.querySelector('#msg');
    el.textContent = texto;
    el.classList.remove('oculto');
    el.classList.toggle('auth-erro', !!erro);
  }

  function liga() {
    container.querySelector('#google')?.addEventListener('click', () => signInGoogle());
    container.querySelectorAll('[data-modo]').forEach((a) =>
      a.addEventListener('click', (e) => { e.preventDefault(); modo = a.dataset.modo; render(); }));

    container.querySelector('#form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = container.querySelector('#email').value.trim();
      const senha = container.querySelector('#senha')?.value || '';
      const enviar = container.querySelector('#enviar');
      enviar.disabled = true;
      try {
        if (modo === 'recuperar') {
          const { error } = await resetPassword(email);
          if (error) throw error;
          mostrarMsg('Enviamos um link de recuperação para o seu e-mail.');
        } else if (modo === 'cadastrar') {
          const { data, error } = await signUpEmail(email, senha);
          if (error) throw error;
          if (data.session) deps.go('/');
          else mostrarMsg('Conta criada! Confirme pelo link enviado ao e-mail e depois entre.');
        } else {
          const { error } = await signInEmail(email, senha);
          if (error) throw error;
          deps.go('/');
        }
      } catch (err) {
        mostrarMsg(traduzErro(err && err.message), true);
      } finally {
        enviar.disabled = false;
      }
    });
  }

  render();
}
