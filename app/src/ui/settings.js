// Tela de ajustes: interruptor de romaji (persistido no progresso).
export function mountSettings(container, _params, deps) {
  const { progress } = deps.ctx;

  container.innerHTML = `
    <header class="topo">
      <a class="voltar" href="#/">‹ Mapa</a>
      <h1>Ajustes</h1>
    </header>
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

  const sw = container.querySelector('#romaji');
  const pinta = () => sw.classList.toggle('on', deps.ctx.progress.settings.romaji);
  pinta();

  sw.addEventListener('click', () => {
    const atual = deps.ctx.progress.settings.romaji;
    deps.ctx.progress = {
      ...deps.ctx.progress,
      settings: { ...deps.ctx.progress.settings, romaji: !atual },
    };
    sw.setAttribute('aria-checked', String(!atual));
    pinta();
    deps.ctx.save();
  });
}
