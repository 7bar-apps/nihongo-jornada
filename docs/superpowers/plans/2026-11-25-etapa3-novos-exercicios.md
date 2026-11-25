# Etapa 3 — Montar a frase + Leitura — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dois novos tipos de exercício — **montar a frase** (tocar para montar, jp→pt e pt→jp) e **leitura** (texto + perguntas) — no fluxo escolher→Verificar→barra de feedback da Etapa 2, com conteúdo de amostra demonstrável; o conteúdo real fica para a Etapa 4.

**Architecture:** Builders puros (`montarChallenge`, `leituraChallenge`) em `engine/session-builder.js`, testáveis. `content.js` passa a expor `montar`/`leitura` de uma parada (`stopItems`), e `buildStopSession` mistura 1–2 deles na lição quando existem. Duas telas novas em `modes/session.js` (`telaMontar`, `telaLeitura`) reusam `mostrarFeedback`/`registrar` e, na leitura, a lógica de opções da `telaEscolha`. CSS para chips/linha de resposta e para o texto da leitura. Amostra num módulo inicial.

**Tech Stack:** JavaScript puro (ES modules), CSS, `node:test` (sem DOM), PWA.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa3-novos-exercicios-design.md`.

## Global Constraints

- Sem build; JS puro; mobile-first; offline; suíte verde (`node --test test/`, base 470).
- Reusar o fluxo e a barra de feedback da Etapa 2; **não regredir** os exercícios atuais.
- **`montar`/`leitura` NÃO gravam SRS** (sem `recordResult`): contam só na nota da
  sessão (acertos/total) e nas estatísticas por tipo. Um caminho de registro leve
  (`registrarSessaoItem` ou similar) faz `marcar(correct)` + `acertos` sem card.
- **Feedback com revelação própria:** `mostrarFeedback` ganha um parâmetro opcional
  de revelação (frase correta no `montar`; opção certa na `leitura`), em vez de
  `textoRevelado(byId)`.
- **Kanji-gate:** blocos do `montar` passam pela trava (frases curtas); **textos de
  `leitura` são isentos** (renderizados como autorados, com furigana) — `content.js`
  NÃO passa os textos por `aplicarEscrita`.
- **Leitura contígua:** as perguntas de um mesmo texto ficam juntas e em ordem (não
  entram no `shuffle` geral) — inseridas como bloco após o embaralhamento.
- `tipoExercicio` (estatisticas.js) ganha `montar` e `leitura`.
- Furigana/`ruby` como nos demais; `prefers-reduced-motion` desliga animações.

## Review Focus

- **Montar:** tocar no banco move o bloco para a resposta; tocar na resposta devolve; Verificar só com ≥1 bloco; comparação respeita a **ordem**; erro mostra a frase correta. → Task 1 (builder) + Task 3 (navegador).
- **Leitura:** o texto aparece com furigana (e desliga); a pergunta é MCQ no fluxo seleção→Verificar; várias perguntas do mesmo texto vêm em sequência. → Task 1/4.
- **Um SRS por desafio** em montar e leitura. → Task 3/4 (navegador).
- **Mistura:** montar/leitura entram na lição só quando o módulo os declara; sem eles, a lição é como antes. → Task 2 (builder) + navegador.
- **Amostra reachable** sem poluir o currículo. → Task 5.

---

### Task 1: Builders puros de montar e leitura (TDD)

**Files:**
- Modify: `app/src/engine/session-builder.js`
- Test: `test/montar-leitura.test.mjs`

**Interfaces:**
- `montarChallenge(item, rng)` → `{ kind:'montar', itemId, direcao, prompt, blocos:[...], banco:[...] }`. `item = { id, direcao:'jp-pt'|'pt-jp', prompt, blocos:[...], extras:[...] }`; `banco` = `shuffle([...blocos, ...extras])`; devolve `null` se `blocos` vazio.
- `leituraChallenge(item)` → `Array<{ kind:'leitura', itemId, texto, furigana, pergunta, resposta, opcoes }>`, uma por pergunta de `item.perguntas` (opções embaralhadas; descarta pergunta sem a resposta nas opções).

- [ ] **Step 1: Escrever os testes que falham** em `test/montar-leitura.test.mjs`: `montarChallenge` devolve `banco` com todos os blocos+extras e `blocos` na ordem; `null` sem blocos. `leituraChallenge` devolve uma entrada por pergunta, com `texto`/`furigana` e `opcoes` contendo `resposta`.
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/montar-leitura.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** `montarChallenge`/`leituraChallenge` (reusar `shuffle`).
- [ ] **Step 4: Rodar e ver passar** — PASS + suíte verde.
- [ ] **Step 5: Commit** — `git commit -m "feat(exercicios): builders puros de montar e leitura"`.

---

### Task 2: Conteúdo e integração na sessão (TDD)

**Files:**
- Modify: `app/src/content.js` (`stopItems` expõe `montar`/`leitura` da parada)
- Modify: `app/src/engine/session-builder.js` (`buildStopSession` mistura 1–2)
- Test: `test/session-builder.test.mjs` (ou o de montar-leitura)

**Interfaces:** `stopItems(stop)` passa a devolver também `{ montar:[...], leitura:[...] }` (vindos do módulo/lição). `buildStopSession({ ..., montar, leitura }, ...)` inclui, quando houver e o nível permitir, até 1 desafio `montar` e as perguntas de 1 `leitura`, respeitando `length` (substitui, não só acrescenta).

- [ ] **Step 1: Escrever os testes que falham** — dado `montar`/`leitura` na entrada, a sessão contém um desafio `montar` e desafios `leitura`; sem eles, a sessão é como hoje.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar** a exposição em `content.js` e a mistura em `buildStopSession`.
- [ ] **Step 4: Rodar e ver passar** — PASS + suíte verde.
- [ ] **Step 5: Commit** — `git commit -m "feat(exercicios): montar/leitura entram na sessão da lição"`.

---

### Task 3: Tela "montar a frase" (tocar para montar)

**Files:**
- Modify: `app/src/modes/session.js` (`telaMontar`, roteamento em `tela()`)
- Modify: `app/styles.css`

- [ ] **Step 1: telaMontar** — enunciado (`prompt`) + **linha de resposta** (vazia) + **banco** de chips (`banco`). Tocar um chip do banco → move para a resposta (fim da linha); tocar um chip da resposta → devolve ao banco. Botão **Verificar** fixo, habilitado com ≥1 bloco.
- [ ] **Step 2: Verificar** — compara a sequência montada com `blocos` (ordem); `registrar(d.itemId, correto)` uma vez; `mostrarFeedback(correto, d)` com a frase correta (reusa a barra).
- [ ] **Step 3: Roteamento** — em `tela()`, `d.kind === 'montar'` → `telaMontar(d)`.
- [ ] **Step 4: CSS** — `.montar-resposta` (linha), `.montar-banco`, `.bloco` (chip pressionável), estados; `prefers-reduced-motion`.
- [ ] **Step 5: Verificar** — `node --test test/` verde. **Navegador:** montar certo e errado; tocar move/devolve; Verificar; feedback com a frase correta; 1 SRS por desafio.
- [ ] **Step 6: Commit** — `git commit -m "feat(exercicios): tela de montar a frase (tocar para montar)"`.

---

### Task 4: Tela "leitura" (texto + pergunta)

**Files:**
- Modify: `app/src/modes/session.js` (`telaLeitura`, roteamento)
- Modify: `app/styles.css`

- [ ] **Step 1: telaLeitura** — mostra o **texto** (`leituraHint`/furigana conforme `settings.romaji`), rolável, acima; abaixo, a **pergunta** MCQ no fluxo seleção→Verificar (reusar a montagem de opções/Verificar da `telaEscolha`).
- [ ] **Step 2: Verificar + feedback** — `registrar` uma vez; `mostrarFeedback` com a resposta.
- [ ] **Step 3: Roteamento** — `d.kind === 'leitura'` → `telaLeitura(d)`.
- [ ] **Step 4: CSS** — `.leitura-texto` (bloco de texto legível, furigana), layout mobile.
- [ ] **Step 5: Verificar** — `node --test test/` verde. **Navegador:** texto aparece com furigana; responder certo/errado; feedback; furigana desliga pelo ajuste de romaji.
- [ ] **Step 6: Commit** — `git commit -m "feat(exercicios): tela de leitura (texto + pergunta)"`.

---

### Task 5: Conteúdo de amostra num módulo

**Files:**
- Modify/Create: dados de um módulo inicial com `montar`/`leitura` de amostra (poucos itens)
- Possivelmente `scripts/`/fontes compactas, ou JSON direto (amostra)

- [ ] **Step 1: Amostra** — acrescentar alguns itens `montar` (jp↔pt) e um `leitura` (texto curto natural com furigana + 1–2 perguntas) a um módulo inicial (ex.: n5-01 ou um "módulo de amostra"), claramente marcados como amostra, sem alterar os ids das lições existentes.
- [ ] **Step 2: Verificar** — `node --test test/` + validador verde; **navegador:** numa lição do módulo aparecem `montar` e `leitura` misturados, jogáveis de ponta a ponta.
- [ ] **Step 3: Commit** — `git commit -m "content(amostra): montar e leitura num módulo inicial"`.

---

## Verificação visual (fim da etapa)

Numa lição do módulo de amostra (claro/escuro): aparecem `montar` (tocar para montar, Verificar, feedback com a frase certa) e `leitura` (texto com furigana + pergunta), misturados aos demais, no fluxo da Etapa 2, sem regressão.

## Próximas etapas

Etapa 4 (conteúdo N5→N1: frases segmentadas e textos reais + nivelamento) · Etapa 5 (simulados N3–N1).
