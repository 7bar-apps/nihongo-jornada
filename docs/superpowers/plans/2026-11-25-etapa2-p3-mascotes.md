# Etapa 2 · Parte 3 — Mascotes e frases de incentivo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar vida ao elenco de mascotes (gato, shiba, sapo) que se revezam por lição e aparecem com expressões e **frases curtas de incentivo** na barra de feedback e na tela de fim — e, de passagem, estilizar o texto revelado da barra (minor da Parte 2).

**Architecture:** Lógica pura em `engine/mascote.js`: a lista do elenco, `mascoteDaParada(stopId)` (sorteio estável = mesma lição sempre o mesmo bichinho, revezando entre lições) e `fraseIncentivo(situacao, rng)` (banco de frases por situação). A arte fica em `ui/mascote-svg.js` (`svgMascote(id, expressao)` → SVG inline), separada da lógica, fácil de estender. `modes/session.js` passa a mostrar o mascote + frase em `mostrarFeedback` (expressão conforme acerto/erro) e em `fim()` (comemorando/pensativo conforme o resultado). CSS posiciona o mascote e estiliza o texto revelado. Decorativo (`aria-hidden`), nunca bloqueia o estudo.

**Tech Stack:** JavaScript puro (ES modules), SVG inline, CSS, `node:test` (sem DOM), PWA.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa2-design-system-design.md` (§2, §5, §7.1, §9).

## Global Constraints

- Sem build; JS puro; mobile-first; offline; suíte verde (`node --test test/`, base 644).
- **Grátis**; os 3 mascotes desde o início; estrutura pronta para adicionar mais.
- **Separado do avatar do jogador** (samurai); nada de loja/moedas aqui.
- Mascote é **decorativo** (`aria-hidden="true"`), com texto equivalente ao lado; não atrasa nem bloqueia a resposta.
- `prefers-reduced-motion`: sem animação de entrada do mascote.

## Review Focus

- **Rotação estável:** a mesma lição mostra sempre o mesmo mascote; lições diferentes se distribuem pelo elenco. → Task 1 (teste de determinismo + distribuição).
- **Frase da situação certa:** acerto puxa do banco de acerto; erro do de erro; fim bom/fraco idem. → Task 1 (teste por situação).
- **Expressão conforme o resultado:** barra de acerto = feliz/comemorando; erro = triste/pensativo; fim bom = comemorando, fraco = pensativo. → Task 3 (navegador).
- **Offline/robustez:** id de mascote desconhecido não quebra a tela (fallback). → Task 2 (teste de `svgMascote` com id inválido) ou Task 1.
- **Acessibilidade:** o mascote é `aria-hidden`; a frase é texto real. → Task 3 (navegador).

---

### Task 1: Seleção de mascote e banco de frases (puro, TDD)

**Files:**
- Create: `app/src/engine/mascote.js`
- Test: `test/mascote.test.mjs`

**Interfaces:**
- Produces:
  - `MASCOTES` → `['neko','shiba','kaeru']` (ids; nomes opcionais para rótulo).
  - `mascoteDaParada(stopId)` → id do elenco; **determinístico** (hash estável do stopId) e cobrindo todo o elenco ao longo das paradas.
  - `fraseIncentivo(situacao, rng = Math.random)` → string, sorteada do banco de `situacao` ∈ `{'acerto','erro','fimBom','fimFraco'}`; situação desconhecida → string vazia.

- [ ] **Step 1: Escrever os testes que falham** em `test/mascote.test.mjs`: (a) `mascoteDaParada('n5-01-saudacoes-1')` é estável entre chamadas e pertence a `MASCOTES`; (b) paradas diferentes cobrem mais de um mascote (distribuição); (c) `fraseIncentivo('acerto', () => 0)` retorna a 1ª frase de acerto; `fraseIncentivo('xyz')` → `''`.
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/mascote.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** `MASCOTES`, `mascoteDaParada` (hash simples dos char codes mod `MASCOTES.length`) e `fraseIncentivo` + o banco `FRASES` (3–6 frases por situação, tom brincalhão PT-BR).
- [ ] **Step 4: Rodar e ver passar** — `node --test test/mascote.test.mjs test/` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(mascote): seleção estável por lição e banco de frases"`.

---

### Task 2: Arte dos mascotes + CSS (inclui texto revelado)

**Files:**
- Create: `app/src/ui/mascote-svg.js`
- Modify: `app/styles.css`
- Test: `test/mascote-svg.test.mjs` (fallback) — opcional/pequeno

**Interfaces:**
- Produces: `svgMascote(id, expressao)` → string SVG inline (`<svg …>…</svg>`). `expressao` ∈ `{'feliz','comemorando','triste','pensativo'}`. Id/expressão desconhecidos caem num padrão (sem quebrar).

- [ ] **Step 1: Teste do fallback** — `test/mascote-svg.test.mjs`: `svgMascote('neko','feliz')` contém `<svg`; `svgMascote('inexistente','feliz')` ainda retorna um `<svg` (fallback), não vazio/erro.
- [ ] **Step 2: Rodar e ver falhar** — FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** os SVGs flat dos 3 mascotes × 4 expressões (base no mockup aprovado: gato/shiba/sapo com hachimaki), com `aria-hidden="true"`. Fallback = o gato feliz.
- [ ] **Step 4: CSS** — `.feedback-mascote` (tamanho/posição na barra), `.fim-mascote` (maior, centralizado no fim); e **estilizar o texto revelado na barra**: fazer as regras `.rev-kana/.rev-romaji/.rev-pt/.rev-sep/.rev-resposta` valerem também dentro de `.feedback-corpo` (acrescentar o seletor). Respeitar `prefers-reduced-motion`.
- [ ] **Step 5: Rodar e ver passar** — `node --test test/` verde.
- [ ] **Step 6: Commit** — `git commit -m "feat(mascote): SVGs do elenco + CSS (e estilo do texto revelado)"`.

---

### Task 3: Mascote + frase na barra de feedback e no fim

**Files:**
- Modify: `app/src/modes/session.js` (`mostrarFeedback`, `fim()`)

**Interfaces:** consome `mascoteDaParada`, `fraseIncentivo` (Task 1) e `svgMascote` (Task 2). O mascote da sessão é escolhido uma vez por `mountSession` com `mascoteDaParada(stop.id)`.

- [ ] **Step 1: Barra** — em `mostrarFeedback(correct, d)`, incluir à esquerda `svgMascote(mascoteSessao, correct ? 'comemorando' : 'pensativo')` e, no título, uma `fraseIncentivo(correct ? 'acerto' : 'erro')`. Manter resposta/explicação e Continuar.
- [ ] **Step 2: Fim** — em `fim()`, mostrar `svgMascote(mascoteSessao, pct >= PASS_PCT ? 'comemorando' : 'pensativo')` e uma `fraseIncentivo(pct >= PASS_PCT ? 'fimBom' : 'fimFraco')`, sem substituir o % nem os botões.
- [ ] **Step 3: Verificar** — `node --test test/` verde. **Navegador:** responder certo/errado mostra o mascote com a expressão e a frase certas; a mesma lição usa sempre o mesmo mascote; o fim mostra o mascote; nada bloqueia o avanço; `aria-hidden` no SVG.
- [ ] **Step 4: Commit** — `git commit -m "feat(mascote): mascote e frase na barra de feedback e no fim da lição"`.

---

## Verificação visual (fim da parte)

No navegador (claro e escuro): mascote aparece na barra (feliz/comemorando no acerto, triste/pensativo no erro) com frase de incentivo; a mesma lição mantém o mesmo mascote e lições diferentes variam; o fim mostra o mascote comemorando/pensativo; texto revelado agora estilizado; tudo acessível (SVG decorativo + texto).

## Próximas partes

P4 remover escolha de personagem (samurai fixo) · P5 trilha vertical.
