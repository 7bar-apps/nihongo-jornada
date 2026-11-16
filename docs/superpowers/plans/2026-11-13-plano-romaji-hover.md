# Romaji no hover — Plano de Implementação (Parte A)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar o romaji de uma palavra/frase japonesa ao passar o mouse (PC) ou tocar (celular), nos lugares que já têm o dado de romaji — exemplos do card de gramática e o enunciado japonês dos desafios.

**Architecture:** Um helper puro `romajiHint(texto, romaji)` que envolve o texto num `<span class="romaji-hint" data-romaji>`; CSS mostra o romaji num balão em `:hover`/`:focus`/`.mostrar`; um listener delegado no container persistente `#app` alterna `.mostrar` no toque (celular). Sem dependências novas.

**Tech Stack:** JavaScript ES modules, CSS, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-13-escrita-kanji-e-romaji-hover-design.md` (Parte A).

## Global Constraints
- Sem dependências de runtime; sem `package.json`. (projeto)
- Testes: `node --test test/` passa; validação de conteúdo: `node scripts/validate-content.mjs app/content` sai 0. (projeto)
- Escopo: **só itens com romaji nos dados** (exemplos de frase e vocabulário). **Não** altera o texto livre de `explicacao_pt`. (spec §A)
- Todo HTML inserido é escapado (o helper escapa texto e romaji). (segurança)
- Respeita tema claro/escuro e `prefers-reduced-motion`. (spec §A)

## Review Focus
1. **Romaji/texto com caracteres de HTML** (`<`, `&`, aspas): o balão não pode injetar HTML. *Teste:* Task 1 inclui caso com caractere especial em texto e em romaji.
2. **Celular sem hover:** um toque abre o balão; tocar fora fecha. *Teste:* Task 2 passo de verificação no navegador em viewport mobile.
3. **Palavra sem romaji** (dado ausente): o helper devolve o texto sem marcação, sem balão vazio. *Teste:* Task 1.
4. **Balão legível nos dois temas e sem sobrepor texto vizinho:** verificação visual (Task 2).

---

## Task 1: Helper `romajiHint` (puro)

**Files:**
- Modify: `app/src/ui/ruby.js`
- Test: `test/ruby.test.mjs`

**Interfaces:**
- Produces: `romajiHint(texto: string, romaji?: string) -> string` (HTML). Sem `romaji`, ou `romaji === texto`, devolve `escapeHtml(texto)` sem marcação. Caso contrário, `<span class="romaji-hint" data-romaji="<romaji escapado>" tabindex="0"><texto escapado></span>`.

- [ ] **Step 1: Escrever os testes (falham primeiro)** em `test/ruby.test.mjs`:
  - `romajiHint('ねこ', 'neko')` contém `class="romaji-hint"`, `data-romaji="neko"` e o texto `ねこ`.
  - `romajiHint('ねこ', '')` e `romajiHint('ねこ')` devolvem exatamente `ねこ` (sem `span`).
  - `romajiHint('ねこ', 'ねこ')` (romaji igual ao texto) devolve `ねこ` sem marcação.
  - `romajiHint('a<b', 'x"y')` escapa: resultado inclui `a&lt;b` e `x&quot;y`, e não contém `<b` cru nem `"y` cru dentro do atributo.
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/ruby.test.mjs` → FAIL (`romajiHint` não existe).
- [ ] **Step 3: Implementar `romajiHint` em `app/src/ui/ruby.js`** usando `escapeHtml` nos dois campos.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/ruby.test.mjs` → PASS.
- [ ] **Step 5: Commit** — `git add app/src/ui/ruby.js test/ruby.test.mjs && git commit -m "feat(ui): helper romajiHint (romaji em balão)"`.

## Task 2: Balão (CSS), fiação nos pontos com dado e toque no celular

**Files:**
- Modify: `app/styles.css` (estilo `.romaji-hint`)
- Modify: `app/src/ui/grammar-card.js` (exemplos)
- Modify: `app/src/modes/session.js` (enunciado jp-pt)
- Modify: `app/src/main.js` (listener de toque delegado)

**Interfaces:**
- Consumes: `romajiHint` (Task 1). As frases (`gramatica.exemplos` e `d` dos desafios) têm `romaji`; o vocabulário (`byId(itemId)`) tem `romaji`.

- [ ] **Step 1: CSS** em `app/styles.css`: `.romaji-hint` com `cursor: help` e sublinhado pontilhado discreto; `.romaji-hint::after { content: attr(data-romaji); }` posicionado acima, exibido em `.romaji-hint:hover::after`, `.romaji-hint:focus::after` e `.romaji-hint.mostrar::after`. Cores por token do tema (claro/escuro); sem transição sob `prefers-reduced-motion`.
- [ ] **Step 2: Exemplos do card de gramática** em `app/src/ui/grammar-card.js`: importar `romajiHint`; trocar `<div class="gram-jp">${escapeHtml(renderPrompt(f.template, f.resposta))}</div>` por `<div class="gram-jp">${romajiHint(renderPrompt(f.template, f.resposta), f.romaji)}</div>`.
- [ ] **Step 3: Enunciado jp-pt da sessão** em `app/src/modes/session.js`, dentro de `promptHtmlDe`, no ramo `d.lado === 'jp-pt'`: envolver a palavra com `romajiHint(d.prompt, (byId(d.itemId)||{}).romaji)` em vez de apenas `ruby(...)`/`escapeHtml(...)` — mantendo o furigana via `ruby` por dentro quando houver (o helper recebe o texto; o furigana do enunciado jp-pt já é opcional). *Ruling do implementador se `ruby` e `romajiHint` conflitarem no mesmo nó: priorizar `romajiHint` (romaji no hover) e manter a leitura kana visível só se não poluir; registrar no ledger.*
- [ ] **Step 4: Toque no celular** em `app/src/main.js`: dentro de `boot()`, após obter `app`, adicionar um listener delegado de `click` em `app` que, ao clicar num `.romaji-hint`, alterna a classe `.mostrar` nele e remove de outros; um clique fora fecha todos. (O `#app` persiste entre telas, então um único registro basta.)
- [ ] **Step 5: Validar e testar** — `node scripts/validate-content.mjs app/content` → `OK`; `node --test test/` → `fail 0`.
- [ ] **Step 6: Verificação no navegador** — subir `node scripts/dev-server.mjs`, abrir uma Lição 1 (card de gramática): no PC, passar o mouse sobre uma frase de exemplo mostra o romaji; em viewport mobile, um toque mostra e tocar fora fecha. Conferir balão nos temas claro e escuro.
- [ ] **Step 7: Commit** — `git add app/styles.css app/src/ui/grammar-card.js app/src/modes/session.js app/src/main.js && git commit -m "feat(ui): romaji no hover/toque em exemplos e enunciados"`.

---

## Self-review (feito)
- **Cobertura da spec (Parte A):** helper (Task 1); balão + gesto PC/celular + ligação aos dados (Task 2); não toca no texto livre; respeita tema e reduced-motion.
- **Granularidade:** Task 1 entrega o helper testado; Task 2 entrega a feature visível; cada uma commita sozinha.
- **Consistência:** `romajiHint` definido na Task 1 é consumido com a mesma assinatura na Task 2; usa `escapeHtml` já existente em `ruby.js`.
- **Proporção:** o plano fixa a assinatura, os pontos de fiação e os testes; deixa posição exata do balão e tokens de cor ao implementador.
