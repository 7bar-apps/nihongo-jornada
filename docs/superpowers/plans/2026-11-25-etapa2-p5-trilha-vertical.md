# Etapa 2 · Parte 5 — Trilha vertical (sem cabeçalhos, sem laterais) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o mapa de campo 2D por uma **trilha vertical limpa** (coluna em zig-zag, estilo Duolingo, sem cabeçalhos e sem bolinhas laterais), incorporando a prática de escrita e palavras **dentro das lições**, preservando todo o desbloqueio de `journey.js` e o progresso.

**Architecture:** Primeiro o **motor**: `journey.js` deixa de gerar as paradas laterais (`escrita`/`palavras`); o construtor de sessão (`session-builder.js`) é **reforçado** para toda lição incluir escrita e exercícios de palavras; `session.js` perde os ramos mortos dessas laterais. Depois a **trilha**: um modelo puro `engine/trilha.js` transforma paradas + status num roteiro de linhas (offset do zig-zag, estado, nó de desafio); `map.js` é reescrito para renderizar essa coluna em HTML/CSS, reusando `stopPanelModel` e o painel/teclado, e abandona `map-layout.js`/`scenery.js`. O nome do nível/unidade/lição aparece só no painel ao tocar um nó.

**Tech Stack:** JavaScript puro (ES modules), CSS, `node:test` (sem DOM), PWA.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa2-design-system-design.md` (§6, §8c-1, §8d).

## Global Constraints

- Sem build; JS puro; mobile-first; offline; suíte verde (`node --test test/`, base 650).
- **Preservar o desbloqueio** (`stopStatus`, `requer`, Desafio conclui a unidade) e os **ids** das paradas de lição/desafio (progresso intacto).
- **Não** mudar conteúdo das lições (palavras/kanji/gramática) — só garantir que escrita e palavras já existentes entrem na sessão.
- `prefers-reduced-motion`: sem animações da trilha.

## Review Focus

- **Sem laterais:** nenhuma parada `-escrita`/`-palavras` é gerada; nada no app aponta para elas; progresso das lições/desafios intacto. → Task 1 (teste de `listStops`).
- **Escrita e palavras na lição:** toda lição (com dados de traço) inclui ao menos um exercício de escrita e exercícios de palavras. → Task 2 (teste do construtor).
- **Desbloqueio intacto:** `stopStatus` continua liberando lição→lição e Desafio→próxima unidade sem as laterais. → Task 1 (teste de status).
- **Trilha:** nós na ordem do currículo, estado certo (concluída/atual/bloqueada/desafio), tocar abre o painel com o nome e o "Começar". → Task 4 (modelo) + Task 5 (navegador).
- **Teclado:** ↑/↓ andam pela trilha, Enter entra na lição atual/abre o painel. → Task 5 (navegador).

---

### Task 1: journey.js sem paradas laterais (TDD)

**Files:**
- Modify: `app/src/engine/journey.js` (`listStops`; limpar o ramo `lateral` de `stopStatus`/`navegar` que fica morto)
- Test: `test/journey.test.mjs` (e qualquer teste que afirme laterais: `trilha-sessoes`, `nivel-sessao`, `escrita-palavras`, `map-layout`, `recompensa`, `cenarios`)

- [ ] **Step 1: Atualizar os testes** — em `test/journey.test.mjs`, `listStops` passa a produzir **apenas** lições (`tipo:'licao'`) e o Desafio por módulo; **nenhuma** parada `lateral`/`escrita`/`palavras`. Ajustar asserções correspondentes nos demais testes listados que esperavam laterais.
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/journey.test.mjs` → FAIL (ainda gera laterais).
- [ ] **Step 3: Implementar** — em `listStops`, remover os blocos que empurram `-escrita` e `-palavras`. Remover o ramo `stop.lateral` de `stopStatus` (sem laterais, é código morto) e simplificar `navegar`/`paradaSeguinte` onde tratavam `lateral`/`parent`.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/` → PASS (toda a suíte; corrigir os testes que ainda citam laterais).
- [ ] **Step 5: Commit** — `git commit -m "feat(trilha): journey sem paradas laterais (escrita/palavras saem da trilha)"`.

---

### Task 2: Reforçar escrita e palavras na lição (TDD)

**Files:**
- Modify: `app/src/engine/session-builder.js` (`buildStopSession`)
- Test: `test/session-builder.test.mjs`

**Interfaces:** `buildStopSession` continua recebendo `{ novos, revisao, frases, palavras }` + `opts` (com `strokes`). Reforço: quando há `strokes` para algum item, a sessão inclui **≥1** desafio de escrita (`escrever`/`escrever-palavra`); quando há `palavras` válidas, inclui **≥1** exercício de palavra (mcq `jp-pt`/`pt-jp` ou `pares`).

- [ ] **Step 1: Escrever os testes que falham** — em `test/session-builder.test.mjs`: dado itens com `strokes`, a sessão contém pelo menos um `kind` de escrita; dado `palavras`, contém pelo menos um desafio usando-as. (Usar `rng` fixo para determinismo.)
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/session-builder.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** — garantir no `buildStopSession` a inclusão de escrita (quando houver traços) e de palavras (quando houver), sem estourar o `length` (substituir, não só acrescentar). Reaproveitar `escreverChallenge`/`escreverPalavraChallenge`/`mcqChallenge`/`paresChallenge`.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/session-builder.test.mjs test/` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(licao): garantir escrita e palavras dentro de cada lição"`.

---

### Task 3: Limpar ramos mortos de escrita/palavras em session.js

**Files:**
- Modify: `app/src/modes/session.js` (`praticar`, rótulos, resumo)

- [ ] **Step 1: Remover** o tratamento de `stop.tipo === 'escrita'`/`'palavras'` (opções `soEscrever`, `opts.length = 6`, rótulos "Escrita"/"Palavras"), já que essas paradas não existem mais. Manter a lição normal passando `opts.strokes = content.strokes` para habilitar escrita.
- [ ] **Step 2: Verificar** — `node --test test/` verde. **Navegador:** uma lição comum traz exercícios de escrita e de palavras no meio da sessão.
- [ ] **Step 3: Commit** — `git commit -m "chore(licao): remove ramos mortos de escrita/palavras"`.

---

### Task 4: Modelo puro da trilha (TDD)

**Files:**
- Create: `app/src/engine/trilha.js`
- Test: `test/trilha.test.mjs`

**Interfaces:** `trilhaModel(stops, statusMap, atualId)` → `Array<{ stopId, estado, ehDesafio, offset }>`, na ordem de `stops` (só principais — não há mais laterais). `estado` ∈ `{'concluida','disponivel','em-andamento','bloqueada'}`; `offset` é o índice de zig-zag (ciclo de 4–5 posições) para o CSS; `ehDesafio` quando `tipo === 'desafio'`.

- [ ] **Step 1: Escrever os testes que falham** — `test/trilha.test.mjs`: a ordem bate com `stops`; o estado vem de `statusMap`; `ehDesafio` certo; o `offset` cicla; o `atualId` é marcado (campo `atual:true`).
- [ ] **Step 2: Rodar e ver falhar** — FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `trilhaModel`.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/trilha.test.mjs test/` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(trilha): modelo puro da trilha vertical"`.

---

### Task 5: Reescrever map.js como trilha vertical

**Files:**
- Modify: `app/src/ui/map.js` (reescrita)
- Test: ajustar/remover `test/map.test.mjs` e `test/map-layout.test.mjs` conforme o layout 2D sai; verificação no navegador

**Interfaces:** consome `trilhaModel` (Task 4), `stopStatus`/`nextStop`/`samuraiStop` (journey) e `stopPanelModel` (mantido). Abandona `map-layout.js`/`scenery.js` no `map.js`.

- [ ] **Step 1: Render** — `mountMap` monta a coluna: para cada linha de `trilhaModel`, um `<button class="no …" data-stop>` com o ícone por estado (✓/★/🔒/🏯) e o offset de zig-zag; o nó `atual` ganha o balão "Começar". Sem cabeçalhos.
- [ ] **Step 2: Painel + teclado** — tocar um nó abre o painel (reusar `abrirPainel`/`stopPanelModel`, com o botão `#/parada/:id`); ↑/↓ andam pela trilha (sequência de `stops`), Enter entra na lição atual (ou abre painel se bloqueada); rolar o nó atual para a vista ao abrir.
- [ ] **Step 3: Ajustar testes** — atualizar `test/map.test.mjs` para o novo modelo (ou mover a lógica testável para `trilha.js` e enxugar o teste de DOM); remover/!`test/map-layout.test.mjs` se `map-layout.js` sair de uso (manter o arquivo se algo ainda o usa).
- [ ] **Step 4: Verificar** — `node --test test/` verde. **Navegador:** trilha vertical em zig-zag; estados corretos; tocar abre o painel com o nome e "Começar"; concluir uma lição libera a próxima; teclado anda e entra.
- [ ] **Step 5: Commit** — `git commit -m "feat(trilha): mapa vira trilha vertical limpa"`.

---

### Task 6: CSS da trilha vertical

**Files:**
- Modify: `app/styles.css` (estilos da trilha; remover estilos órfãos do mapa 2D/cenário)

- [ ] **Step 1: Estilos** — `.trilha`, `.linha`, `.off-*` (zig-zag), `.no` (+ `.feita/.atual/.bloq/.desafio`, borda inferior que afunda), `.balao` "Começar", e o painel inferior. Respeitar `prefers-reduced-motion`.
- [ ] **Step 2: Limpeza** — remover regras agora órfãs do mapa SVG antigo (`.mapa`, `.no-*` do SVG, cenário/portais) confirmando com `grep` que nada mais as usa.
- [ ] **Step 3: Verificar** — `node --test test/` verde. **Navegador:** trilha bonita no claro e no escuro, mobile-first, sem regressão nas laterais do app (gavetas ☰/♡).
- [ ] **Step 4: Commit** — `git commit -m "feat(trilha): CSS da trilha vertical e limpeza do mapa antigo"`.

---

## Verificação visual (fim da parte)

No navegador (claro/escuro, largura de celular): trilha vertical em zig-zag sem cabeçalhos; nós com estado certo e o Desafio fechando cada unidade; tocar um nó abre o painel com nome + "Começar"; uma lição comum inclui escrita e palavras; concluir libera a próxima; teclado anda/entra; nada quebra nas gavetas/laterais.

## Encerramento da Etapa 2

Com a Parte 5, a Etapa 2 (novo design system) fica completa. Próximas etapas do projeto: Etapa 3 (novos exercícios: arrastar blocos, leitura), Etapa 4 (conteúdo N5→N1 + nivelamento), Etapa 5 (simulados N3–N1).
