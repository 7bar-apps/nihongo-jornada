# Jornada do Samurai — Plano A: Motor e Mapa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a lista de aulas por um mapa de jornada com samurai, paradas e desbloqueio, e reorganizar o conteúdo existente nos módulos 1–5 e no ramo Profissões.

**Architecture:** Mesma separação do app atual: lógica pura em `app/src/engine/` e `app/src/progress.js`, testada com `node --test`; UI em `app/src/ui/` e `app/src/modes/`. O currículo vira dados (`curriculo.json` + um arquivo por módulo); `journey.js` deriva paradas e estados; `map-layout.js` deriva coordenadas; o mapa em SVG só desenha o que essas funções devolvem.

**Tech Stack:** JavaScript ES modules, SVG, IndexedDB, Service Worker, `node --test`. Sem dependências.

**Spec:** `docs/superpowers/specs/2026-11-12-jornada-samurai-design.md`

## Global Constraints

- Interface em português; zero dependências de runtime e de teste.
- Lógica pura não toca no DOM.
- Parada concluída com **≥ 80%** de acerto na prática; respostas do ensino não contam.
- Cada módulo: 3 lições + 1 Desafio derivado, id `<modulo>-desafio`; ids de lição `<modulo>-1..3`.
- Estados de parada: `bloqueada`, `disponivel`, `em-andamento`, `concluida`.
- Itens que continuam existindo mantêm o `id` atual (`a1-…`, `a2-…`, `a3-…`, `hira-…`, `kata-…`).
- Rotas: `#/` (mapa), `#/parada/:id`, `#/progresso`, `#/ajustes`.
- O mapa começa embaixo e sobe; respeita claro/escuro e `prefers-reduced-motion`.
- Commits terminam com `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

- Progresso salvo antes desta mudança (sem `paradas`, com ids de aulas) → o app abre no início do mapa sem erro e o SRS dos itens é preservado. (Task 2)
- Ramo concluído enquanto o tronco está parado, e tronco avançando sem o ramo → nenhum dos dois bloqueia o outro. (Task 3)
- Parada concluída refeita com nota abaixo de 80% → continua concluída e `melhorPct` não diminui. (Task 2)
- Lição de kana (itens sem `pt` nem `kanji`) → a sessão monta desafios válidos, sem opção vazia. (Task 6)
- `requer` inexistente, ciclo, ou lição citando id fora do módulo → o validador falha com mensagem que nomeia o id. (Task 1)

---

### Task 1: Modelo de conteúdo do currículo, validador e migração dos módulos 1–5 + Profissões

**Files:**
- Create: `app/content/curriculo.json`, `app/content/mod-hiragana.json`, `mod-katakana.json`, `mod-apresentacoes.json`, `mod-pessoas.json`, `mod-familia.json`, `mod-profissoes.json`
- Create: `scripts/migrate-to-modules.mjs` (gera os `mod-*.json` a partir dos `aula-0X.json`)
- Modify: `scripts/validate-content.mjs`, `test/validate-content.test.mjs`
- Delete: `app/content/aula-01.json`, `aula-02.json`, `aula-03.json`, `index.json`, `numeros.json`, `scripts/add-emoji.mjs`

**Interfaces:**
- Produces: `validateContent(bundle) -> { ok, errors }` com `bundle = { curriculo, modulos: { [id]: modulo }, kana }`.
- Produces: formato de `curriculo.json` e `mod-<id>.json` da spec §4. Módulos de kana: `{ id, fonte: "kana", tipoKana: "hiragana"|"katakana", licoes: [{ id, titulo, grupos: string[] }] }`.

- [ ] **Step 1: Reescrever os testes do validador** para o novo bundle, com estes casos: aceita bundle válido; rejeita `requer` inexistente (mensagem contém o id); rejeita ciclo em `requer`; rejeita lição que cita vocab fora do módulo; rejeita módulo sem exatamente 3 lições; rejeita `resposta` fora de `opcoes`; rejeita kana fora do silabário; rejeita id duplicado entre módulos; rejeita lição de kana com `grupo` que não existe em `kana`.
- [ ] **Step 2: Run** `node --test test/validate-content.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** as regras em `validateContent` e adaptar o CLI para ler `curriculo.json` + `mod-*.json` + `kana.json`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Escrever `migrate-to-modules.mjs` e gerar os módulos.** Distribuição:
  - `hiragana` / `katakana`: L1 grupos `vogais,k,s,t`; L2 `n,h,m,y,r,w,n-final`; L3 `g,z,d,b,p` + todas as combinações (`ky`…`py`).
  - `apresentacoes` (gramática は/です, de `a1-wa`): hobbies de `a1-*` em 3 lições de ~8; frases `a1-frase-*`.
  - `profissoes` (ramo, `requer: apresentacoes`, gramática "Perguntas com ですか e じゃない"): as 18 profissões de `a1-*` em 3 lições de 6; frases novas de profissão com ですか.
  - `pessoas` (gramática de `a2-desu` + `a2-ka`): L1 pessoas, L2 pronomes, L3 restante de `a2-*`; frases `a2-frase-*`.
  - `familia` (gramática de `a3-to`, `a3-mo`, `a3-o`): L1 família humilde, L2 família respeitosa + cotidiano N5, L3 N4/N3; frases `a3-frase-*`.
  - `curriculo.json` com os 6 módulos, `requer` e `cenario` (`vila` para 1–3 e profissões, `arrozal` para 4–5).
- [ ] **Step 6: Run** `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 7: Commit** — `feat: currículo em módulos e validador`

---

### Task 2: Progresso das paradas

**Files:** Modify `app/src/progress.js`, `test/progress.test.mjs`

**Interfaces:**
- Produces: `recordStop(state, stopId, pct) -> state` (imutável; `concluida = anterior.concluida || pct >= 80`; `melhorPct = max`).
- Produces: `stopInfo(state, stopId) -> { concluida: boolean, melhorPct: number, tentada: boolean }` (estado sem `paradas` → tudo falso/0).
- Produces: `emptyProgress()` passa a incluir `paradas: {}`.

- [ ] **Step 1: Testes:** `recordStop` com 85 conclui; com 60 não conclui mas marca `tentada`; refazer concluída com 40 mantém `concluida` e `melhorPct`; `stopInfo` em estado antigo `{ cards, settings }` não lança; `recordStop` não muta o estado anterior.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementar.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: progresso por parada`

---

### Task 3: Motor da jornada

**Files:** Create `app/src/engine/journey.js`, `test/journey.test.mjs`

**Interfaces:**
- Consumes: `stopInfo` (Task 2); `curriculo.modulos` e os módulos (Task 1).
- Produces: `listStops(curriculo, modulos) -> Stop[]`, `Stop = { id, moduloId, tipo: 'licao'|'desafio', indice: 0..3, titulo }`, na ordem do currículo.
- Produces: `isModuleDone(moduloId, state) -> boolean` (o Desafio está concluído).
- Produces: `stopStatus(curriculo, stops, state) -> { [stopId]: 'bloqueada'|'disponivel'|'em-andamento'|'concluida' }`. Regra: a primeira parada de um módulo fica disponível se o módulo não tem `requer` ou se `requer` está concluído; cada parada seguinte exige a anterior concluída; `em-andamento` = disponível e já tentada.
- Produces: `nextStop(curriculo, stops, statusMap) -> stopId | null` (primeira não concluída do tronco; se o tronco acabou, a primeira não concluída de um ramo).
- Produces: `samuraiStop(curriculo, stops, statusMap) -> stopId` (a última concluída do tronco, ou a primeira parada se nenhuma).

- [ ] **Step 1: Testes:** currículo novo → só a 1ª parada do 1º módulo disponível; concluir a lição 1 libera a 2; concluir o Desafio libera o próximo módulo do tronco e o ramo que o requer; ramo concluído não altera o tronco; tronco avança com ramo intocado; `em-andamento` após tentativa abaixo de 80%; `nextStop` e `samuraiStop` nos casos início, meio e tudo concluído.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementar.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: motor da jornada (paradas e desbloqueio)`

---

### Task 4: Layout do mapa

**Files:** Create `app/src/engine/map-layout.js`, `test/map-layout.test.mjs`

**Interfaces:**
- Consumes: `curriculo`, `Stop[]` (Task 3).
- Produces: `layoutMap(curriculo, stops, { width = 360, stepY = 96, margin = 80 } = {}) -> { width, height, nodes: [{ stopId, moduloId, x, y, tipo }], trilhas: [{ de: stopId, para: stopId, tipo: 'tronco'|'ramo' }], faixas: [{ cenario, y0, y1 }], rotulos: [{ moduloId, x, y, lado }] }`.
- Regras: o tronco sobe (a primeira parada tem o maior `y`), em zigue-zague entre 35% e 65% da largura; cada ramo sai da parada de Desafio do módulo `requer` para o `lado` declarado e sobe por 4 paradas junto à borda (15% ou 85%); `faixas` agrupam módulos consecutivos do tronco com o mesmo `cenario`.

- [ ] **Step 1: Testes:** `y` estritamente decrescente ao longo do tronco; nenhum par de nós a menos de 56px de distância; todo nó dentro de `[0,width]×[0,height]`; ramo `direita` com `x` maior que qualquer nó do tronco e `esquerda` menor; existe trilha `ramo` ligando o Desafio do módulo requerido à 1ª parada do ramo; faixas cobrem `[0,height]` sem buracos.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementar.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: layout do mapa da jornada`

---

### Task 5: Carregamento e índice do currículo

**Files:** Modify `app/src/content.js`, `test/content.test.mjs`

**Interfaces:**
- Produces: `loadBundle(base) -> { curriculo, modulos, kana }` (fetch).
- Produces: `indexContent(bundle) -> { curriculo, modulos, modulo(id), stopItems(stop) -> { novos: Item[], revisao: Item[], frases: Frase[] }, moduleItems(moduloId) -> Item[], byId(id), gramatica(moduloId) }`.
- `stopItems`: lição → `novos` = itens da lição, `revisao` = itens das lições anteriores do módulo, `frases` = as da lição; Desafio → `novos` = `[]`, `revisao` = todos os itens do módulo, `frases` = todas. Em módulo de kana os itens vêm de `kana` filtrados por `tipoKana` e `grupos`, e `frases` = `[]`.

- [ ] **Step 1: Reescrever os testes** cobrindo os quatro casos de `stopItems` (lição 1, lição 3, Desafio, lição de kana), `byId` para vocab/frase/kana, `gramatica`, e id desconhecido → `undefined`/listas vazias.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementar.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: índice de conteúdo por módulo e parada`

---

### Task 6: Sessão por parada (motor)

**Files:** Modify `app/src/engine/session-builder.js`, `test/session-builder.test.mjs`, `test/teach-select.test.mjs`, `test/teach-options.test.mjs`

**Interfaces:**
- Consumes: `{ novos, revisao, frases }` (Task 5).
- Produces: `buildStopSession({ novos, revisao, frases }, state, now, { length = 12, rng } = {}) -> Challenge[]`: prioriza `novos`, completa com `revisao` por SRS, intercala frases (até 1/4).
- Produces: desafios de kana: `{ kind: 'mcq', lado: 'kana-romaji' | 'romaji-kana', itemId, enunciado, prompt, resposta, opcoes }` para itens com `char`.
- Produces: `teachOptions(item, pool, rng)` passa a devolver romaji para item de kana.
- Produces: `sessionPct(acertos, total) -> number` (inteiro 0–100; `total = 0` → 0).
- Mantém: `selectNewItems(items, state, cap)` (aceita item de kana, sem exigir `pt`).

- [ ] **Step 1: Testes:** sessão de lição contém todos os `novos` quando cabem em `length`; Desafio (sem `novos`) usa `revisao`; itens de kana geram só `kana-romaji`/`romaji-kana`, com resposta nas opções e sem valores vazios; `teachOptions` de kana devolve romaji; `sessionPct(9,12) === 75`, `sessionPct(0,0) === 0`; `selectNewItems` inclui kana não estudado.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementar** (remover `buildSession` antigo e ajustar os testes que o usavam). **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: sessão montada por parada, com kana`

---

### Task 7: Tela da sessão por parada e card de gramática

**Files:**
- Create: `app/src/ui/grammar-card.js`
- Modify: `app/src/modes/session.js`, `app/src/modes/fill-blank.js` (fica só `renderPrompt`), `test/fill-blank-mode.test.mjs` (fica só o teste de `renderPrompt`), `app/styles.css`

**Interfaces:**
- Consumes: `indexContent().stopItems`/`gramatica` (Task 5), `buildStopSession`/`sessionPct`/`selectNewItems`/`teachOptions` (Task 6), `recordStop` (Task 2).
- Produces: `mountSession(container, { stopId }, deps)`; ao terminar grava `recordStop(state, stopId, pct)` e mostra o resultado com "Voltar ao mapa" e, abaixo de 80%, "Tentar de novo".
- Produces: `grammarCardHtml(gramatica, byId) -> string` (título, explicação e exemplos com a lacuna preenchida e furigana).

- [ ] **Step 1: Teste** de `grammarCardHtml` em `test/grammar-card.test.mjs`: contém o título e a explicação escapados; cada exemplo aparece com a resposta no lugar de `{0}`; gramática ausente → string vazia.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implementar** o card e adaptar `session.js`: gramática antes do ensino quando `stop.indice === 0` e o módulo tem gramática; ensino de kana mostra o caractere grande sem emoji; fim de sessão calcula `pct` só com a prática. **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `feat: sessão por parada com card de gramática`

---

### Task 8: Mapa, samurai e nova navegação

**Files:**
- Create: `app/src/ui/map.js`, `app/src/ui/samurai.js` (SVG do personagem), `app/src/ui/scenery.js` (decoração por cenário)
- Modify: `app/src/main.js`, `app/src/ui/stats.js`, `test/stats.test.mjs`, `app/service-worker.js` (lista nova e `CACHE = 'nihongo-v6'`), `app/styles.css`
- Delete: `app/src/ui/home.js`, `aula-menu.js`, `labels.js`, `app/src/modes/match.js`, `quiz.js`, `flashcards.js`, `app/src/engine/exercise-factory.js` e os testes `home`, `match-mode`, `quiz-mode`, `flashcards-mode`, `exercise-factory`

**Interfaces:**
- Consumes: `listStops`, `stopStatus`, `nextStop`, `samuraiStop` (Task 3), `layoutMap` (Task 4), `stopInfo` (Task 2).
- Produces: `mountMap(container, params, deps)`; `stopPanelModel(stop, modulo, status, info, requerTitulo) -> { titulo, descricao, botao: 'Começar'|'Continuar'|'Refazer'|null, aviso }` (puro, em `map.js`).
- Produces: `statsModel(content, state)` por módulo: `{ totalItens, dominados, pctGeral, porModulo: [{ id, titulo, paradasConcluidas, pct }] }`.

- [ ] **Step 1: Testes:** `stopPanelModel` para os quatro estados (bloqueada → `botao: null` e `aviso` citando o módulo requerido); `statsModel` novo com progresso vazio e com paradas concluídas.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implementar** o mapa: SVG com `faixas` + decoração, trilhas (tronco contínuo, ramo tracejado), nós por estado, rótulo do módulo, samurai em `samuraiStop`; tocar um nó move o samurai (transição CSS de 400ms, desligada em `prefers-reduced-motion`) e abre o painel inferior; ao montar, rola até o samurai. Trocar as rotas em `main.js` e remover os arquivos listados.
- [ ] **Step 4a: Run** `node --test` → PASS, e `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 4b: Verificação no navegador:** mapa abre no início com o samurai; concluir a lição 1 de Hiragana libera a 2; concluir o Desafio de Apresentações libera Pessoas e o ramo Profissões; parada bloqueada explica o que falta; tema escuro legível; progresso e ajustes abrem.
- [ ] **Step 5: Commit** — `feat: mapa da jornada com samurai`

---

## Encerramento do Plano A

O app passa a abrir no mapa, com seis módulos jogáveis (Hiragana, Katakana, Apresentações, Pessoas, Família e o ramo Profissões). O Plano B acrescenta os módulos 6–10 e os outros cinco ramos apenas com conteúdo e cenários, sem mudar o motor.
