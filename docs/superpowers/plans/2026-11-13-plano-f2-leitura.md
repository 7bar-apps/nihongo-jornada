# F2 — Leitura: revelar no hover — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o modelo unificado de revelar a leitura no hover/toque — hiragana→romaji, kanji→furigana legível —, com o furigana saindo do estado "sempre visível", o enunciado de kanji maior, e a revelação completa (furigana+romaji+tradução) após responder.

**Architecture:** Dois helpers puros em `ui/ruby.js`: `kanaToRomaji` (converte uma sequência de kana em romaji) e `leituraHint` (envolve uma palavra, escolhendo kana ou romaji conforme o tipo). A UI (grammar-card, session) usa esses helpers; CSS dá o balão de furigana em tamanho legível e o kanji do enunciado maior. Sem dependências novas.

**Tech Stack:** JS ES modules, CSS, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-13-kana-rico-leitura-e-explicacoes-design.md` (Frente 2).

## Global Constraints
- Sem dependências; `node --test test/` passa; `node scripts/validate-content.mjs app/content` sai 0.
- HTML sempre escapado nos helpers.
- Respeita tema claro/escuro, `prefers-reduced-motion`, e funciona no toque (reusa o mecanismo `.mostrar` da Parte A, já delegado em `main.js`).
- Modelo: sobre kana → romaji; sobre kanji (kana ≠ texto) → furigana (hiragana) legível, sem romaji; ao responder → revela tudo.

## Review Focus
1. **Palavra só de kana vs palavra com kanji:** o helper precisa escolher romaji vs furigana corretamente, inclusive katakana (→ romaji). *Teste:* Task 2.
2. **kanaToRomaji com yoon/sokuon/vogal longa** (きょう, がっこう, とうきょう): não pode quebrar. *Teste:* Task 1.
3. **Texto sem leitura disponível** (nem kana nem romaji): devolve o texto limpo, sem balão. *Teste:* Task 2.
4. **Furigana legível** (tamanho) e **não sobrepondo** o texto vizinho; **kanji do enunciado maior**: verificação visual (Task 3).
5. **Revelar-tudo só após responder**, não antes: *Teste:* verificação visual (Task 4) + a lógica de classe de estado.

---

## Task 1: `kanaToRomaji` (puro)

**Files:** Modify `app/src/ui/ruby.js`; Test `test/ruby.test.mjs`.
**Interfaces:** Produces `kanaToRomaji(kana: string) -> string` — converte hiragana e katakana para romaji (Hepburn simples). Trata: gojūon + dakuten/handakuten; yoon (きゃ/きゅ/きょ via small ゃゅょ); sokuon (っ/ッ dobra a consoante seguinte); vogal longa ー (repete a vogal). Caracteres não-kana passam inalterados.

- [ ] **Step 1: Testes (falham primeiro)** em `test/ruby.test.mjs`: `kanaToRomaji('おんがく')==='ongaku'`; `'きょう'==='kyou'`; `'がっこう'==='gakkou'`; `'とうきょう'==='toukyou'`; `'アニメ'==='anime'`; `'です'==='desu'`; caractere não-kana (ex.: 'A') passa.
- [ ] **Step 2: Rodar e ver falhar** — `node --test test/ruby.test.mjs` → FAIL.
- [ ] **Step 3: Implementar** `kanaToRomaji` (tabela de kana + regras de yoon/sokuon/long).
- [ ] **Step 4: Rodar e ver passar** — PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): kanaToRomaji (kana→romaji)"`.

## Task 2: `leituraHint` e marcação de kana em texto livre (puro)

**Files:** Modify `app/src/ui/ruby.js`; Test `test/ruby.test.mjs`.
**Interfaces:** Produces:
- `leituraHint(texto, { kana, romaji }) -> string` — se `texto` tem kanji (kana presente e ≠ texto) → span com dica = kana e classe `leitura-furi`; senão, se há romaji (ou via `kanaToRomaji` quando `texto` é kana) → span com dica = romaji e classe `leitura-romaji`; sem leitura útil → texto escapado puro.
- `marcarKana(texto) -> string` — envolve cada sequência de kana `[ぁ-ヿー]+` do texto com `leituraHint(seq, {})` (romaji via `kanaToRomaji`), deixando o resto (português, kanji solto) intacto. Para romaji no hover dentro das explicações.

- [ ] **Step 1: Testes (falham primeiro)** em `test/ruby.test.mjs`:
  - `leituraHint('音楽', { kana: 'おんがく' })` → contém `leitura-furi` e `data-hint="おんがく"`, sem romaji.
  - `leituraHint('すき', { romaji: 'suki' })` → `leitura-romaji`, `data-hint="suki"`.
  - `leituraHint('アニメ', {})` → `leitura-romaji`, `data-hint="anime"` (via kanaToRomaji).
  - `leituraHint('ok', {})` (sem kana) → `ok` puro, sem span.
  - `marcarKana('です liga o sujeito')` → envolve `です` num `leitura-romaji` e mantém ` liga o sujeito`.
- [ ] **Step 2: Rodar e ver falhar** — FAIL.
- [ ] **Step 3: Implementar** `leituraHint` e `marcarKana` (reusando `escapeHtml` e `kanaToRomaji`).
- [ ] **Step 4: Rodar e ver passar** — PASS; `node --test test/` → `fail 0`.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): leituraHint e marcarKana (revelar leitura no hover)"`.

## Task 3: Fiação na UI + CSS (furigana no hover, enunciado maior, romaji nas explicações)

**Files:** Modify `app/src/ui/grammar-card.js`, `app/src/modes/session.js`, `app/styles.css`.
**Interfaces:** Consumes `leituraHint`, `marcarKana`. As frases têm `kana` (via furigana/leitura) e `romaji`; o vocabulário tem `kana`/`romaji`; a `explicacao_pt` é texto livre.

- [ ] **Step 1: Card de gramática** (`grammar-card.js`): a explicação passa por `marcarKana(...)` (romaji no hover; some dos parênteses virá na F3). Os exemplos deixam de mostrar a linha de furigana fixa (`gram-furi`); em vez disso, a frase japonesa vira `leituraHint(frase, { kana: furigana })` — furigana no hover, legível.
- [ ] **Step 2: Enunciado e opções da sessão** (`session.js`): no `promptHtmlDe`, o enunciado em kanji usa `leituraHint(prompt, { kana })` (furigana no hover) e ganha a classe de **kanji maior**; as opções em hiragana/katakana (lado `pt-jp`) usam `leituraHint(op, { })` (romaji no hover). O `reading` (leitura é a resposta) permanece sem dica para não entregar.
- [ ] **Step 3: CSS** (`styles.css`): `.leitura-furi::after` com fonte maior que o romaji (legível); `.leitura-romaji::after` como o balão atual; classe de **enunciado de kanji maior**. Tema claro/escuro, reduced-motion. Reaproveita `.mostrar` (toque) já tratado em `main.js`.
- [ ] **Step 4: Validar e testar** — `node --test test/` → `fail 0`; `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 5: Verificação no navegador** (se o painel permitir; senão, Eduardo confirma): no card de `pessoas`, a explicação mostra romaji ao passar sobre です/ではありません; os exemplos não mostram furigana de pronto, mas mostram ao passar sobre o kanji, legível; no desafio de leitura (音楽), o kanji está maior e o hover mostra a furigana; opções em hiragana mostram romaji no hover.
- [ ] **Step 6: Commit** — `git commit -m "feat(ui): furigana no hover, enunciado maior, romaji nas explicações"`.

## Task 4: Revelar tudo após responder

**Files:** Modify `app/src/modes/session.js`, `app/styles.css`.
**Interfaces:** Consumes o estado "respondido" dos desafios de escolha.

- [ ] **Step 1:** Em `telaEscolha`, ao marcar `respondido`, revelar no enunciado a **leitura completa** (furigana + romaji) e a **tradução** do item (`byId(itemId)`), visíveis sem hover — para os lados em que fazem sentido (jp-pt, pt-jp, reading). Um pequeno bloco "revelado" abaixo do enunciado.
- [ ] **Step 2: CSS** do bloco revelado (discreto, temas).
- [ ] **Step 3: Validar e testar** — suíte `fail 0`, validador `OK`.
- [ ] **Step 4: Verificação no navegador** (ou confirmação do Eduardo): após responder um desafio, aparecem furigana + romaji + tradução.
- [ ] **Step 5: Commit** — `git commit -m "feat(ui): revelar leitura e tradução após responder"`.

---

## Self-review (feito)
- **Cobertura (F2):** kanaToRomaji (T1) → leituraHint/marcarKana (T2) → furigana-no-hover + enunciado maior + romaji nas explicações (T3) → revelar-tudo ao responder (T4).
- **Granularidade:** cada task commita sozinha; lógica pura (T1, T2) com TDD; UI (T3, T4) com verificação visual.
- **Consistência:** `kanaToRomaji` (T1) é usado por `leituraHint`/`marcarKana` (T2), consumidos por grammar-card e session (T3). Reaproveita `.mostrar` (toque) da Parte A.
- **Proporção:** fixa assinaturas e comportamento; deixa tamanhos exatos de fonte e posição de balão ao implementador.
- **Nota:** substitui a Parte A (romaji-hover) ampliando-a; `romajiHint` pode ser removido/guardado se `leituraHint` o cobrir (decisão do implementador, com teste).
