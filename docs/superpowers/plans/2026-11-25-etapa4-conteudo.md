# Etapa 4 — Conteúdo (fundação + amostra) e nivelamento — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar a fundação para o conteúdo N3–N1 — pipeline de fonte compacta estendido (kanji on/kun, montar, leitura), validação reforçada, teste de nivelamento (Premium) e **uma unidade-modelo de N3** validada e jogável — sem mass-gerar o volume.

**Architecture:** O pipeline continua: fonte compacta `conteudo/trilha/<id>.txt` → `scripts/lib/fonte-modulo.mjs` (`montarModulo`) → `scripts/gerar-modulos.mjs` → `app/content/mod-<id>.json`, validado por `scripts/validate-content.mjs`. Estendemos o parser para kanji/montar/leitura, retroportamos a amostra da Etapa 3 e guardamos com snapshot. A validação ganha regras N3+. Duas primitivas puras de progresso (`marcarConcluidas`, `semearCards`) sustentam o teste de nivelamento, que usa um **amostrador leve** (não o motor de simulado) e é Premium. Por fim, uma unidade-modelo de N3.

**Tech Stack:** JavaScript puro (ES modules), `node:test`, PWA. Conteúdo gerado por fontes compactas.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa4-conteudo-design.md` (§6, §7, §10b).

## Global Constraints

- Sem build; JS puro; offline; **suíte verde** (`node --test test/`, base 476) e **validador verde** (`node scripts/validate-content.mjs app/content`); catálogo de moedas regenerado se o conteúdo mudar.
- **Qualidade do japonês é o risco central:** toda frase/texto novo passa pela validação automática + revisão por amostragem; nada entra sem validar.
- Preservar progresso, ids e desbloqueio; **nivelamento é Premium** (reusa `ehPremium`).
- **Lazy loading fica fora desta etapa** (§10b-6): mantém o carregamento atual.
- Fonte compacta é a fonte da verdade; regenerar é autoritativo (sem merge).

## Review Focus

- **Regenerar não perde a amostra:** rodar `gerar-modulos` reproduz `mod-n5-01-saudacoes.json` (montar/leitura inclusos). → T1 (teste de snapshot).
- **Nivelamento desbloqueia de verdade:** marca todas as lições + `-desafio` até o ponto, e `stopStatus` libera o próximo nível. → T3 (marcarConcluidas) + T4.
- **Semear SRS não inunda a revisão:** cards em caixa alta, `dueAt` futuro; cobre vocab+kanji pulados. → T3 (semearCards).
- **Nivelamento é Premium:** sem assinatura, redireciona a `#/premium`. → T4.
- **Validador pega conteúdo malformado:** montar com blocos vazios / leitura com resposta fora das opções / kanji usado antes de ensinado → recusado. → T2.
- **Unidade N3 jogável:** vocabulário/kanji N3, gramática, montar e leitura, no fluxo normal. → T5 (navegador).

---

### Task 1: Pipeline — kanji/montar/leitura na fonte compacta + retroporte (TDD)

**Files:**
- Modify: `scripts/lib/fonte-modulo.mjs` (`montarModulo`)
- Modify: `conteudo/trilha/n5-01-saudacoes.txt` (retroporta a amostra da Etapa 3)
- Test: `test/fonte-modulo.test.mjs`; `test/gerar-snapshot.test.mjs` (novo)

**Interfaces:** a fonte compacta ganha, por lição: linhas de **kanji** (`k: 漢字|on|kun|significado`), bloco **montar** (`montar: <jp-pt|pt-jp> | prompt | bloco bloco … | extra extra`) e bloco **leitura** (`leitura: <texto>` + linhas `q: pergunta | resposta | opção; opção`). `montarModulo` emite `licao.montar`/`licao.leitura` e os kanji como vocab com `onyomi`/`kunyomi`/significado, com **ids determinísticos** (ex.: `<prefixo>-m-<licao>-<n>`, `<prefixo>-l-<licao>-<n>`).

- [ ] **Step 1: Escrever os testes que falham** — `test/fonte-modulo.test.mjs`: uma fonte com kanji/montar/leitura produz `licao.montar`/`licao.leitura` e kanji no vocab com leitura/significado, ids determinísticos. `test/gerar-snapshot.test.mjs`: `montarModulo(fonte n5-01)` iguala o `mod-n5-01-saudacoes.json` committado (montar/leitura inclusos).
- [ ] **Step 2: Rodar e ver falhar** — FAIL (parser não emite; snapshot difere).
- [ ] **Step 3: Implementar** o parser dos três blocos em `montarModulo`; **retroportar** a amostra da Etapa 3 para `n5-01-saudacoes.txt` com a nova sintaxe, de modo que o JSON gerado reproduza o atual (ids inclusive — ajustar o esquema de id ou o JSON committado para casar).
- [ ] **Step 4: Rodar e ver passar** — `node --test test/` + `node scripts/validate-content.mjs app/content` verdes; `node scripts/gerar-modulos.mjs` não altera `mod-n5-01-saudacoes.json`.
- [ ] **Step 5: Commit** — `git commit -m "feat(pipeline): fonte compacta gera kanji, montar e leitura; amostra retroportada"`.

---

### Task 2: Validação reforçada para N3+ (TDD)

**Files:**
- Modify: `scripts/validate-content.mjs`
- Modify/Create: `conteudo/kanji-alvo.json` (entrada mínima de N3 p/ a amostra)
- Test: `test/validate-content.test.mjs`

- [ ] **Step 1: Escrever os testes que falham** — recusa: `montar` com `blocos` vazio; `leitura` com `resposta` fora de `opcoes`; kanji usado numa palavra antes de ensinado no nível; aceita: link de gramática não-Tofugu num módulo N3; trava de kanji por progressão no N3.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar** as regras: validar estrutura de `montar`/`leitura`; generalizar o link de gramática (qualquer URL válida para N3+; Tofugu segue p/ N5/N4); trava de kanji por progressão no N3 + lista `kanji-alvo` N3 mínima; leitura isenta da trava.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/` + validador verdes.
- [ ] **Step 5: Commit** — `git commit -m "feat(validador): regras de montar/leitura e de kanji/gramática para N3+"`.

---

### Task 3: Primitivas de progresso — marcarConcluidas e semearCards (puro, TDD)

**Files:**
- Modify: `app/src/progress.js`
- Test: `test/progress.test.mjs`

**Interfaces:**
- `marcarConcluidas(state, stopIds)` → novo estado com `paradas[id].concluida = true` (e `melhorPct` ≥ 100, `vezes ≥ 1`) para cada id, **sem** a trava `pct>=80`.
- `semearCards(state, itemIds, box = 2, now = Date.now())` → novo estado com um card por item **que ainda não tem card**, na `box` dada e `dueAt` no futuro (via `intervalForBox`), sem sobrescrever cards existentes.

- [ ] **Step 1: Escrever os testes que falham** — `marcarConcluidas` conclui as paradas dadas e `stopStatus` passa a liberar a seguinte; `semearCards` cria cards na box 2 com `dueAt > now`, não mexe em cards já existentes, e `isMastered`/estatísticas enxergam os semeados.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar** as duas funções puras (imutáveis), reusando `nextBox`/`intervalForBox`.
- [ ] **Step 4: Rodar e ver passar** — PASS + suíte verde.
- [ ] **Step 5: Commit** — `git commit -m "feat(progresso): marcarConcluidas e semearCards (base do nivelamento)"`.

---

### Task 4: Teste de nivelamento (Premium) com amostrador leve

**Files:**
- Create: `app/src/engine/nivelamento.js` (amostrador + estimativa, puro)
- Create: `app/src/modes/nivelamento.js` (tela, Premium)
- Modify: `app/src/main.js` (rota `/nivelamento`), `app/src/ui/laterais.js` (link, Premium)
- Modify: `app/styles.css`
- Test: `test/nivelamento.test.mjs`

**Interfaces:**
- `montarNivelamento(content, nivel, rng)` → `{ questoes: [...] }` amostrando itens do nível (reusa `content.stopItems`/builders), **sem** `FORMATO`.
- `estimarPosicao(acertos, total, stops, nivel)` → `{ stopIdsConcluir, itemIdsSemear }` — até onde marcar concluído e o que semear, pela pontuação.

- [ ] **Step 1: Escrever os testes que falham** — `montarNivelamento` gera questões válidas (opções com a resposta); `estimarPosicao` com nota alta devolve mais unidades a concluir que com nota baixa; o conjunto a concluir inclui os `-desafio`.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar** o amostrador/estimativa puros; a tela `/nivelamento` (gate `ehPremium`, como simulado): roda o questionário (reusa a UI de escolha), ao fim aplica `marcarConcluidas` + `semearCards` e salva; link na lateral só p/ Premium.
- [ ] **Step 4: Verificar** — `node --test test/` verde. **Navegador:** sem Premium, `#/nivelamento` → `#/premium`; (com Premium simulado) o fluxo marca unidades e libera o avanço.
- [ ] **Step 5: Commit** — `git commit -m "feat(nivelamento): teste de nivelamento Premium com amostrador leve"`.

---

### Task 5: Unidade-modelo de N3 (curada → gerada → validada → jogável)

**Files:**
- Create: `conteudo/trilha/n3-01-<tema>.txt` + entrada em `_ordem.txt`
- Gerado: `app/content/mod-n3-01-<tema>.json` + `curriculo.json` atualizado
- Possível: `conteudo/kanji-alvo.json` (kanji N3 da unidade)

- [ ] **Step 1: Curar** uma unidade de N3 (a partir de listas JLPT N3 conhecidas): ~4–5 lições com vocabulário/kanji N3, um ponto de gramática (link genérico), frases, um `montar` e um `leitura` (texto natural com furigana + perguntas). Escrever como fonte compacta.
- [ ] **Step 2: Gerar + validar** — `node scripts/gerar-modulos.mjs`; `node scripts/validate-content.mjs app/content` verde; `node --test test/` verde; regenerar o catálogo de moedas se preciso.
- [ ] **Step 3: Verificar** — **navegador:** a unidade N3 aparece na trilha depois do N4 e é jogável de ponta a ponta (vocab, kanji, gramática, montar, leitura), com a trava de kanji e o furigana corretos.
- [ ] **Step 4: Commit** — `git commit -m "content(N3): unidade-modelo de N3 (amostra validada)"`.

---

## Verificação visual (fim da etapa)

Regenerar não altera a amostra; o validador recusa conteúdo malformado; a unidade N3 é jogável na trilha com os novos exercícios; o nivelamento (Premium) marca unidades e semeia SRS sem inundar a revisão.

## O que fica para depois (incremental)

Volume de N3–N1 (rascunhos gerados e revisados por amostragem); carregamento lazy por nível quando o volume crescer; Etapa 5 (simulados N3–N1, que então define `FORMATO` N3–N1).
