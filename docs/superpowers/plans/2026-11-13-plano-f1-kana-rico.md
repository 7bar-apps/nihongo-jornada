# F1 — Kana rico: escrita + palavras graduais — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Desde as primeiras lições de kana, o aluno **desenha** os caracteres e **lê palavras** formadas só pelas sílabas já aprendidas. As lições de hiragana e katakana passam a ser **menores** (≈uma linha por lição), com escrita e palavras logo após cada uma.

**Architecture:** As lições de kana (hoje 3 blocos) viram ~10 lições menores, por linha, usando os `grupo` já existentes em `kana.json`. A escrita reusa `write-canvas`/`stroke.js`; `fetch-strokes` passa a baixar os traços dos **kana**. O desafio `escrever` passa a valer para caracteres de kana. Cada lição ganha uma lista de **palavras** (vocabulário só em kana) que respeita a progressão do silabário.

**Tech Stack:** JS ES modules, `node --test`. Sem dependências novas.

**Spec:** `docs/superpowers/specs/2026-11-13-kana-rico-leitura-e-explicacoes-design.md` (Frente 1).

## Global Constraints
- Sem dependências; `node --test test/` passa; `node scripts/validate-content.mjs app/content` sai 0.
- Offline mantido (strokes.json versionado e cacheado).
- **Progressão do kana:** uma palavra de lição de kana só usa kana ensinados **até aquela lição** (inclusive). O validador garante.
- Ids de kana preservados (`hira-*`, `kata-*`); palavras recebem ids novos (`w-*`); progresso de paradas que deixarem de existir é ignorado (comportamento atual).

## Review Focus
1. **Palavra usando kana ainda não ensinado** na lição: o validador recusa. *Teste:* Task 4.
2. **Escrever um caractere de kana** (não só kanji): o motor e a sessão geram o desafio. *Teste:* Task 2.
3. **Lição de kana sem traços para um caractere:** cai no reconhecimento; validador avisa. *Teste:* Task 1/2.
4. **Desbloqueio com mais paradas de kana:** `journey` libera lição a lição. *Teste:* Task 6 (reusa journey.test com currículo real).
5. **Palavra com dakuten/combinação** (ex.: がっこう só após a lição G): progressão correta. *Teste:* Task 4.

---

## Task 1: Traços dos kana em `strokes.json`

**Files:** Modify `scripts/fetch-strokes.mjs`, `app/content/strokes.json`, `scripts/validate-content.mjs`; Test `test/validate-content.test.mjs`.
**Interfaces:** `fetch-strokes` passa a incluir os caracteres de `kana.json` (campo `char`). `strokes.json` ganha entrada para cada kana. O validador avisa se uma lição de kana citar escrita de um caractere sem traços (regra branda: só avisa).

- [ ] **Step 1:** Em `fetch-strokes.mjs`, além dos kanji de `kanji-n5`, ler os `char` de `kana.json` e baixar/gerar os traços de cada um.
- [ ] **Step 2:** Rodar `node scripts/fetch-strokes.mjs`; conferir que `strokes.json` passa a ter os ~100+ kana (hira+kata) com `tracos.length >= 1`.
- [ ] **Step 3 (TDD):** teste no validador: um caractere de kana sem traços não quebra (a escrita apenas não é oferecida); kanji-n5 segue exigindo. (Regra de kana é branda.)
- [ ] **Step 4:** `node scripts/validate-content.mjs app/content` → `OK`; suíte verde.
- [ ] **Step 5:** Commit — `git commit -m "feat(kana): traços dos kana em strokes.json"`.

## Task 2: Desafio `escrever` para caracteres de kana

**Files:** Modify `app/src/engine/session-builder.js`; Test `test/session-builder.test.mjs`.
**Interfaces:** `tiposPara`/`escreverChallenge` passam a aceitar item de kana (`char`): o caractere a escrever é `item.char` (kana) ou `item.kanji` (vocab); `strokes[caractere]`.

- [ ] **Step 1 (TDD):** teste — um item de kana com entrada em `strokes` pode gerar desafio `escrever` (com `tracos`); sem entrada, não gera. (Análogo ao teste de kanji.)
- [ ] **Step 2:** Rodar e ver falhar.
- [ ] **Step 3:** Generalizar: `const glifo = ehKana(item) ? item.char : item.kanji;` e usar `strokes[glifo]`; `escreverChallenge` devolve `{ kind:'escrever', itemId, kanji: glifo, vb, tracos, modo }` (campo `kanji` = caractere exibido; write-canvas não muda).
- [ ] **Step 4:** Rodar e ver passar; suíte verde.
- [ ] **Step 5:** Commit — `git commit -m "feat(kana): escrever caracteres de kana"`.

## Task 3: Lições de kana carregam palavras

**Files:** Modify `app/src/content.js`; Test `test/content.test.mjs`.
**Interfaces:** O módulo de kana ganha, por lição, `palavras: [ids]`, e um array `vocab` (palavras só em kana). `stopItems` de uma lição de kana passa a devolver, em `novos`, os caracteres da(s) linha(s) **mais** as palavras da lição; `revisao` acumula caracteres e palavras das lições anteriores.

- [ ] **Step 1 (TDD):** teste em `content.test.mjs`: uma lição de kana com `grupos` e `palavras` devolve em `novos` os kana do grupo + as palavras; `revisao` traz os das lições anteriores.
- [ ] **Step 2:** Rodar e ver falhar.
- [ ] **Step 3:** Em `content.js`, `itensDaLicao` para `fonte:'kana'` passa a concatenar os kana filtrados por grupo com `(licao.palavras||[]).map(porId)`. `porId` já indexa o `vocab` do módulo.
- [ ] **Step 4:** Rodar e ver passar; suíte verde.
- [ ] **Step 5:** Commit — `git commit -m "feat(kana): palavras nas lições de kana"`.

## Task 4: Validação da progressão das palavras de kana

**Files:** Modify `scripts/validate-content.mjs`; Test `test/validate-content.test.mjs`.
**Interfaces:** Para um módulo `fonte:'kana'`, cada palavra de uma lição só pode conter kana cujos grupos já apareceram em lições até aquela (inclusive).

- [ ] **Step 1 (TDD):** teste — palavra com um kana de grupo ainda não ensinado → erro; com todos ensinados → ok.
- [ ] **Step 2:** Rodar e ver falhar.
- [ ] **Step 3:** Implementar: montar o conjunto de kana liberados até cada lição (dos grupos acumulados) e checar cada caractere das palavras da lição.
- [ ] **Step 4:** Rodar e ver passar; `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 5:** Commit — `git commit -m "feat(kana): validação da progressão das palavras"`.

## Task 5: Reestruturar o hiragana (lições menores + palavras)

**Files:** Modify `app/content/mod-hiragana.json`.
**Interfaces:** Consome Tasks 1–4. ~9–10 lições por linha, cada uma com `grupos` (uma linha) e `palavras` (vocabulário kana só com sílabas acumuladas).

- [ ] **Step 1:** Redefinir as lições: Vogais; K; S; T; N; H; M+Y; R+W+ん; Dakuten (G,Z,D,B,P); Combinações. Cada uma com `grupos` e ~3–6 `palavras` cumulativas (ex.: Vogais → あお, いえ; K → かお, きく, あき; S → すし, あさ; …). Adicionar o `vocab` (palavras) ao módulo.
- [ ] **Step 2:** `node scripts/validate-content.mjs app/content` → `OK` (progressão e kana válidos); suíte verde.
- [ ] **Step 3:** Commit — `git commit -m "feat(kana): hiragana em lições menores com palavras"`.

## Task 6: Reestruturar o katakana (lições menores + palavras)

**Files:** Modify `app/content/mod-katakana.json`; Modify `test/journey.test.mjs` (se o número de paradas for verificado).
**Interfaces:** Igual à Task 5, com palavras estrangeiras simples em katakana conforme as sílabas acumulam (ア行→アイス quando possível; カ行→カメラ quando メ liberar; etc.).

- [ ] **Step 1:** Redefinir as lições e palavras do katakana no mesmo padrão.
- [ ] **Step 2:** Ajustar `journey.test.mjs` se ele contar paradas fixas (hoje usa o currículo real dinamicamente — provável que só precise confirmar que o fluxo segue).
- [ ] **Step 3:** `validate` → `OK`; suíte verde.
- [ ] **Step 4:** Commit — `git commit -m "feat(kana): katakana em lições menores com palavras"`.

## Task 7: Verificação de fluxo e offline

**Files:** —
**Interfaces:** —

- [ ] **Step 1:** `node --test test/` → `fail 0`; `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 2: Verificação no navegador** (Eduardo, no terminal dele): após a 1ª lição de hiragana, já há desafios de **escrever** os kana daquela linha e **palavras** com elas; o mesmo após a 2ª, etc.; a escrita aceita o traço e não rola a página.
- [ ] **Step 3:** Confirmar que `strokes.json` (agora com kana) está no cache do service worker (já incluído; só validar o tamanho/listagem).

---

## Decisão do implementador (a confirmar com Eduardo)
A **escrita e as palavras entram na própria parada** de cada lição de kana (prática mista), em vez de uma parada separada "de escrita" ao lado. Mais simples e já coloca a escrita logo após aprender a linha. Se preferir uma parada/ramo dedicado só à escrita por lição, é um ajuste posterior.

## Self-review (feito)
- **Cobertura (F1):** traços de kana (T1) → escrever kana (T2) → palavras nas lições (T3) → validação da progressão (T4) → hiragana (T5) e katakana (T6) reestruturados → verificação (T7).
- **Granularidade:** lógica pura (T2, T3, T4) com TDD; conteúdo (T5, T6) validado pelo validador; fluxo/visual (T7) por Eduardo.
- **Consistência:** `glifo` (T2) e `palavras`/`vocab` do módulo (T3) alinhados com `content.js` e `session-builder`; strokes keyed pelo caractere em T1/T2.
- **Proporção:** fixa formato de dados, regras e testes; deixa a curadoria das palavras ao implementador, com revisão sua por lição.
