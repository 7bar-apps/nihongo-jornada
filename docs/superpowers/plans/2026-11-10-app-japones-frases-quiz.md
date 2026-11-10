# App de Japonês — Plano 2: Frases e Perguntas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acrescentar dois tipos de exercício ao app já existente — "Completar a frase" (lacuna com opções) e "Perguntas" (múltipla escolha) — e uma tela de progresso geral, reusando a fundação do Plano 1.

**Architecture:** Mesma arquitetura do Plano 1: módulos de exercício isolados em `app/src/modes/`, com a lógica de avaliação e de montagem de rodada pura (testável no Node) e a UI separada. Os novos modos consomem `frases` (já no conteúdo) e geram perguntas a partir do vocabulário. Entram no roteador e no menu de aula já prontos.

**Tech Stack:** JavaScript ES modules nativos, IndexedDB, `node --test`. Sem novas dependências.

**Spec:** `docs/superpowers/specs/2026-11-10-app-estudo-japones-design.md`

## Global Constraints

- Idioma de toda a interface: **português**. Zero dependências de runtime e de teste (`node --test`).
- Lógica pura (avaliação e geração de rodada) **não toca no DOM**.
- Reusar o que o Plano 1 já entrega: `recordResult`/`save` (progresso + SRS), `ctx.content`, `ctx.progress.settings.romaji`, roteador, estilos.
- Cada modo registra resultado por item no progresso (igual aos modos existentes).
- Rodada padrão: 8 perguntas (adapta para baixo se houver menos itens elegíveis).
- Quiz: cada pergunta tem 1 correta + 3 distratores; nunca repete a correta entre as opções.

## Review Focus

- Frase sem `opcoes`/`resposta` chegando ao fill-blank → `buildFillRound` filtra frases inválidas; nunca mostra lacuna sem alternativa correta. (Task 1)
- Aula com menos frases/itens que o tamanho da rodada → rodada reduz ao disponível; nunca trava nem repete. (Task 1, Task 2)
- Quiz com menos de 4 itens para gerar distratores → completa com o que houver sem duplicar a correta; pergunta com <2 opções é descartada. (Task 2)
- Item sem tradução/leitura usável para gerar pergunta → é ignorado na geração, não gera opção vazia. (Task 2)
- Progresso vazio no painel → mostra zeros sem quebrar; divisões por zero tratadas. (Task 3)

---

### Task 1: Exercício "Completar a frase" (fill-blank)

**Files:**
- Create: `app/src/modes/fill-blank.js`
- Modify: `app/content/index.json` (adicionar `fill-blank` aos `tipos` das aulas 1–3)
- Modify: `app/service-worker.js` (cachear o novo módulo)
- Test: `test/fill-blank-mode.test.mjs`

**Interfaces:**
- Consumes: `frases` via `ctx.content.aula(id).frases`; `recordResult` (Plano 1).
- Produces: `buildFillRound(frases, { size, rng? }) -> { questions: Question[] }`, onde `Question = { id, template, furigana, resposta, opcoes, pt }` com `opcoes` embaralhadas. Filtra frases sem `resposta` ou sem `opcoes` com a resposta dentro.
- Produces: `evaluateFill(question, escolha) -> { correct: boolean }`.
- Produces: `renderPrompt(template, preenchido?) -> string` — troca `{0}` por `preenchido` ou por `____`.
- Produces: `mountFill(container, { aulaId }, deps)`.

- [ ] **Step 1: Write the failing test** em `test/fill-blank-mode.test.mjs`:

```js
test('buildFillRound filtra frase sem opcoes válidas', () => {
  const frases = [
    { id: 'a', template: 'X{0}', resposta: 'り', opcoes: ['り', 'る'] },
    { id: 'b', template: 'Y{0}', resposta: 'ず' }, // sem opcoes → fora
  ];
  assert.equal(buildFillRound(frases, { size: 8 }).questions.length, 1);
});
test('evaluateFill compara a escolha com a resposta', () => {
  const q = { resposta: '学生', opcoes: ['学生', '先生'] };
  assert.equal(evaluateFill(q, '学生').correct, true);
  assert.equal(evaluateFill(q, '先生').correct, false);
});
test('renderPrompt troca a lacuna', () => {
  assert.match(renderPrompt('私は{0}です'), /____/);
  assert.equal(renderPrompt('私は{0}です', '学生'), '私は学生です');
});
test('size reduz ao número de frases disponíveis', () => {
  const frases = [{ id: 'a', template: 'X{0}', resposta: 'り', opcoes: ['り', 'る'] }];
  assert.equal(buildFillRound(frases, { size: 8 }).questions.length, 1);
});
```

- [ ] **Step 2: Run test** → FAIL (módulo ausente).
- [ ] **Step 3: Implement** `fill-blank.js`: funções puras acima + `mountFill` (mostra `renderPrompt(template)` com furigana opcional e tradução; grade de opções; acerto→verde e avança, erro→vermelho e registra; `recordResult(id)`; tela de fim igual aos outros modos). Adicionar `fill-blank` aos tipos nas aulas 1–3 do `index.json` e ao `CORE` do service worker.
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — abrir `#/exercicio/aula-02/fill-blank`, responder uma frase certa (verde+avança) e uma errada (vermelho); progresso salvo.
- [ ] **Step 5: Commit** — `git commit -m "feat: exercício de completar frase"`

---

### Task 2: Exercício "Perguntas" (quiz)

**Files:**
- Create: `app/src/modes/quiz.js`
- Modify: `app/content/index.json` (adicionar `quiz` aos `tipos` das aulas 1–3)
- Modify: `app/service-worker.js`
- Test: `test/quiz-mode.test.mjs`

**Interfaces:**
- Consumes: vocabulário via `ctx.content.byAula(id)`; `recordResult`.
- Produces: `buildQuizQuestions(items, { size, rng? }) -> Question[]`, `Question = { id, enunciado, resposta, opcoes }`. Gera do vocabulário perguntas "Como se diz '[pt]' em japonês?" com a palavra (kanji||kana) correta + 3 distratores de outros itens; descarta item sem `pt` ou sem palavra; descarta pergunta com menos de 2 opções.
- Produces: `evaluateQuiz(question, escolha) -> { correct: boolean }`.
- Produces: `mountQuiz(container, { aulaId }, deps)`.

- [ ] **Step 1: Write the failing test** em `test/quiz-mode.test.mjs`:

```js
const items = [
  { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
  { id: 'b', kanji: '男', kana: 'おとこ', pt: 'homem' },
  { id: 'c', kanji: '女', kana: 'おんな', pt: 'mulher' },
  { id: 'd', kanji: '子供', kana: 'こども', pt: 'criança' },
];
test('gera pergunta com a resposta entre as opcoes', () => {
  const qs = buildQuizQuestions(items, { size: 8 });
  assert.ok(qs.length > 0);
  for (const q of qs) assert.ok(q.opcoes.includes(q.resposta));
});
test('opcoes não repetem a resposta', () => {
  for (const q of buildQuizQuestions(items, { size: 8 }))
    assert.equal(new Set(q.opcoes).size, q.opcoes.length);
});
test('item sem pt é ignorado', () => {
  const qs = buildQuizQuestions([{ id: 'x', kana: 'あ' }, ...items], { size: 8 });
  assert.ok(!qs.some((q) => q.id === 'x'));
});
test('evaluateQuiz compara escolha e resposta', () => {
  assert.equal(evaluateQuiz({ resposta: '人', opcoes: ['人', '男'] }, '人').correct, true);
});
```

- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `quiz.js` (puro: geração + avaliação; `mountQuiz` com enunciado + grade de opções, mesmo fluxo de feedback/registro/fim). Adicionar `quiz` aos tipos (aulas 1–3) e ao service worker.
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — `#/exercicio/aula-03/quiz`: responder certo e errado; progresso salvo.
- [ ] **Step 5: Commit** — `git commit -m "feat: exercício de perguntas (quiz)"`

---

### Task 3: Painel de progresso

**Files:**
- Create: `app/src/ui/stats.js`
- Modify: `app/src/main.js` (rota `/progresso`), `app/src/ui/home.js` (link para o painel), `app/service-worker.js`, `app/styles.css`
- Test: `test/stats.test.mjs`

**Interfaces:**
- Consumes: `ctx.content`, `ctx.progress`, `isMastered`/`aulaProgress` (Plano 1).
- Produces: `statsModel(content, state, index) -> { totalItens, dominados, pctGeral, porNivel: {N5,N4,N3,...}, porAula: [{id,titulo,pct}] }` (puro). Divisões por zero → 0.

- [ ] **Step 1: Write the failing test** em `test/stats.test.mjs`: `statsModel` conta dominados e calcula `pctGeral`; progresso vazio → zeros sem erro; agrega por nível.
- [ ] **Step 2: Run test** → FAIL.
- [ ] **Step 3: Implement** `statsModel` (puro) e `stats.js` (tela com total dominado, barra geral, quebra por nível e por aula); rota `/progresso` no `main.js`; link no topo da home; cachear no service worker; estilos.
- [ ] **Step 4a: Run test** → PASS.
- [ ] **Step 4b: Verificação manual** — estudar alguns itens, abrir `#/progresso`, ver os números baterem.
- [ ] **Step 5: Commit** — `git commit -m "feat: painel de progresso"`

---

## Encerramento do Plano 2

O app passa a ter 6 dos 8 tipos de exercício (os 4 do Plano 1 + completar frase + perguntas) e um painel de progresso. Restam os módulos de escrita (Plano 3) e o empacotamento em APK (Plano 4).
