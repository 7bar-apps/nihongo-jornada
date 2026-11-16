# Escrita de kanji guiada — Plano de Implementação (Parte B)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que o aluno escreva à mão os 24 kanji do módulo `kanji-n5`, em dois exercícios guiados — **traçar sobre a sombra** e **completar traços faltantes** — usando os dados de traço do KanjiVG, com conferência leve e offline.

**Architecture:** Dados de traço em `app/content/strokes.json` (gerados do KanjiVG por um script de dev). Lógica pura de conferência de traço em `engine/stroke.js`. A área de desenho `ui/write-canvas.js` amostra o caminho-alvo pelo próprio DOM (`SVGPathElement.getPointAtLength`) e chama `stroke.js`. Um novo tipo de desafio `escrever` entra na sessão da parada do `kanji-n5`.

**Tech Stack:** JavaScript ES modules, SVG/DOM para desenho, `node --test`. Sem dependências de runtime.

**Spec:** `docs/superpowers/specs/2026-11-13-escrita-kanji-e-romaji-hover-design.md` (Parte B).

## Global Constraints
- Sem dependências de runtime; sem `package.json`. (projeto)
- `node --test test/` passa; `node scripts/validate-content.mjs app/content` sai 0. (projeto)
- **Offline:** `strokes.json` é versionado e cacheado pelo service worker; o app não busca o KanjiVG em runtime. (spec §B)
- **Atribuição:** o cabeçalho de `strokes.json` e um aviso no app creditam o **KanjiVG (CC BY-SA, Ulrich Apel)**. (licença)
- Conferência **leve e generosa**: nunca reprova de forma dura; sempre dá para repetir o traço. (spec §B)
- Mobile: a área de desenho não rola a página (`touch-action: none`). (spec §B)
- Escopo: só os 24 kanji de `kanji-n5` agora. (spec §B)

## Review Focus
1. **Traço desenhado ao contrário** (fim→início): deve ser recusado (direção). *Teste:* Task 4 `stroke.js`.
2. **Kanji sem dados de traço** em `strokes.json`: o item não gera desafio `escrever` e cai nos de reconhecimento; o validador avisa. *Teste:* Task 3 (validador) e Task 5 (session-builder).
3. **Toque desenhando rola a página / multitoque**: a área captura o ponteiro e bloqueia o scroll; um segundo dedo não corrompe o traço. *Teste:* verificação no navegador (Task 6/7), viewport mobile.
4. **Kanji de 1 traço ou com muitos traços**: o fluxo conclui corretamente em ambos. *Teste:* Task 4/5 (sequência) e verificação visual.
5. **`strokes.json` ausente/inválido em runtime**: o app não quebra — a escrita some, o resto da sessão roda. *Teste:* Task 6 (carregamento tolerante) + verificação.

---

## Task 1: `parseKanjiSvg` — extrair traços do SVG (puro)

**Files:** Create `scripts/kanjivg.mjs`; Test `test/kanjivg.test.mjs`.
**Interfaces:** Produces `parseKanjiSvg(svg: string) -> { vb: string, tracos: string[] }` — `vb` é o `viewBox`; `tracos` são os `d` de cada `<path>` de traço, na ordem do documento.

- [ ] **Step 1: Teste (falha primeiro)** em `test/kanjivg.test.mjs`: dado um SVG de amostra embutido (com `viewBox="0 0 109 109"` e 2 `<path id="kvg:…-s1" kvg:type="…" d="M10,10…"/>`), `parseKanjiSvg` devolve `vb === '0 0 109 109'` e `tracos.length === 2`, com os `d` corretos na ordem.
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/kanjivg.test.mjs` → FAIL.
- [ ] **Step 3: Implementar `parseKanjiSvg`** em `scripts/kanjivg.mjs`: regex para `viewBox="…"` e para cada `<path …>` capturar o `d="…"` (atenção: há `kvg:type` entre `id` e `d`). Sem dependência de DOM.
- [ ] **Step 4: Rodar e ver passar** — PASS.
- [ ] **Step 5: Commit** — `git add scripts/kanjivg.mjs test/kanjivg.test.mjs && git commit -m "feat(kanji): parser de SVG do KanjiVG"`.

## Task 2: `fetch-strokes.mjs` e geração de `strokes.json`

**Files:** Create `scripts/fetch-strokes.mjs`; Create `app/content/strokes.json`.
**Interfaces:** Consumes `parseKanjiSvg`. Produces `app/content/strokes.json` no formato `{ "<kanji>": { "vb": "0 0 109 109", "tracos": ["M…", …] }, … }`, com um campo `_licenca` creditando o KanjiVG (CC BY-SA).

- [ ] **Step 1: Implementar `scripts/fetch-strokes.mjs`** (dev): lê os `kanji` do `app/content/mod-kanji-n5.json`; para cada um, monta o nome do arquivo (`codePoint.toString(16).padStart(5,'0') + '.svg'`), baixa de `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/<arquivo>`, passa por `parseKanjiSvg`, e grava `strokes.json` ordenado. Inclui `_licenca`.
- [ ] **Step 2: Rodar o script** — `node scripts/fetch-strokes.mjs`. Expected: cria `app/content/strokes.json` com entrada para os **24** kanji, cada uma com `tracos.length >= 1`.
- [ ] **Step 3: Conferir a saída** — `node -e "const s=require('./app/content/strokes.json'); const n=Object.keys(s).filter(k=>k!=='_licenca'); console.log(n.length, n.every(k=>s[k].tracos.length>=1))"` → Expected: `24 true`.
- [ ] **Step 4: Commit** — `git add scripts/fetch-strokes.mjs app/content/strokes.json && git commit -m "feat(kanji): strokes.json dos 24 kanji (KanjiVG)"`.

## Task 3: Validação de cobertura dos traços

**Files:** Modify `scripts/validate-content.mjs`; Test `test/validate-content.test.mjs`.
**Interfaces:** Consumes `strokes` no bundle (`loadBundleFromDir` passa a ler `strokes.json`). `validateContent` passa a avisar se um kanji do módulo `kanji-n5` não tiver entrada com `tracos` em `strokes`.

- [ ] **Step 1: Teste (falha primeiro)** em `test/validate-content.test.mjs`: um bundle com módulo `kanji-n5` cujo vocab tem um kanji sem entrada em `strokes` produz erro; com a entrada presente, não produz. (Regra só se aplica a `kanji-n5`.)
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/validate-content.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** em `validate-content.mjs`: aceitar `bundle.strokes`; `loadBundleFromDir` lê `strokes.json` (ausência → `{}`); no laço do módulo `kanji-n5`, para cada vocab com `kanji`, exigir `strokes[kanji]?.tracos?.length`.
- [ ] **Step 4: Rodar e ver passar** — PASS; e `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 5: Commit** — `git add scripts/validate-content.mjs test/validate-content.test.mjs && git commit -m "feat(kanji): validador exige traços para kanji-n5"`.

## Task 4: Motor de conferência de traço `stroke.js` (puro)

**Files:** Create `app/src/engine/stroke.js`; Test `test/stroke.test.mjs`.
**Interfaces:** Produces:
- `strokeOk(desenhado: {x,y}[], alvo: {x,y}[], opts?) -> boolean` — aceita se o início e o fim do traço desenhado estão perto do início/fim do alvo (tolerância `opts.tol`, default generosa ~22 no espaço 0–109) **e** a direção geral bate (produto escalar dos vetores início→fim > 0).
- `tracosVisiveis(total: number, modo: 'sombra'|'faltantes', feitos: number) -> { fantasma: number[], alvoAtual: number }` — índices dos traços mostrados como guia e o índice do traço a desenhar agora.

- [ ] **Step 1: Testes (falham primeiro)** em `test/stroke.test.mjs`:
  - `strokeOk` aceita um traço desenhado que segue o alvo (mesmos extremos, mesma direção).
  - recusa um traço **invertido** (extremos trocados / direção oposta).
  - recusa um traço **longe** do alvo.
  - `tracosVisiveis` no modo `sombra`: todos os traços são fantasma; `alvoAtual` = `feitos`.
  - `tracosVisiveis` no modo `faltantes`: os já `feitos` aparecem sólidos (não fantasma) e o próximo é o `alvoAtual`.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar** `stroke.js` (geometria pura; sem DOM).
- [ ] **Step 4: Rodar e ver passar** — PASS.
- [ ] **Step 5: Commit** — `git add app/src/engine/stroke.js test/stroke.test.mjs && git commit -m "feat(kanji): motor de conferência de traço"`.

## Task 5: Desafio `escrever` no session-builder

**Files:** Modify `app/src/engine/session-builder.js`; Test `test/session-builder.test.mjs`.
**Interfaces:** Consumes `strokes` (índice do conteúdo). Produces desafio `{ kind: 'escrever', itemId, kanji, vb, tracos, modo }` para itens com `kanji` que tenham entrada em `strokes`; `modo` sorteado entre `'sombra'` e `'faltantes'`.

- [ ] **Step 1: Teste (falha primeiro)** em `test/session-builder.test.mjs`: um item de kanji com dados de traço gera (ao menos às vezes, com rng fixo) um desafio `escrever` com `tracos` não vazio e `modo` ∈ {sombra, faltantes}; um item de kanji **sem** dados não gera `escrever`.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar**: `buildStopSession`/`desafioPara` passam a conhecer `strokes` (via parâmetro/opção) e incluem `escrever` entre os tipos de um item de kanji com traços. `content.js` expõe `strokes` ao montar a sessão.
- [ ] **Step 4: Rodar e ver passar** — PASS; `node --test test/` → `fail 0`.
- [ ] **Step 5: Commit** — `git add app/src/engine/session-builder.js app/src/content.js test/session-builder.test.mjs && git commit -m "feat(kanji): tipo de desafio escrever"`.

## Task 6: Área de desenho `write-canvas.js` e integração na sessão

**Files:** Create `app/src/ui/write-canvas.js`; Modify `app/src/modes/session.js`; Modify `app/styles.css`.
**Interfaces:** Consumes o desafio `escrever` e `strokeOk`/`tracosVisiveis`. `renderWrite(container, desafio, { onConcluido })` desenha o quadriculado, o guia (sombra ou traços sólidos conforme o modo), captura o traço do ponteiro, confere com `stroke.js`, avança traço a traço e chama `onConcluido()` ao fim.

- [ ] **Step 1:** Implementar `write-canvas.js`: SVG com `viewBox` do kanji; desenha os traços-guia (fantasma/sólidos) via `<path>`; captura `pointerdown/move/up` convertendo para coordenadas do viewBox; amostra o traço-alvo com `SVGPathElement.getPointAtLength`; chama `strokeOk`; traço aceito fica sólido e avança; botão "ver ordem" reexibe a numeração. `touch-action: none` na área.
- [ ] **Step 2:** Em `session.js`, `tela()` roteia `d.kind === 'escrever'` para `renderWrite`, que ao concluir chama `registrar(d.itemId, true)` e `proximo()`. CSS da área em `styles.css`.
- [ ] **Step 3:** `node --test test/` → `fail 0` (lógica pura intacta); `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 4: Verificação no navegador** (PC e viewport mobile): numa parada de `kanji-n5`, aparece o desafio de escrever; traçar sobre a sombra aceita os traços na ordem; o modo "faltantes" mostra alguns traços e pede os demais; não rola a página ao desenhar; "ver ordem" funciona; temas claro/escuro.
- [ ] **Step 5: Commit** — `git add app/src/ui/write-canvas.js app/src/modes/session.js app/styles.css && git commit -m "feat(kanji): área de desenho e integração na sessão"`.

## Task 7: Offline e atribuição

**Files:** Modify `app/service-worker.js`; Modify `app/index.html` (ou tela de ajustes) para a atribuição KanjiVG.
**Interfaces:** `strokes.json` entra na lista de cache do service worker; um crédito "Traços: KanjiVG (CC BY-SA)" aparece no app (rodapé de ajustes).

- [ ] **Step 1:** Adicionar `content/strokes.json` ao cache do service worker (e bump da versão do cache).
- [ ] **Step 2:** Incluir a atribuição do KanjiVG nos ajustes.
- [ ] **Step 3: Verificação offline** — carregar o app, desligar a rede (DevTools) e confirmar que a parada de escrita ainda funciona.
- [ ] **Step 4: Commit** — `git add app/service-worker.js app/src/ui/settings.js && git commit -m "feat(kanji): cache offline dos traços e atribuição KanjiVG"`.

---

## Self-review (feito)
- **Cobertura da spec (Parte B):** dados KanjiVG (T1–T2), validação (T3), conferência leve + dois modos (T4), desafio integrado na mesma parada (T5–T6), offline + atribuição (T7).
- **Granularidade:** cada tarefa entrega algo testável e commitável; a lógica pura (parser, stroke, session-builder, validador) tem teste antes da implementação; a UI (T6) e o offline (T7) têm verificação no navegador.
- **Consistência:** `parseKanjiSvg` (T1) → `fetch-strokes` (T2); `strokes` flui para validador (T3), session-builder (T5) e UI (T6); `strokeOk`/`tracosVisiveis` (T4) consumidos por `write-canvas` (T6) com as mesmas assinaturas.
- **Proporção:** o plano fixa assinaturas, formato de dados e testes; deixa a renderização exata do SVG e a amostragem ao implementador.
- **Risco de rede resolvido:** KanjiVG confirmado acessível (status 200) neste ambiente; `strokes.json` fica versionado e o runtime é offline.
