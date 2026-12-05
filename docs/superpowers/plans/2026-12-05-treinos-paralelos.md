# Treinos paralelos por lição — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar a cada lição desbloqueada dois treinos opcionais fora do caminho principal — um só de vocabulário e um só de escrita (traçado) — acessíveis por botões no painel da lição.

**Architecture:** Função pura nova (`buildVocabDrill`) no `session-builder`. Rendering de desafios extraído de `session.js` para um módulo compartilhado (`challenge-view.js`) usado pelo treino de vocabulário. Treino de escrita é uma tela própria com `<canvas>` e guia esmaecido. Botões no painel decididos por um helper puro. Nada toca a lógica de desbloqueio/progressão.

**Tech Stack:** JavaScript vanilla (ESM), roteador por hash, Canvas 2D + Pointer Events, Web Speech, testes `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-05-treinos-paralelos-design.md`

## Global Constraints

- JS vanilla ESM, **sem dependências novas**; manter funcionamento offline (PWA).
- Manter separação "lógica pura × DOM": lógica testável fora de módulos que tocam `document`/`canvas`.
- Testes rodam com `node --test test/<arquivo>.test.mjs` (não há `package.json`).
- Treinos **nunca** chamam `recordStop` nem alteram desbloqueio. Vocabulário chama `recordResult`; escrita não persiste nada.
- Rotas novas: `#/treino/vocab/:stopId` e `#/treino/escrita/:stopId`.
- Botões de treino só em paradas `tipo: 'licao'` e status `!= 'bloqueada'`.

## Review Focus

- **Lição de kana (sem `pt`):** o botão "Vocabulário" não deve aparecer; "Escrita" deve treinar o `char`. → coberto em Task 1 (`buildVocabDrill` vazio) e Task 5 (`treinoOpcoes`).
- **Item só com kana (ex.: アニメ, sem `kanji`):** no treino de escrita o guia deve ser o kana. → coberto em Task 4 (`writableForm`).
- **Parada bloqueada ou Desafio:** nenhum botão de treino. → coberto em Task 5 (`treinoOpcoes`).
- **`buildVocabDrill` recebendo kana/frases por engano:** deve ignorá-los. → coberto em Task 1.
- **Desenho por toque (touch), não só mouse:** sem teste automatizado; validar manualmente no celular/dev-server (Pointer Events cobre ambos).

---

### Task 1: `buildVocabDrill` (lógica pura)

**Files:**
- Modify: `app/src/engine/session-builder.js` (adicionar export; reusar `ordenarPorSrs`, `desafioPara`)
- Test: `test/vocab-drill.test.mjs`

**Interfaces:**
- Consumes: itens de vocabulário de uma lição (objetos com `id`, `pt`, `kana`, `kanji?`), `state` do progresso.
- Produces: `buildVocabDrill(itens, state, { length?, rng? }) -> Array<Challenge>` — só desafios de vocabulário (`mcq` jp-pt/pt-jp/reading ou `flash`), ordenados por SRS, um por item, ignorando kana (itens com `char`) e qualquer item sem `pt`. `length` padrão = nº de itens válidos.

- [ ] **Step 1: Escrever o teste que falha** em `test/vocab-drill.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVocabDrill } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const v = (id, kanji, kana, pt) => ({ id, kanji, kana, pt });
const itens = [v('a', '人', 'ひと', 'pessoa'), v('b', undefined, 'アニメ', 'anime'), v('c', '本', 'ほん', 'livro')];

test('um desafio por item de vocabulário', () => {
  const s = buildVocabDrill(itens, emptyProgress(), {});
  assert.equal(s.length, 3);
  assert.deepEqual(new Set(s.map((d) => d.itemId)), new Set(['a', 'b', 'c']));
});

test('ignora kana e itens sem pt', () => {
  const kana = { id: 'hira-a', char: 'あ', romaji: 'a' };
  const semPt = { id: 'x', kana: 'く', kanji: '区' };
  const s = buildVocabDrill([...itens, kana, semPt], emptyProgress(), {});
  assert.equal(s.length, 3);
});

test('respeita length', () => {
  const s = buildVocabDrill(itens, emptyProgress(), { length: 2 });
  assert.equal(s.length, 2);
});

test('só gera desafios de vocabulário (mcq/flash)', () => {
  const s = buildVocabDrill(itens, emptyProgress(), {});
  for (const d of s) assert.ok(['mcq', 'flash'].includes(d.kind));
});
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test test/vocab-drill.test.mjs` → FAIL (`buildVocabDrill is not a function`).

- [ ] **Step 3: Implementar `buildVocabDrill(itens, state, { length, rng = Math.random } = {})`** em `app/src/engine/session-builder.js`. Filtrar itens com `it.pt` e sem `char`; `pool` = esses itens; ordenar por `ordenarPorSrs(validos, state)`; mapear com `desafioPara(it, pool, rng)` (já restringe tipos de vocabulário, pois `tiposPara` para não-kana é jp-pt/pt-jp/flash/reading); filtrar nulos; fatiar em `length ?? validos.length`.

- [ ] **Step 4: Rodar e ver passar** — `node --test test/vocab-drill.test.mjs` → PASS.

- [ ] **Step 5: Commit**

```bash
git add app/src/engine/session-builder.js test/vocab-drill.test.mjs
git commit -m "feat: buildVocabDrill — desafios só de vocabulário por lição"
```

---

### Task 2: Extrair o rendering de desafios para `challenge-view.js`

Refatoração sem mudança de comportamento: tirar de `session.js` a renderização de um desafio (mcq/fill/flash) para um módulo reutilizável. A fase de prática do `session.js` passa a usá-lo; o fluxo principal continua idêntico.

**Files:**
- Create: `app/src/modes/challenge-view.js`
- Modify: `app/src/modes/session.js` (fase de prática: `promptHtmlDe`, `telaEscolha`, `telaFlash`, `preencherOpcao`, mapas `porPt`/`porPalavra`/`readingMap` → passam a vir do módulo)

**Interfaces:**
- Consumes: `renderPrompt` (de `fill-blank.js`), `ruby`/`escapeHtml` (de `ui/ruby.js`), `speakSequence` (de `ui/speak.js`), `byId`.
- Produces:
  - `makeOptionFiller(pool) -> (botao, op, tipo) => void` — a lógica atual de `preencherOpcao` (cartões com emoji + furigana via `rubyWord`); `tipo` ∈ `'pt'|'jp'|'texto'`.
  - `renderChallenge(container, d, { byId, pool, romajiOn, headerHtml, onDone })` — monta o `<header>` (via `headerHtml`), o enunciado e as opções/flash; trata o clique, mostra acerto/erro, e chama `onDone(correct)` após o atraso (650ms acerto / 1100ms erro; flash chama no clique de Lembrei/Não lembrei). Replica exatamente o comportamento atual de `telaEscolha`/`telaFlash`.

- [ ] **Step 1: Criar `challenge-view.js`** movendo `preencherOpcao`/`porPt`/`porPalavra`/`readingMap`/`rubyWord` para `makeOptionFiller(pool)`, e `promptHtmlDe`+`telaEscolha`+`telaFlash` para `renderChallenge(...)`. Sem alterar lógica.

- [ ] **Step 2: Alterar `session.js`** para importar e usar `makeOptionFiller`/`renderChallenge` na fase de prática. `cabecalho()` vira o `headerHtml` passado; `onDone(correct)` faz `registrar(d.itemId, correct)` + `proximo()`.

- [ ] **Step 3: Rodar a suíte inteira** — `node --test test/*.test.mjs` → tudo PASS (nenhuma regressão nas puras).

- [ ] **Step 4: Verificar manualmente** no dev-server (`node scripts/dev-server.mjs`): abrir uma parada, confirmar que prática (mcq, fill, flash), emojis, furigana e áudio seguem iguais.

- [ ] **Step 5: Commit**

```bash
git add app/src/modes/challenge-view.js app/src/modes/session.js
git commit -m "refactor: extrair rendering de desafios para challenge-view"
```

---

### Task 3: Modo treino de vocabulário + rota

**Files:**
- Create: `app/src/modes/vocab-drill.js`
- Modify: `app/src/main.js` (import + rota + papel de parede)

**Interfaces:**
- Consumes: `buildVocabDrill` (Task 1), `renderChallenge`/`makeOptionFiller` (Task 2), `content.stopItems(stop).novos`, `recordResult` (`progress.js`), `sessionPct` (`session-builder.js`).
- Produces: `mountVocabDrill(container, { stopId }, deps)` — roda um treino só de vocabulário da lição: sem gramática, sem ensino; grava SRS via `recordResult`; **não** chama `recordStop`. Tela de fim com "Treinar de novo" e "Voltar ao mapa".

- [ ] **Step 1: Implementar `mountVocabDrill`** em `vocab-drill.js`: localizar `stop` em `deps.ctx.stops`; `itens = content.stopItems(stop).novos`; `desafios = buildVocabDrill(itens, deps.ctx.progress, {})`; se vazio, mostrar aviso + voltar ao mapa; iterar com `renderChallenge`, somando acertos e salvando `recordResult` a cada resposta; no fim, `sessionPct` e tela de resultado. Reusar `topo`/estilos de `session.js` (copiar o padrão de cabeçalho simples).

- [ ] **Step 2: Registrar a rota** em `main.js`: `{ pattern: '/treino/vocab/:id', handler: (c,p,d) => mountVocabDrill(c, { stopId: p.id }, d) }`; incluir `/treino/` no teste que define `data-tela="sessao"`.

- [ ] **Step 3: Verificar manualmente**: abrir `#/treino/vocab/apresentacoes-1`, responder, confirmar que não há card de gramática nem fase de ensino, que erra/acerta funciona, e que a parada no mapa **não** muda de status/percentual.

- [ ] **Step 4: Commit**

```bash
git add app/src/modes/vocab-drill.js app/src/main.js
git commit -m "feat: treino paralelo só de vocabulário por lição"
```

---

### Task 4: Modo treino de escrita (canvas) + rota + CSS

**Files:**
- Create: `app/src/modes/escrita-drill.js`
- Modify: `app/src/main.js` (import + rota), `app/styles.css` (canvas + legenda)
- Test: `test/escrita-drill.test.mjs` (só o helper puro)

**Interfaces:**
- Consumes: `content.stopItems(stop).novos`, `speakSequence` (`ui/speak.js`).
- Produces:
  - `writableForm(item) -> { guia, leitura, pt, som } | null` (puro, exportado): `guia` = `item.kanji || item.kana || item.char`; `leitura` = `item.kana` (se diferente do guia); `pt` = `item.pt`; `som` = `item.kana || item.char`. Retorna `null` se não houver `guia`.
  - `mountEscritaDrill(container, { stopId }, deps)` — um item por vez num `<canvas>` com o `guia` esmaecido ao fundo; desenho por Pointer Events; botões Limpar, 🔊 Ouvir, Consegui/Não consegui. Sem persistência. Tela de fim com contagem de incentivo.

- [ ] **Step 1: Escrever o teste que falha** em `test/escrita-drill.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writableForm } from '../app/src/modes/escrita-drill.js';

test('kanji vira guia; kana é a leitura', () => {
  const f = writableForm({ id: 'a', kanji: '本', kana: 'ほん', pt: 'livro' });
  assert.equal(f.guia, '本');
  assert.equal(f.leitura, 'ほん');
  assert.equal(f.pt, 'livro');
});

test('estrangeirismo só com kana usa o kana como guia', () => {
  const f = writableForm({ id: 'b', kana: 'アニメ', pt: 'anime' });
  assert.equal(f.guia, 'アニメ');
  assert.equal(f.leitura, undefined);
});

test('kana puro (char) vira guia', () => {
  const f = writableForm({ id: 'hira-a', char: 'あ', romaji: 'a' });
  assert.equal(f.guia, 'あ');
  assert.equal(f.som, 'あ');
});

test('sem forma escrevível retorna null', () => {
  assert.equal(writableForm({ id: 'x', pt: 'nada' }), null);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test test/escrita-drill.test.mjs` → FAIL.

- [ ] **Step 3: Implementar `writableForm` e `mountEscritaDrill`** em `escrita-drill.js`. No modo: `itens = content.stopItems(stop).novos.map(writableForm).filter(Boolean)`; se vazio, aviso + voltar. Por item: canvas responsivo com o `guia` desenhado em opacidade baixa (fonte grande do sistema) e redesenhado ao Limpar; desenho com `pointerdown`/`pointermove`/`pointerup` (linha `lineTo`, espessura fixa); `🔊 Ouvir` chama `speakSequence([{ text: som, lang: 'ja-JP' }])`; Consegui/Não consegui avança e conta. Fim: "Você desenhou X de Y" + "Treinar de novo"/"Voltar ao mapa".

- [ ] **Step 4: Rodar e ver passar** — `node --test test/escrita-drill.test.mjs` → PASS.

- [ ] **Step 5: Registrar a rota** em `main.js`: `{ pattern: '/treino/escrita/:id', handler: (c,p,d) => mountEscritaDrill(c, { stopId: p.id }, d) }`. Adicionar CSS do canvas e da legenda em `styles.css`.

- [ ] **Step 6: Verificar manualmente** (inclusive toque): abrir `#/treino/escrita/hiragana-1` (kana) e `#/treino/escrita/apresentacoes-1` (kanji + アニメ); desenhar com mouse e dedo, Limpar mantém o guia, áudio fala em japonês.

- [ ] **Step 7: Commit**

```bash
git add app/src/modes/escrita-drill.js app/src/main.js app/styles.css test/escrita-drill.test.mjs
git commit -m "feat: treino paralelo de escrita (traçado em canvas)"
```

---

### Task 5: Botões de treino no painel da lição

**Files:**
- Modify: `app/src/ui/map.js` (helper puro `treinoOpcoes` + render do painel)
- Test: `test/treino-links.test.mjs`

**Interfaces:**
- Consumes: `stop` (de `listStops`), `status` (de `stopStatus`), itens da lição (`content.stopItems(stop).novos`).
- Produces: `treinoOpcoes(stop, status, itens) -> { vocab: boolean, escrita: boolean }` (puro, exportado de `map.js`): ambos `false` se `status === 'bloqueada'` ou `stop.tipo !== 'licao'`; `vocab` = há item com `it.pt`; `escrita` = há item com `kanji || kana || char`.

- [ ] **Step 1: Escrever o teste que falha** em `test/treino-links.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { treinoOpcoes } from '../app/src/ui/map.js';

const licao = { id: 'l1', tipo: 'licao' };
const palavras = [{ id: 'a', kanji: '本', kana: 'ほん', pt: 'livro' }];
const kana = [{ id: 'hira-a', char: 'あ', romaji: 'a' }];

test('lição de palavras: vocab e escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', palavras), { vocab: true, escrita: true });
});

test('lição de kana: só escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', kana), { vocab: false, escrita: true });
});

test('bloqueada: nenhum', () => {
  assert.deepEqual(treinoOpcoes(licao, 'bloqueada', palavras), { vocab: false, escrita: false });
});

test('desafio: nenhum', () => {
  assert.deepEqual(treinoOpcoes({ id: 'd', tipo: 'desafio' }, 'disponivel', palavras), { vocab: false, escrita: false });
});
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test test/treino-links.test.mjs` → FAIL.

- [ ] **Step 3: Implementar `treinoOpcoes`** em `map.js` e usá-lo em `abrirPainel`: calcular `const op = treinoOpcoes(s, st, content.stopItems(s).novos)` e, abaixo do botão principal, renderizar links discretos quando `op.escrita`/`op.vocab`: `<a class="btn secundario treino" href="#/treino/escrita/${stopId}">✍️ Escrita</a>` e `<a class="btn secundario treino" href="#/treino/vocab/${stopId}">📝 Vocabulário</a>`.

- [ ] **Step 4: Rodar e ver passar** — `node --test test/treino-links.test.mjs` → PASS; e `node --test test/map.test.mjs` segue PASS.

- [ ] **Step 5: Verificar manualmente**: no mapa, abrir uma lição de kana (só ✍️ Escrita), uma de palavras (os dois), o Desafio e uma bloqueada (nenhum). Estilo `.btn.treino` discreto em `styles.css` se necessário.

- [ ] **Step 6: Commit**

```bash
git add app/src/ui/map.js test/treino-links.test.mjs app/styles.css
git commit -m "feat: botões de treino (vocabulário/escrita) no painel da lição"
```

---

## Self-review

- **Cobertura do spec:** disponibilidade (Task 5), vocab drill (Tasks 1+3), escrita drill (Task 4), rotas e papel de parede (Tasks 3/4), sem impacto na progressão (Tasks 3/4 não chamam `recordStop`), kana vs palavras (Tasks 1/4/5). ✔
- **Consistência de tipos:** `buildVocabDrill`, `renderChallenge`/`makeOptionFiller`, `writableForm`, `treinoOpcoes`, `mountVocabDrill`, `mountEscritaDrill` usados com as mesmas assinaturas entre tasks. ✔
- **Review Focus:** cada item mapeado a um teste de task, menos o desenho por toque (validação manual, anotado). ✔
- **Proporção:** plano ~ tamanho do spec; corpos de função ficam a cargo do implementador, só assinaturas/testes/valores fixos. ✔
