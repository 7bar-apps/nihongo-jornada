# Etapa 1 — Liberar o estudo (remover pagamento do caminho de aprendizado) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tornar todo o caminho de estudo gratuito — estatísticas completas e treino dos erros deixam de ser Premium —, mantendo **apenas os simulados** como Premium e preservando loja, itens e doações pagos.

**Architecture:** O app é JavaScript puro (ES modules, sem build). Centralizamos a regra "o que é Premium" numa função pura testável em `engine/premium.js` (`ehPremium`) e numa lista de benefícios (`BENEFICIOS`), e as telas passam a consultá-la. As travas de estatísticas e treino são removidas das telas; a trava dos simulados permanece, agora via a mesma função pura. Acrescentamos um botão de doação discreto ao concluir uma unidade (Desafio do Dojo).

**Tech Stack:** JavaScript (ES modules), `node:test` (sem DOM), PWA na Vercel.

**Spec:** `docs/superpowers/specs/2026-11-25-reformulacao-nihongo-n5-n1-design.md` (§5 modelo de negócio, §12 Etapa 1, §13b).

## Global Constraints

- **Sem build; JavaScript puro (ES modules).** Nada de dependências novas.
- **Suíte verde:** `node --test test/` deve passar (base atual: 627 testes).
- **Premium passa a liberar só:** simulados (e, no futuro, teste de nivelamento). Estudo, estatísticas e treino de erros ficam **grátis**.
- **Loja, itens e doações continuam pagos** (Mercado Pago) — não mexer no fluxo de pagamento.
- **×2 Mon de apoiador:** mantido como bônus de Premium (decisão do builder, spec §13).
- **Preservar progresso:** nenhuma mudança em ids, schema de progresso ou Supabase.
- **Mobile-first / offline:** nenhuma trava deve depender de rede para liberar estudo.

## Review Focus

- **Visitante (deslogado) abre Estatísticas:** deve ver as estatísticas completas sem travar e **sem quebrar** com progresso vazio. → Task 2 (teste de `statsModel`/render com `emptyProgress`).
- **Usuário não-Premium abre Treino com menos de 3 erros:** deve ver a mensagem amigável "continue a jornada", **não** ser redirecionado a `/premium`. → Task 3 (teste de `ehPremium` + verificação no navegador).
- **Usuário não-Premium abre Simulado:** **continua bloqueado** (regressão a evitar: não liberar sem querer). → Task 4 (teste de `ehPremium` aplicado ao simulado).
- **Botão de doação no fim de lição:** aparece **só ao concluir uma unidade** (Desafio do Dojo recém-concluído), não em toda lição. → Task 5 (teste da função pura `mostrarDoacaoFim`).
- **Textos do Premium:** não podem mais anunciar estatísticas/treino como bloqueados. → Task 1 (teste de `BENEFICIOS`).

---

### Task 1: Regras de acesso e benefícios (puro, TDD)

**Files:**
- Modify: `app/src/engine/premium.js`
- Test: `test/premium.test.mjs`

**Interfaces:**
- Produces:
  - `ehPremium(premium)` → `boolean` (`true` sse `premium && premium.ativo`).
  - `BENEFICIOS` → `Array<[icone: string, titulo: string, desc: string]>`, listando **apenas** os benefícios Premium atuais: Simulados do JLPT e Mon em dobro. (Move a lista que hoje está em `ui/premium.js`, removendo Estatísticas e Treino.)

- [ ] **Step 1: Escrever os testes que falham** em `test/premium.test.mjs`:

```js
import { ehPremium, BENEFICIOS } from '../app/src/engine/premium.js';

test('ehPremium: só com assinatura ativa', () => {
  assert.equal(ehPremium(null), false);
  assert.equal(ehPremium({ ativo: false }), false);
  assert.equal(ehPremium({ ativo: true }), true);
});
test('BENEFICIOS lista simulados e NÃO lista estatísticas nem treino', () => {
  const titulos = BENEFICIOS.map((b) => b[1].toLowerCase());
  assert.ok(titulos.some((t) => t.includes('simulado')));
  assert.ok(!titulos.some((t) => t.includes('estatística')));
  assert.ok(!titulos.some((t) => t.includes('treino')));
});
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test test/premium.test.mjs` → FAIL (`ehPremium`/`BENEFICIOS` não exportados).
- [ ] **Step 3: Implementar** em `app/src/engine/premium.js`: `export function ehPremium(premium)` e `export const BENEFICIOS` com os dois benefícios (Simulados, Mon em dobro). Copiar as duas tuplas correspondentes da lista hoje em `ui/premium.js` (📝 Simulados e 文 Mon em dobro), ajustando o texto dos simulados para não citar "N5 e N4" fixo (dizer "no formato do exame").
- [ ] **Step 4: Rodar e ver passar** — `node --test test/premium.test.mjs` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(premium): regra ehPremium e benefícios só de simulados"`.

---

### Task 2: Liberar Estatísticas completas

**Files:**
- Modify: `app/src/ui/stats.js` (`mountStats`, ~linhas 121–155)
- Test: `test/stats.test.mjs` (garantir que nada quebra com progresso vazio)

**Interfaces:**
- Consumes: `statsModel` (inalterado).
- A tela deixa de ler `deps.ctx.premium`; o corpo de `premiumHtml(content, progress)` passa a ser sempre renderizado, sem a `<section>` de bloqueio.

- [ ] **Step 1: Escrever/estender teste** em `test/stats.test.mjs` cobrindo o caso do Review Focus (visitante, progresso vazio não quebra o modelo):

```js
test('statsModel com progresso vazio não lança e zera', () => {
  const m = statsModel(content, emptyProgress());
  assert.equal(m.dominados, 0);
});
```

(Se já coberto por teste existente, manter e seguir — a mudança de UI é verificada no navegador.)

- [ ] **Step 2: Rodar e ver passar/baseline** — `node --test test/stats.test.mjs`.
- [ ] **Step 3: Implementar** em `mountStats`: remover a variável `ehPremium` e a `<section class="stat-premium…">` com a `div.bloqueio`/`aria-hidden`/`inert` e o cadeado 金; renderizar sempre `premiumHtml(content, progress)` sob um título neutro (ex.: `<h2 class="stat-sub">Estatísticas detalhadas</h2>`). Não importar `premium` do ctx.
- [ ] **Step 4: Verificar** — `node --test test/` → tudo verde. **Navegador:** abrir `#/progresso` deslogado e ver as estatísticas completas sem cadeado (ver Execução/verificação visual).
- [ ] **Step 5: Commit** — `git commit -m "feat(stats): liberar estatísticas completas para todos"`.

---

### Task 3: Liberar Treino dos erros

**Files:**
- Modify: `app/src/modes/session.js:24` (remover a trava Premium do treino)
- Modify: `app/src/ui/laterais.js:58` (link "Treinar meus erros" sempre visível)
- Test: coberto por Task 1 (`ehPremium`) + verificação no navegador

**Interfaces:**
- Consumes: nada novo.

- [ ] **Step 1: Implementar** em `session.js`: apagar a linha `if (ehTreino && !(deps.ctx.premium && deps.ctx.premium.ativo)) { deps.go('/premium'); return; }`. Manter o resto (incl. a mensagem quando há menos de 3 erros).
- [ ] **Step 2: Implementar** em `laterais.js`: trocar `${prem && prem.ativo ? '<a class="lat-link" href="#/treino">🎯 Treinar meus erros</a>' : ''}` por o link sempre presente (`<a class="lat-link" href="#/treino">🎯 Treinar meus erros</a>`).
- [ ] **Step 3: Verificar** — `node --test test/` verde. **Navegador:** deslogado, `#/treino` abre a sessão de treino (ou a mensagem de "poucos erros"), nunca `#/premium`.
- [ ] **Step 4: Commit** — `git commit -m "feat(treino): liberar treino dos erros para todos"`.

---

### Task 4: Premium = só simulados (telas e trava)

**Files:**
- Modify: `app/src/ui/premium.js` (usar `BENEFICIOS` de `engine/premium.js`)
- Modify: `app/src/ui/laterais.js` (texto do bloco Premium à direita, ~linhas 72–80)
- Modify: `app/src/modes/simulado.js` (trava via `ehPremium`, mantendo bloqueado)
- Test: `test/simulado.test.mjs` ou `test/premium.test.mjs` (trava do simulado)

**Interfaces:**
- Consumes: `ehPremium`, `BENEFICIOS` (Task 1).

- [ ] **Step 1: Escrever teste** (Review Focus — simulado continua bloqueado) usando `ehPremium`:

```js
test('simulado continua Premium: bloqueado sem assinatura', () => {
  assert.equal(ehPremium(null), false);          // visitante/sem premium → bloqueado
  assert.equal(ehPremium({ ativo: true }), true); // premium → liberado
});
```

(Se `simulado.js` expõe um helper de bloqueio, testar esse helper; senão, este teste do predicado documenta a regra e o restante é verificado no navegador.)

- [ ] **Step 2: Rodar e ver passar** — `node --test test/premium.test.mjs`.
- [ ] **Step 3: Implementar:**
  - `ui/premium.js`: importar `BENEFICIOS` de `../engine/premium.js` (remover a const local); manter planos, checkout e verificação pós-pagamento.
  - `simulado.js`: substituir a checagem local `const ehPremium = (ctx) => !!(ctx.premium && ctx.premium.ativo)` por `import { ehPremium } from '../engine/premium.js'` e usar `ehPremium(ctx.premium)` nas travas (`:23`, `:37`) — comportamento **idêntico** (bloqueado sem premium).
  - `laterais.js`: atualizar o texto do bloco Premium à direita para citar **só simulados** (ex.: "Simulados do JLPT no formato do exame, com tempo e nota por seção, e Mon em dobro."). Manter a trava 🔒 dos simulados no menu à esquerda.
- [ ] **Step 4: Verificar** — `node --test test/` verde. **Navegador:** `#/premium` lista só Simulados + Mon em dobro; `#/simulados` deslogado/não-premium ainda leva a `#/premium`.
- [ ] **Step 5: Commit** — `git commit -m "feat(premium): premium passa a cobrir apenas simulados"`.

---

### Task 5: Doação discreta ao concluir uma unidade

**Files:**
- Create: `app/src/engine/doacao-fim.js` (função pura `mostrarDoacaoFim`)
- Modify: `app/src/modes/session.js` (`fim()`), para mostrar o botão quando a unidade é concluída
- Test: `test/doacao-fim.test.mjs`

**Interfaces:**
- Produces: `mostrarDoacaoFim({ stop, concluida, jaConcluida })` → `boolean`. Verdadeiro **só** quando `concluida && !jaConcluida && stop.tipo === 'desafio'` (unidade recém-concluída via Desafio do Dojo).

- [ ] **Step 1: Escrever os testes que falham** em `test/doacao-fim.test.mjs`:

```js
import { mostrarDoacaoFim } from '../app/src/engine/doacao-fim.js';

test('mostra só ao concluir a unidade (desafio) pela 1ª vez', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'desafio' }, concluida: true, jaConcluida: false }), true);
});
test('não mostra em lição comum', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'licao' }, concluida: true, jaConcluida: false }), false);
});
test('não mostra ao refazer unidade já concluída', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'desafio' }, concluida: true, jaConcluida: true }), false);
});
```

- [ ] **Step 2: Rodar e ver falhar** — `node --test test/doacao-fim.test.mjs` → FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `export function mostrarDoacaoFim({ stop, concluida, jaConcluida })` em `app/src/engine/doacao-fim.js` (uma expressão booleana).
- [ ] **Step 4: Rodar e ver passar** — `node --test test/doacao-fim.test.mjs` → PASS.
- [ ] **Step 5: Implementar na UI** — em `session.js` `fim()`, importar `mostrarDoacaoFim`; quando verdadeiro, incluir no HTML do resultado um botão **discreto** "♡ Apoiar o projeto" que abre a lateral de apoio (`abrirLateral('dir')` de `../ui/laterais.js`) — reaproveitando o fluxo de doação já existente, **sem** interromper o estudo (fica ao lado de "Voltar ao mapa").
- [ ] **Step 6: Verificar** — `node --test test/` verde. **Navegador:** concluir um Desafio e ver o botão discreto de apoio; numa lição comum ele não aparece.
- [ ] **Step 7: Commit** — `git commit -m "feat(doacao): apoio discreto ao concluir uma unidade"`.

---

## Verificação visual (final da etapa)

Rodar o dev-server (`node scripts/dev-server.mjs` ou o preview do projeto) e, no navegador, deslogado (não-Premium):
1. `#/progresso` mostra estatísticas completas, sem cadeado.
2. `#/treino` abre o treino (ou a mensagem de poucos erros), nunca `#/premium`.
3. `#/simulados` **continua** levando a `#/premium`.
4. `#/premium` lista só Simulados + Mon em dobro.
5. Concluir um Desafio do Dojo mostra o botão discreto de apoio; lição comum não.

## O que fica para as próximas etapas

- Etapa 2: novo design system/visual (mascote, barra de feedback, trilha vertical, modo escuro).
- O teste de nivelamento (Premium) entra na Etapa 4; a trava `ehPremium` já está pronta para reusar.
