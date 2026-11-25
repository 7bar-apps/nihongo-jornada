# Etapa 2 · Parte 2 — Componentes da lição e fluxo "escolher → Verificar" — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar à lição o fluxo estilo Duolingo — tocar numa opção **seleciona** (sem corrigir), o botão **Verificar** (fixo no rodapé) confere, e uma **barra de feedback** desliza de baixo (verde/vermelha) com a resposta e explicação e um **Continuar** — além dos cartões de opção que **afundam** ao toque.

**Architecture:** Reaproveita o motor (`session-builder`, SRS, `recordResult`) e o conteúdo. A mudança é na camada de interação de `modes/session.js`: `telaEscolha` (mcq/fill) passa a selecionar antes de conferir; `telaPares`, `telaEscrever*` trocam o autoavanço por timeout pela **mesma barra de feedback + Continuar**. O texto revelado (leitura/tradução) vira uma função pura em `engine/feedback.js`, testável, reutilizada pela barra. CSS novo para cartão pressionável, Verificar fixo e a barra deslizante. `main.js` ajusta o teclado para o novo fluxo. Mascotes e sons entram em partes seguintes.

**Tech Stack:** JavaScript puro (ES modules), CSS, `node:test` (sem DOM), PWA.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa2-design-system-design.md` (§2, §5, §7.2, §8c-2).

## Global Constraints

- Sem build; JS puro; mobile-first; offline; suíte verde (`node --test test/`, base 639).
- **Não** mudar conteúdo, SRS, recompensa nem o resultado da parada (só a interação).
- **Um `registrar()` por questão** (grava SRS uma vez), no Verificar — não ao selecionar.
- `prefers-reduced-motion`: a barra aparece sem animação.
- Preservar o comportamento de conclusão/`fim()`.

## Review Focus

- **Selecionar não corrige:** tocar numa opção só marca; nada vai pro SRS até o Verificar. → Task 3 (teste do estado de seleção na função pura + navegador).
- **Verificar desabilitado sem seleção** e habilita ao escolher. → Task 3 (navegador).
- **Barra mostra resposta+explicação no acerto E no erro**, e Continuar avança. → Task 1 (conteúdo puro) + Task 3/4 (navegador).
- **Erro grava no SRS como erro** uma vez (não duas, não zero). → Task 3 (navegador: `recordResult` chamado uma vez).
- **pares/escrever não autoavançam mais**; mostram Continuar. → Task 4 (navegador).
- **Teclado:** Enter seleciona → Verifica → Continua, sem corrigir duas vezes; setas movem foco. → Task 5 (navegador).

---

### Task 1: Conteúdo do feedback (puro, TDD)

**Files:**
- Create: `app/src/engine/feedback.js`
- Modify: `app/src/modes/session.js` (`reveladoHtml` passa a delegar)
- Test: `test/feedback.test.mjs`

**Interfaces:**
- Produces: `textoRevelado(item, { lado, nivel })` → HTML string com a leitura (kana), romaji (quando `nivel < 3`) e tradução, nas mesmas regras do `reveladoHtml` atual (kana puro: só revela o caractere em `romaji-kana`). Não depende de DOM.

- [ ] **Step 1: Escrever os testes que falham** em `test/feedback.test.mjs` cobrindo: vocabulário mostra kana · romaji · pt; `nivel >= 3` omite romaji; item kana em `romaji-kana` revela o caractere; item kana em `kana-romaji` não revela nada. (Valores exatos a partir de itens de exemplo no teste.)
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/feedback.test.mjs` → FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `textoRevelado` em `engine/feedback.js` movendo a lógica de `reveladoHtml`; `session.js` `reveladoHtml(d)` passa a chamar `textoRevelado(byId(d.itemId), { lado: d.lado, nivel: nivelSessao })`.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/feedback.test.mjs test/` → PASS (sem regressão).
- [ ] **Step 5: Commit** — `git commit -m "refactor(licao): texto revelado puro em engine/feedback.js"`.

---

### Task 2: Componentes visuais (cartão pressionável, Verificar, barra de feedback)

**Files:**
- Modify: `app/styles.css`

**Interfaces:** classes que a Task 3/4 usam: `.opcao.sel` (selecionada), `.rodape-fixo .btn-verificar` (habilitado/`disabled`), `.feedback-bar` + `.feedback-bar.ok|.erro`, `.feedback-bar .btn-continuar`.

- [ ] **Step 1: Cartão pressionável** — `.opcao` ganha `border-bottom-width: 5px` e, no `:active`/`.sel`, `transform: translateY(3px); border-bottom-width: 2px` (efeito de afundar). `.opcao.sel` com borda `--azul` e fundo suave.
- [ ] **Step 2: Verificar** — `.btn-verificar` (verde, `--brand`/`--brand-dark` com borda inferior grossa), ocupando a largura do `.rodape-fixo`; estado `:disabled` esmaecido.
- [ ] **Step 3: Barra de feedback** — `.feedback-bar` fixa no rodapé, desliza de baixo (`transform: translateY(100%)→0`, `@media (prefers-reduced-motion) { transition: none }`); variantes `.ok` (fundo verde claro) e `.erro` (vermelho claro); contém o texto e o `.btn-continuar`.
- [ ] **Step 4: Verificar** — `node --test test/` verde. **Navegador:** inspecionar as classes num estado simulado (ou aguardar Task 3 para o fluxo real).
- [ ] **Step 5: Commit** — `git commit -m "feat(licao): cartões pressionáveis, Verificar fixo e barra de feedback (CSS)"`.

---

### Task 3: Fluxo escolher → Verificar → feedback (mcq/fill)

**Files:**
- Modify: `app/src/modes/session.js` (`telaEscolha`; novo helper `mostrarFeedback`)
- Test: verificação no navegador (fluxo DOM) + Task 1 cobre o conteúdo

**Interfaces:**
- Novo helper `mostrarFeedback(correct, d)` em `session.js`: injeta a `.feedback-bar` (ok/erro) com `textoRevelado(...)` e um `.btn-continuar` que chama `proximo()`. Usado também pela Task 4.

- [ ] **Step 1: Implementar seleção** — em `telaEscolha`, clicar numa opção apenas marca (`.sel`, uma por vez) e habilita o `#verificar`; **não** chama `registrar`. Para `fill`, a seleção também preenche a lacuna na pré-visualização.
- [ ] **Step 2: Implementar Verificar** — botão no `.rodape-fixo`; ao clicar: lê a opção `.sel`, `registrar(d.itemId, op === d.resposta)` **uma vez**, pinta `ok`/`erro` nas opções, e chama `mostrarFeedback(correct, d)`.
- [ ] **Step 3: Continuar** — `mostrarFeedback` mostra a barra; `.btn-continuar` → `proximo()`. Remove o `setTimeout(proximo, …)` do mcq/fill.
- [ ] **Step 4: Verificar** — `node --test test/` verde. **Navegador:** selecionar não corrige; Verificar só habilita com seleção; acerto e erro mostram a barra com resposta/explicação; Continuar avança; `recordResult` chamado uma vez (checar o estado/contadores).
- [ ] **Step 5: Commit** — `git commit -m "feat(licao): fluxo escolher→Verificar→feedback em mcq e fill"`.

---

### Task 4: pares e escrita pela barra de feedback

**Files:**
- Modify: `app/src/modes/session.js` (`telaPares`, `telaEscrever`, `telaEscreverPalavra`)

**Interfaces:** consome `mostrarFeedback` (Task 3).

- [ ] **Step 1: pares** — ao ligar todos os pares, em vez de `setTimeout(proximo, 700)`, chamar `mostrarFeedback(total === 0, …)` (a barra resume o resultado) com Continuar.
- [ ] **Step 2: escrita** — `telaEscrever`/`telaEscreverPalavra`: ao concluir o traçado, trocar `setTimeout(proximo, …)` por `mostrarFeedback(true, …)` + Continuar. (`flash` mantém seus botões "Lembrei/Não lembrei", que já avançam manualmente.)
- [ ] **Step 3: Verificar** — `node --test test/` verde. **Navegador:** pares e escrita não autoavançam; mostram Continuar; o resultado continua indo pro SRS como antes.
- [ ] **Step 4: Commit** — `git commit -m "feat(licao): pares e escrita usam a barra de feedback + Continuar"`.

---

### Task 5: Teclado no novo fluxo

**Files:**
- Modify: `app/src/main.js` (bloco `keydown`)

- [ ] **Step 1: Ajustar** — setas movem o foco entre opções (como hoje). Enter: se nada selecionado, seleciona a opção focada; se há seleção e ainda não verificou, aciona `#verificar`; se a barra de feedback está aberta, aciona `.btn-continuar`. Nunca corrige duas vezes.
- [ ] **Step 2: Verificar** — `node --test test/` verde. **Navegador:** navegar e responder só pelo teclado numa questão mcq e numa fill; conferir que Enter não pula etapas nem corrige duas vezes.
- [ ] **Step 3: Commit** — `git commit -m "feat(licao): teclado no fluxo escolher→Verificar→continuar"`.

---

## Verificação visual (fim da parte)

No navegador (dev-server), claro e escuro: cartões afundam ao toque; selecionar não corrige; Verificar confere; barra verde/vermelha desliza com resposta e explicação; Continuar avança; pares/escrita mostram Continuar; tudo navegável por teclado.

## Próximas partes

P3 mascotes + frases (entram na barra de feedback e no fim) · P4 remover escolha de personagem · P5 trilha vertical.
