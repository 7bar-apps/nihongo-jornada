# Treinos paralelos por lição (main) — Plano de implementação

> **Para executores:** SUB-SKILL OBRIGATÓRIA: superpowers:executing-plans (Native,
> escolhido). Passos usam checkbox (`- [ ]`).

**Goal:** No app real (`main`), botões ✍️ Escrita e 📝 Vocabulário no painel de cada
lição, abrindo treinos isolados e repetíveis que reaproveitam os motores reais e
não afetam a progressão.

**Architecture:** Builders puros restritos em `session-builder.js`; `mountSession`
ganha um modo "treino" (parada virtual, sem gramática/ensino/progressão)
reaproveitando os renderizadores; `map.js` decide e mostra os botões; rotas em
`main.js`.

**Tech Stack:** Vanilla JS ES modules, `node --test`, service worker network-first.

**Spec:** docs/superpowers/specs/2026-12-05-treinos-paralelos-main-design.md

## Global Constraints
- Sem build, sem `package.json`. Testes: `node --test test/*.test.mjs` da raiz.
- Todo arquivo novo do `CORE` tem de existir (guardado por
  `service-worker-core.test.mjs`). Aqui **não há arquivo novo**; só bumpar `CACHE`.
- Lógica pura em `engine/`; DOM em `modes/`/`ui/`.
- Treino **nunca** chama `recordStop`.

## Review Focus
- Lição sem palavras (kana inicial) → Vocabulário indisponível; `buildVocabDrill` → `[]`.
- Lição sem dados de traço → Escrita indisponível; `buildEscritaDrill` → `[]`.
- `desafio`/bloqueada → `treinoOpcoes` devolve tudo `false`.
- `buildVocabDrill` nunca emite desafio `escrever`/`escrever-palavra`.
- `buildEscritaDrill` só emite `escrever`/`escrever-palavra`.

---

### Task 1: Builders restritos (puros)

**Files:**
- Modify: `app/src/engine/session-builder.js`
- Test: `test/treino-drill.test.mjs` (criar)

**Interfaces:**
- Produz: `buildVocabDrill(itens, state, { length?, rng? }) -> Desafio[]` e
  `buildEscritaDrill(itens, strokes, { rng? }) -> Desafio[]`.
  `itens = { novos, revisao, palavras? }`. Reaproveita internamente
  `mcqChallenge`, `flashChallenge`, `digitarChallenge`, `paresChallenge`,
  `escreverChallenge`, `escreverPalavraChallenge`, `ordenarPorSrs`.

- [ ] **Passo 1: Testes que falham** (`test/treino-drill.test.mjs`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVocabDrill, buildEscritaDrill } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const v = (id, kanji, kana, pt) => ({ id, kanji, kana, pt });
const palavras = [v('a','人','ひと','pessoa'), v('b','男','おとこ','homem'), v('c','女','おんな','mulher'), v('d','子','こ','criança')];
const kana = ['a','i','u'].map((r,i)=>({ id:`hira-${r}`, char:'あいう'[i], romaji:r, tipo:'hiragana' }));
const strokes = { 'あ': { vb:'0 0 109 109', tracos:['M10 10 L50 50'] }, '人': { vb:'0 0 109 109', tracos:['M10 10 L50 50','M50 10 L10 50'] } };

test('vocab drill: só desafios de vocabulário (sem escrita)', () => {
  const s = buildVocabDrill({ novos: palavras, revisao: [] }, emptyProgress(), { length: 10 });
  assert.ok(s.length > 0);
  assert.ok(s.every((d) => d.kind !== 'escrever' && d.kind !== 'escrever-palavra'));
});

test('vocab drill: respeita length', () => {
  const s = buildVocabDrill({ novos: palavras, revisao: [] }, emptyProgress(), { length: 2 });
  assert.ok(s.length <= 2);
});

test('vocab drill: lição só de kana (sem palavras) => vazio', () => {
  const s = buildVocabDrill({ novos: kana, revisao: [] }, emptyProgress(), { length: 10 });
  assert.deepEqual(s, []);
});

test('vocab drill: inclui palavras de itens.palavras (módulo kana)', () => {
  const s = buildVocabDrill({ novos: kana, revisao: [], palavras }, emptyProgress(), { length: 10 });
  assert.ok(s.length > 0);
});

test('escrita drill: só desafios de escrita, só com traços', () => {
  const s = buildEscritaDrill({ novos: [palavras[0], palavras[1]] }, strokes, {});
  assert.ok(s.length > 0);
  assert.ok(s.every((d) => d.kind === 'escrever' || d.kind === 'escrever-palavra'));
});

test('escrita drill: sem dados de traço => vazio', () => {
  const s = buildEscritaDrill({ novos: palavras }, {}, {});
  assert.deepEqual(s, []);
});
```

- [ ] **Passo 2: Rodar e ver falhar**
Run: `node --test test/treino-drill.test.mjs`
Expected: FAIL (funções não existem).

- [ ] **Passo 3: Implementar em `session-builder.js`**
- `buildVocabDrill(itens, state, { length = 12, rng = Math.random })`: junta
  `novos + (palavras||[]) + revisao`, filtra palavras válidas (`it.pt && !ehKana`),
  dedup por id, `ordenarPorSrs`, mapeia com
  `desafioPara(it, pool, rng, null, VOCAB_SET)` onde `VOCAB_SET = new Set(['jp-pt','pt-jp','reading','flash','digitar'])` e `pool` = as palavras válidas;
  adiciona 1 `paresChallenge(pool.slice(0,5))` quando `length>=6`; `.filter(Boolean).slice(0, length)`.
  (strokes null em `desafioPara` já impede `escrever`.)
- `buildEscritaDrill(itens, strokes, { rng = Math.random })`: base
  `novos + (palavras||[])`; para cada item, kana → `escreverChallenge(it, strokes, rng)`,
  palavra → `escreverPalavraChallenge(it, strokes, rng)`; `.filter(Boolean)`.
- Exportar ambas.

- [ ] **Passo 4: Rodar e ver passar**
Run: `node --test test/treino-drill.test.mjs` → PASS.

- [ ] **Passo 5: Suíte cheia + commit**
Run: `node --test test/*.test.mjs` (verde)
```
git add app/src/engine/session-builder.js test/treino-drill.test.mjs
git commit -m "feat(treino): builders restritos de vocabulário e escrita"
```

---

### Task 2: Disponibilidade + botões no painel

**Files:**
- Modify: `app/src/ui/map.js` (add `treinoOpcoes`; render no `abrirPainel`)
- Modify: `app/styles.css` (`.painel-treinos`)
- Test: `test/map.test.mjs` (add casos de `treinoOpcoes`)

**Interfaces:**
- Produz: `treinoOpcoes(stop, status, itens, strokes) -> { vocab, escrita }`.
  Consome `itens` no formato de `content.stopItems(stop)` (usa `novos`, `palavras`).

- [ ] **Passo 1: Testes que falham** (append em `test/map.test.mjs`)

```js
import { stopPanelModel, treinoOpcoes } from '../app/src/ui/map.js';
const palavra = [{ id:'a', kanji:'本', kana:'ほん', pt:'livro' }];
const kanaItens = [{ id:'hira-a', char:'あ', romaji:'a' }];
const strokes = { 'あ': { vb:'0 0 109 109', tracos:['M1 1 L9 9'] } };

test('treino: lição de palavras com traço => vocab e escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', { novos: palavra }, strokes), { vocab: true, escrita: false });
});
test('treino: lição de kana com traço => só escrita', () => {
  assert.deepEqual(treinoOpcoes(licao, 'disponivel', { novos: kanaItens }, strokes), { vocab: false, escrita: true });
});
test('treino: bloqueada => nada', () => {
  assert.deepEqual(treinoOpcoes(licao, 'bloqueada', { novos: palavra }, strokes), { vocab: false, escrita: false });
});
test('treino: desafio => nada', () => {
  assert.deepEqual(treinoOpcoes(desafio, 'disponivel', { novos: palavra }, strokes), { vocab: false, escrita: false });
});
```
(Nota: `本` sem traços em `strokes` → escrita false; `あ` com traços → escrita true.)

- [ ] **Passo 2: Rodar e ver falhar**
Run: `node --test test/map.test.mjs` → FAIL (`treinoOpcoes` não existe).

- [ ] **Passo 3: Implementar `treinoOpcoes` + render**
- `treinoOpcoes(stop, status, itens, strokes)`:
  `if (status==='bloqueada' || stop.tipo!=='licao') return { vocab:false, escrita:false }`.
  `const palavras = [...(itens.novos||[]), ...(itens.palavras||[])]`.
  `vocab = palavras.some((it)=> it.pt && typeof it.char !== 'string')`.
  `const glifo = (it)=> typeof it.char==='string' ? it.char : (it.kanji||it.kana)`.
  `escrita = palavras.some((it)=> { const g=glifo(it); return g && strokes && strokes[g] && (strokes[g].tracos||[]).length; })`.
- Em `abrirPainel`, após o botão principal, inserir bloco quando houver opção:
  `const op = treinoOpcoes(s, st, itens, content.strokes);` e, se `op.vocab||op.escrita`,
  `<div class="painel-treinos">` com
  `${op.escrita?'<a class="btn secundario" href="#/treino/escrita/'+stopId+'">✍️ Escrita</a>':''}`
  `${op.vocab?'<a class="btn secundario" href="#/treino/vocab/'+stopId+'">📝 Vocabulário</a>':''}`.
  (`itens` já é `content.stopItems(s)` no escopo.)

- [ ] **Passo 4: CSS** — append em `styles.css`:
`.painel-treinos{display:flex;gap:8px;margin-top:8px}.painel-treinos .btn{flex:1}`

- [ ] **Passo 5: Rodar e ver passar** — `node --test test/map.test.mjs` → PASS.

- [ ] **Passo 6: Suíte cheia + commit**
```
git add app/src/ui/map.js app/styles.css test/map.test.mjs
git commit -m "feat(treino): botões de escrita/vocabulário no painel da lição"
```

---

### Task 3: Modo treino no `mountSession` + rotas

**Files:**
- Modify: `app/src/modes/session.js` (param `treino`; pula gramática/ensino;
  builder restrito; `fimTreino`)
- Modify: `app/src/main.js` (rotas + papel de parede)

**Interfaces:**
- Consome: `buildVocabDrill`, `buildEscritaDrill` (Task 1).
- `mountSession(container, { stopId, treino }, deps)` com `treino` em
  `'vocab'|'escrita'|undefined`.

- [ ] **Passo 1: Import dos builders** em `session.js` (linha 4):
adicionar `buildVocabDrill, buildEscritaDrill` ao import de `session-builder.js`.

- [ ] **Passo 2: Aceitar `treino`** em `mountSession({ stopId, treino })`:
  - `const ehTreinoDrill = treino === 'vocab' || treino === 'escrita';`
  - título: quando drill, `rotuloParada = treino==='escrita' ? 'Escrita' : 'Vocabulário'`.

- [ ] **Passo 3: `praticar()` usa o builder restrito quando drill**
```
if (treino === 'vocab') desafios = buildVocabDrill(itens, deps.ctx.progress, { length: LENGTH });
else if (treino === 'escrita') desafios = buildEscritaDrill(itens, content.strokes, {});
else { /* fluxo atual buildStopSession */ }
```
(mantém `index=0; acertos=0; if(!desafios.length) return fim(); tela();`)

- [ ] **Passo 4: `fim()` desvia para `fimTreino()` quando drill**
No começo de `fim()`: `if (ehTreinoDrill) return fimTreino();`
`fimTreino()`: calcula `pct=sessionPct(acertos, desafios.length)`, **sem**
`recordStop`/`registrarSessao`/`moedas`/nível/doação. Tela `.fim` com
título `Treino de ${rotuloParada.toLowerCase()}`, `acertou ${acertos} de ${desafios.length}`,
botões `<a class="btn" href="#/">Voltar ao mapa</a>` + `<button id="denovo">Treinar de novo</button>`.
`#denovo` → `container.innerHTML=''; mountSession(container, { stopId, treino }, deps);`

- [ ] **Passo 5: Entrada** — no fim do `mountSession`, trocar `gramatica();` por
`if (ehTreinoDrill) praticar(); else gramatica();`

- [ ] **Passo 6: Rotas** em `main.js` (após `/parada/:id`):
```
{ pattern: '/treino/vocab/:id', handler: (c,p,d)=>mountSession(c,{ stopId:p.id, treino:'vocab' },d) },
{ pattern: '/treino/escrita/:id', handler: (c,p,d)=>mountSession(c,{ stopId:p.id, treino:'escrita' },d) },
```
E papel de parede em `render()`: `rota.startsWith('/parada/') || rota.startsWith('/treino/')` → `'sessao'`.

- [ ] **Passo 7: Suíte cheia** — `node --test test/*.test.mjs` (verde; sem novos
testes de DOM — session.js é verificado ao vivo na revisão final).

- [ ] **Passo 8: Commit**
```
git add app/src/modes/session.js app/src/main.js
git commit -m "feat(treino): modo treino no mountSession e rotas de escrita/vocabulário"
```

---

### Task 4: Service worker

**Files:**
- Modify: `app/service-worker.js` (bump CACHE)

- [ ] **Passo 1:** `nihongo-v52` → `nihongo-v53`.
- [ ] **Passo 2:** `node --test test/service-worker-core.test.mjs` → PASS.
- [ ] **Passo 3: Commit**
```
git add app/service-worker.js
git commit -m "chore(sw): bump cache para v53 (treinos paralelos)"
```

---

### Task 5: Revisão final + verificação ao vivo

- [ ] Revisão de todo o branch (olhos frescos, contra o design + Review Focus).
- [ ] Corrigir achados Critical/Important (cada um com teste RED→GREEN + suíte verde).
- [ ] Subir dev-server e verificar ao vivo: botões no painel; treino de escrita
  (traço) e de vocabulário (múltipla escolha/pares); "Treinar de novo"; voltar ao
  mapa; progressão intacta.
