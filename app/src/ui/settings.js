// Tela de ajustes: tema (auto/claro/escuro), som e romaji — persistidos no progresso.
import { resolverTema } from '../engine/tema.js';

// Aplica a preferência de tema agora: espelha em localStorage (para o pré-paint do
// próximo boot) e seta data-tema no <html> (resolvido pela regra pura).
export function aplicarTema(pref) {
  try { localStorage.setItem('nihongo-tema', pref); } catch (e) { /* sem storage */ }
  const prefereEscuro = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.tema = resolverTema(pref, prefereEscuro);
}

const TEMAS = [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']];

export function mountSettings(container, _params, deps) {
  const { progress } = deps.ctx;
  const temaAtual = progress.settings.tema || 'auto';

  container.innerHTML = `
    <header class="topo">
      <a class="voltar" href="#/">‹ Mapa</a>
      <h1>Ajustes</h1>
    </header>
    <div class="ajuste-linha">
      <div>
        <div class="ajuste-titulo">Tema</div>
        <div class="sub">Claro, escuro ou seguindo o aparelho.</div>
      </div>
      <div class="tema-opcoes" id="tema" role="radiogroup" aria-label="Tema">
        ${TEMAS.map(([v, r]) => `<button class="tema-btn${temaAtual === v ? ' on' : ''}" role="radio" aria-checked="${temaAtual === v}" data-tema="${v}">${r}</button>`).join('')}
      </div>
    </div>
    <div class="ajuste-linha">
      <div>
        <div class="ajuste-titulo">Sons</div>
        <div class="sub">Efeitos curtos de acerto e erro nas lições.</div>
      </div>
      <button class="switch" id="som" role="switch" aria-checked="${!!progress.settings.som}">
        <span class="switch-bola"></span>
      </button>
    </div>
    <div class="ajuste-linha">
      <div>
        <div class="ajuste-titulo">Mostrar romaji</div>
        <div class="sub">Exibe a leitura em letras latinas como apoio.</div>
      </div>
      <button class="switch" id="romaji" role="switch" aria-checked="${progress.settings.romaji}">
        <span class="switch-bola"></span>
      </button>
    </div>
    <p class="sub creditos">Traços de kanji: <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a> © Ulrich Apel (CC BY-SA 3.0).</p>`;

  // Grava uma mudança de settings de forma imutável.
  const setSetting = (chave, valor) => {
    deps.ctx.progress = { ...deps.ctx.progress, settings: { ...deps.ctx.progress.settings, [chave]: valor } };
    deps.ctx.save();
  };

  // Tema: radiogroup. Troca aplica na hora (sem recarregar).
  container.querySelectorAll('#tema .tema-btn').forEach((b) => b.addEventListener('click', () => {
    const pref = b.dataset.tema;
    setSetting('tema', pref);
    aplicarTema(pref);
    container.querySelectorAll('#tema .tema-btn').forEach((x) => {
      const on = x === b;
      x.classList.toggle('on', on);
      x.setAttribute('aria-checked', String(on));
    });
  }));

  // Switches genéricos (som, romaji).
  const bindSwitch = (id, chave) => {
    const sw = container.querySelector(`#${id}`);
    const pinta = () => sw.classList.toggle('on', !!deps.ctx.progress.settings[chave]);
    pinta();
    sw.addEventListener('click', () => {
      const novo = !deps.ctx.progress.settings[chave];
      setSetting(chave, novo);
      sw.setAttribute('aria-checked', String(novo));
      pinta();
    });
  };
  bindSwitch('som', 'som');
  bindSwitch('romaji', 'romaji');
}
