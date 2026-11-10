# App de Japonês — Plano 1: Fundação + Memorização Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar um PWA offline, em português, onde o usuário escolhe uma aula e estuda vocabulário/kana/kanji por três exercícios de parear e por flashcards com repetição espaçada, com o progresso salvo no aparelho.

**Architecture:** Arquivos estáticos (HTML + CSS + JS ES modules), sem framework nem dependências de runtime. A lógica pura (SRS, progresso, montagem de rodadas) fica isolada do DOM e é testada no Node; a UI consome essa lógica. Persistência local em IndexedDB atrás de um adaptador fino. Conteúdo em JSON validado por script.

**Tech Stack:** JavaScript ES modules nativos, Web Components opcionais (ou funções que criam DOM), IndexedDB, Service Worker, `node --test` para testes. Node 26 só em desenvolvimento.

**Spec:** `docs/superpowers/specs/2026-11-10-app-estudo-japones-design.md`

## Global Constraints

- Idioma de toda a interface: **português**.
- **Zero dependências de runtime**: apenas APIs do navegador. Nenhuma chamada de rede em runtime.
- **Zero dependências de teste**: runner é `node --test` (nativo). Sem npm install.
- Lógica pura (`src/engine/*`, `src/srs.js`, `src/progress.js`) **não toca no DOM** e não importa nada do navegador.
- **Offline-first**: o app abre e funciona sem internet após a primeira carga (service worker).
- Persistência **somente local** (IndexedDB). Nada sai do aparelho.
- Alvo primário **celular**; layout responsivo. Visual limpo estilo Duolingo.
- **Romaji** com interruptor liga/desliga global (padrão: ligado).
- Datas/intervalos de SRS em dias: caixas `[0, 1, 3, 7, 16]`.
- Tamanho padrão de rodada de parear: 6 pares (adapta para baixo se houver menos itens).
- Máximo de itens **novos** por sessão de flashcards: 10.

## Review Focus

- Item sem kanji entrando em exercício de kanji → `exercise-factory` filtra itens sem `kanji`; nunca gera par vazio. (Task 4)
- Rodada pedida maior que o nº de itens disponíveis (aula pequena) → tamanho da rodada reduz ao disponível; nunca repete par nem trava. (Task 4)
- Primeiro uso sem progresso / IndexedDB indisponível (aba privada) → app abre com estado zerado e segue funcionando; erro de storage é engolido. (Task 6)
- Primeiro dia de SRS com todos os itens "novos" vencidos → fila limita itens novos a 10 por sessão; resto fica para a próxima. (Task 2)
- Conteúdo inválido (kana fora do silabário, `resposta` fora de `opcoes`, referência de frase inexistente) → validador falha no build com mensagem clara; runtime nunca vê dado quebrado. (Task 1)

---

### Task 1: Esquema de conteúdo + validador + dados iniciais

**Files:**
- Create: `app/content/index.json`, `app/content/aula-01.json`, `app/content/aula-02.json`, `app/content/aula-03.json`, `app/content/kana.json`, `app/content/numeros.json`
- Create: `scripts/validate-content.mjs`
- Test: `test/validate-content.test.mjs`

**Interfaces:**
- Produces: `validateContent(bundle) -> { ok: boolean, errors: string[] }` em `scripts/validate-content.mjs` (export nomeado). `bundle` é `{ index, aulas: {id: aulaJson}, kana, numeros }`.
- Produces: formato dos JSON conforme §5 da spec (vocab, frase, kana, número) e `index.json` listando aulas `{ id, titulo, itens, tipos }`.

- [ ] **Step 1: Write the failing test** em `test/validate-content.test.mjs`:

```js
// vocab válido passa; kana inválido falha; resposta fora de opcoes falha; furigana com {0} sem resposta falha
test('aceita bundle válido', () => { assert.equal(validateContent(validBundle()).ok, true) })
test('rejeita kana fora do silabário', () => { assert.match(validateContent(bundleKanaRuim()).errors[0], /kana/) })
test('rejeita resposta fora de opcoes', () => { assert.equal(validateContent(bundleRespostaRuim()).ok, false) })
test('rejeita frase que referencia id inexistente', () => { assert.equal(validateContent(bundleRefQuebrada()).ok, false) })
```

- [ ] **Step 2: Run test to verify it fails** — `node --test test/validate-content.test.mjs` → FAIL (`validateContent` não definido).

- [ ] **Step 3: Implement `validateContent`** em `scripts/validate-content.mjs`. Regras: todo vocab tem `id`, `kana`, `pt`, `aula`; `kana` só contém caracteres hiragana/katakana (checar por faixa Unicode); toda frase com `opcoes` tem `resposta ∈ opcoes`; toda referência em `exemplos`/`template` existe no bundle; `id` únicos. Mensagens de erro nomeiam o `id` infrator.

- [ ] **Step 4: Run test to verify it passes** — `node --test test/validate-content.test.mjs` → PASS.

- [ ] **Step 5: Popular os JSON de conteúdo** a partir dos PDFs. Incluir, no mínimo:
  - `aula-01.json`: apresentação (は, joshi básicos), hobbies (たべもの, アニメ, おんがく, ゲーム…), profissões (せんせい, いしゃ, かんごし, べんごし…), nacionalidade/moradia.
  - `aula-02.json`: pessoas (人, 男, 女, 子供, 友達, 大人, 名前…), pronomes (私, あなた, 彼, 彼女, 僕, 俺, 君…), saudações, frases com です (pág. 8 do PDF).
  - `aula-03.json`: família humilde x respeitosa (父/お父さん…), vocab N5/N4/N3 (pág. 6–8), frases dos textos.
  - `kana.json`: hiragana e katakana completos (gojūon + dakuten/handakuten + yōon).
  - `numeros.json`: 0–90.000 conforme pág. 139.
  - `index.json`: uma entrada por aula + "kana" + "numeros", com `tipos` suportados.

- [ ] **Step 6: Rodar o validador contra os dados reais** — `node scripts/validate-content.mjs app/content` → "OK" sem erros. Corrigir dados até passar.

- [ ] **Step 7: Commit** — `git add app/content scripts/validate-content.mjs test/validate-content.test.mjs && git commit -m "feat: esquema, validador e conteúdo inicial"`

---

### Task 2: Lógica de repetição espaçada (SRS)

**Files:**
- Create: `app/src/srs.js`
- Test: `test/srs.test.mjs`

**Interfaces:**
- Produces: `intervalForBox(box: number) -> number` (dias; caixas 0..4 → `[0,1,3,7,16]`).
- Produces: `nextBox(box: number, correct: boolean) -> number` (acerto sobe até 4; erro volta a 0, piso 0).
- Produces: `isDue(card: {box, dueAt}, now: number) -> boolean`.
- Produces: `dueQueue(cards: Card[], now: number, maxNew: number) -> Card[]` (ordena vencidos; limita cards com `box===0`/novos a `maxNew`).

- [ ] **Step 1: Write the failing test** em `test/srs.test.mjs`:

```js
test('acerto sobe de caixa, erro zera', () => {
  assert.equal(nextBox(2, true), 3); assert.equal(nextBox(4, true), 4); assert.equal(nextBox(3, false), 0)
})
test('isDue compara dueAt com now', () => { assert.equal(isDue({box:1,dueAt:10}, 20), true); assert.equal(isDue({box:1,dueAt:30},20), false) })
test('dueQueue limita itens novos a maxNew', () => {
  const novos = Array.from({length:30}, (_,i)=>({id:i, box:0, dueAt:0}))
  assert.equal(dueQueue(novos, 100, 10).length, 10)
})
```

- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `srs.js` com as quatro funções puras.
- [ ] **Step 4: Run test** → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: lógica de SRS (Leitner)"`

---

### Task 3: Estado de progresso (puro)

**Files:**
- Create: `app/src/progress.js`
- Test: `test/progress.test.mjs`

**Interfaces:**
- Produces: `emptyProgress() -> ProgressState` (`{ cards: {}, settings: {romaji:true} }`).
- Produces: `recordResult(state, itemId, correct, now) -> ProgressState` (imutável; atualiza `box`, `dueAt`, contadores). Usa `nextBox`/`intervalForBox` de `srs.js`.
- Produces: `isMastered(state, itemId) -> boolean` (box ≥ 4).
- Produces: `aulaProgress(state, itemIds: string[]) -> number` (0..1 = fração dominada).

- [ ] **Step 1: Write the failing test** em `test/progress.test.mjs`:

```js
test('recordResult cria card e agenda dueAt', () => {
  const s = recordResult(emptyProgress(), 'a2-hito', true, 0)
  assert.equal(s.cards['a2-hito'].box, 1)
})
test('aulaProgress é fração dominada', () => {
  let s = emptyProgress(); for (let i=0;i<5;i++) s = recordResult(s,'x',true, i*100000000)
  assert.ok(aulaProgress(s, ['x','y']) === 0.5)
})
test('recordResult não muta o estado anterior', () => {
  const s0 = emptyProgress(); recordResult(s0,'x',true,0); assert.deepEqual(s0.cards, {})
})
```

- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `progress.js` (imutável; `now` em ms; `dueAt = now + intervalForBox(box)*86400000`).
- [ ] **Step 4: Run test** → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: estado de progresso puro"`

---

### Task 4: Fábrica de rodadas (parear + fila de flashcards)

**Files:**
- Create: `app/src/engine/exercise-factory.js`
- Test: `test/exercise-factory.test.mjs`

**Interfaces:**
- Consumes: `dueQueue` de `srs.js`; itens de vocabulário (Task 1).
- Produces: `buildMatchRound(items, { side, size }) -> { pairs: {left,right,id}[] }` onde `side` ∈ `'word-pt'|'kanji-pt'|'kanji-kana'`. Filtra itens sem `kanji` quando `side` exige kanji; `pairs.length = min(size, elegíveis)`; sem duplicatas.
- Produces: `buildFlashcardQueue(items, state, now, maxNew) -> Card[]` (mapeia itens para cards de progresso e aplica `dueQueue`).

- [ ] **Step 1: Write the failing test** em `test/exercise-factory.test.mjs`:

```js
test('kanji-pt ignora itens sem kanji', () => {
  const items=[{id:'a',kanji:'人',pt:'pessoa'},{id:'b',pt:'anime',kana:'アニメ'}]
  const r = buildMatchRound(items, {side:'kanji-pt', size:6}); assert.equal(r.pairs.length, 1)
})
test('size reduz ao nº de itens disponíveis', () => {
  const items=[{id:'a',kanji:'人',pt:'p'},{id:'b',kanji:'男',pt:'h'}]
  assert.equal(buildMatchRound(items,{side:'kanji-pt',size:6}).pairs.length, 2)
})
test('kanji-kana usa kana como par', () => {
  const r=buildMatchRound([{id:'a',kanji:'人',kana:'ひと',pt:'p'}],{side:'kanji-kana',size:6})
  assert.equal(r.pairs[0].right, 'ひと')
})
```

- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `exercise-factory.js` (puro; embaralhar com função determinística testável ou `Math.random` isolado numa dependência injetável `rng`).
- [ ] **Step 4: Run test** → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: fábrica de rodadas de exercício"`

---

### Task 5: Casca PWA + roteador + carregador de conteúdo (offline)

**Files:**
- Create: `app/index.html`, `app/manifest.webmanifest`, `app/service-worker.js`, `app/src/main.js`, `app/src/router.js`, `app/src/content.js`, `app/styles.css`
- Create: `app/assets/icons/` (ícones 192/512), `scripts/dev-server.mjs` (servidor estático simples)
- Test: `test/content.test.mjs`

**Interfaces:**
- Consumes: JSON de `app/content/` (Task 1).
- Produces: `indexContent(bundle) -> { byAula(id), byId(id), all() }` em `content.js` (puro; recebe bundle já carregado).
- Produces: `router` com rotas por hash: `#/`, `#/aula/:id`, `#/exercicio/:aula/:tipo`.

- [ ] **Step 1: Write the failing test** em `test/content.test.mjs`: `indexContent` indexa por aula e por id; `byId` desconhecido retorna `undefined`.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement `indexContent`** (puro) e depois a casca: `main.js` carrega os JSON via `fetch`, valida em dev, monta `router`; `service-worker.js` faz cache de app shell + conteúdo (cache-first); `manifest.webmanifest` com nome "Nihongo", cores do tema, ícones.
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — `node scripts/dev-server.mjs` e abrir no navegador; app carrega a tela inicial; recarregar offline (DevTools → Offline) ainda abre.
- [ ] **Step 5: Commit** — `git commit -m "feat: casca PWA offline + roteador + conteúdo"`

---

### Task 6: Adaptador de armazenamento (IndexedDB)

**Files:**
- Create: `app/src/storage.js`
- Test: `test/storage.test.mjs`

**Interfaces:**
- Consumes: `ProgressState` (Task 3).
- Produces: `saveProgress(state) -> Promise<void>`, `loadProgress() -> Promise<ProgressState>` (retorna `emptyProgress()` se vazio ou se IndexedDB lançar — ex.: aba privada). Serializa o estado como um único registro JSON.
- Produces: `makeStore(backend)` para injetar um backend em memória nos testes (o adaptador IndexedDB é um `backend`).

- [ ] **Step 1: Write the failing test** em `test/storage.test.mjs` usando backend em memória: `save` depois `load` devolve o mesmo estado; `load` em backend que lança devolve `emptyProgress()`.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `storage.js` com `makeStore(backend)` puro-ish e um `idbBackend` fino (só load/save de um blob JSON na store `progress`). O try/catch que engole o erro de IndexedDB vive aqui.
- [ ] **Step 4: Run test** → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: armazenamento de progresso (IndexedDB)"`

---

### Task 7: UI dos exercícios de parear (3 modos)

**Files:**
- Create: `app/src/ui/choice-grid.js`, `app/src/modes/match.js`, `app/src/ui/toast.js`
- Modify: `app/src/router.js` (rota de exercício chama o modo)
- Test: `test/match-mode.test.mjs`

**Interfaces:**
- Consumes: `buildMatchRound` (Task 4), `recordResult` (Task 3), `saveProgress` (Task 6).
- Produces: `evaluatePick(round, leftId, rightId) -> { correct: boolean, remaining: number }` (lógica pura do pareamento, testável).
- Produces: `mountMatch(container, { items, side }, deps)` monta a tela.

- [ ] **Step 1: Write the failing test** em `test/match-mode.test.mjs`: `evaluatePick` acerta par correto, rejeita errado, decrementa `remaining`.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `evaluatePick` (puro) e `mountMatch` (DOM: grade de dois lados, toque-toque, verde/vermelho, grava resultado de cada par, tela de conclusão). Os três modos (`word-pt`, `kanji-pt`, `kanji-kana`) reaproveitam `mountMatch` variando `side`.
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — jogar uma rodada de cada modo no navegador; pares certos ficam verdes; progresso persiste após recarregar.
- [ ] **Step 5: Commit** — `git commit -m "feat: exercícios de parear (palavra/kanji/kana)"`

---

### Task 8: UI dos flashcards com SRS

**Files:**
- Create: `app/src/ui/card.js`, `app/src/modes/flashcards.js`
- Modify: `app/src/router.js`
- Test: `test/flashcards-mode.test.mjs`

**Interfaces:**
- Consumes: `buildFlashcardQueue` (Task 4), `recordResult` (Task 3), `saveProgress`/`loadProgress` (Task 6).
- Produces: `advance(queue, index, correct) -> { nextIndex, done }` (puro) para o fluxo da sessão.
- Produces: `mountFlashcards(container, { items }, deps)`.

- [ ] **Step 1: Write the failing test** em `test/flashcards-mode.test.mjs`: `advance` avança índice; marca `done` ao fim; item errado reentra na fila da sessão.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `advance` (puro) e `mountFlashcards` (frente = caractere; toque vira o verso = leitura + significado; botões "errei"/"acertei"; filtros por aula/nível/tipo; respeita `maxNew=10`).
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — sessão de kana e de kanji; errar um faz voltar antes; progresso salvo.
- [ ] **Step 5: Commit** — `git commit -m "feat: flashcards com repetição espaçada"`

---

### Task 9: Tela inicial, barras de progresso e ajustes

**Files:**
- Create: `app/src/ui/home.js`, `app/src/ui/progress-bar.js`, `app/src/ui/settings.js`
- Modify: `app/src/main.js`, `app/styles.css`
- Test: `test/home.test.mjs`

**Interfaces:**
- Consumes: `aulaProgress` (Task 3), `indexContent` (Task 5), estado carregado (Task 6).
- Produces: `homeModel(index, state) -> { aulas: {id,titulo,pct,tipos}[] }` (puro) para montar a tela inicial.

- [ ] **Step 1: Write the failing test** em `test/home.test.mjs`: `homeModel` calcula `pct` por aula a partir do progresso; aula sem itens dá `pct=0`.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `homeModel` (puro) e a UI: tela inicial lista aulas + kana + números com barra de progresso; cada uma abre o menu de tipos de exercício; tela de ajustes com o interruptor de romaji (persistido em `settings`); tema claro/escuro via `prefers-color-scheme`.
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — navegar início → aula → tipo → jogar → voltar; barras refletem o progresso; romaji liga/desliga.
- [ ] **Step 5: Commit** — `git commit -m "feat: tela inicial, progresso e ajustes"`

---

## Encerramento do Plano 1

Ao fim, o app já é usável: instala no celular, funciona offline, e o usuário estuda Aulas 1–3, kana e números por 3 exercícios de parear + flashcards com SRS, com progresso salvo. Os Planos 2 (frases/quiz), 3 (escrita) e 4 (empacotar APK) seguem depois, reusando esta fundação.
