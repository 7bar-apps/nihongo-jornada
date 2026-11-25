# Etapa 2 · Parte 1 — Design tokens, tipografia e modo escuro — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar ao app a nova paleta flat (clara + escura), as fontes Nunito + Noto Sans JP e um controle de tema (auto/claro/escuro) aplicado sem "flash", sem mudar comportamento de lição nem conteúdo.

**Architecture:** O `styles.css` já usa tokens CSS (`--bg`, `--brand`, …) e já tem um bloco `@media (prefers-color-scheme: dark)`. Trocamos os **valores** dos tokens para a nova paleta e adicionamos override por `data-tema` no `<html>`. Uma função pura `resolverTema` decide claro/escuro a partir da preferência salva + `prefers-color-scheme`. Um script mínimo inline no `index.html` aplica o tema antes do boot assíncrono (lê um espelho em `localStorage`), evitando flash. As fontes entram por Google Fonts com fallback de sistema.

**Tech Stack:** JavaScript puro (ES modules, sem build), CSS custom properties, `node:test` (sem DOM), PWA na Vercel.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa2-design-system-design.md` (§2, §5, §7.3, §8, §8b).

## Global Constraints

- **Sem build; JS puro; PWA; Vercel; mobile-first; offline.**
- **Suíte verde:** `node --test test/` (base atual: 633 testes).
- **Preservar progresso:** novos campos de settings entram com default seguro; estados antigos sem eles não quebram (o boot em `main.js` já faz `{ ...emptyProgress().settings, ...(progress.settings||{}) }`).
- **Fontes com fallback de sistema** (`display=swap`); app legível mesmo sem rede.
- **Não** mexer em conteúdo, fluxo de lição, mascotes ou mapa (outras partes).
- **Acessibilidade:** contraste AA em claro e escuro.

## Paleta (valores exatos)

Claro: `--bg:#FBF7F0` · `--card:#FFFFFF` · `--fg:#2B2B32` · `--muted:#6B6B76` · `--brand:#3FB36B` · `--brand-dark:#2E9A55` · `--brand-ink:#FFFFFF` · `--ok:#3FB36B` · `--err:#E5706B` · `--err-dark:#C85450` · `--azul:#3C8DD6` · `--amarelo:#F2C14E` · `--laranja:#EC8A3C` · `--indigo:#3B4C9E` · `--line:#E7E0D4` · `--radius:18px`.

Escuro: `--bg:#1E1F24` · `--card:#2A2C33` · `--fg:#ECECEC` · `--muted:#A0A0AC` · `--line:#3A3C44` (demais iguais, ajustando `--brand` se o contraste exigir).

## Review Focus

- **Aparelho em modo escuro abre o app:** renderiza escuro **sem flash claro** (tema aplicado antes do boot). → Task 3 (script pré-paint) + `resolverTema` (Task 1).
- **Progresso antigo sem `settings.tema`/`settings.som`:** assume `auto`/`false`, sem quebrar. → Task 1 (teste de `emptyProgress` + resolver com `undefined`).
- **Texto japonês:** usa Noto Sans JP (kanji legível) e o latino usa Nunito; offline (fontes falham) continua legível por fallback. → Task 2 (verificação no navegador).
- **Alternar tema em Ajustes:** persiste e aplica na hora (sem recarregar). → Task 3.
- **Contraste do botão principal e do texto** em claro e escuro. → Task 2 (verificação no navegador).

---

### Task 1: Resolver de tema e defaults de settings (puro, TDD)

**Files:**
- Create: `app/src/engine/tema.js`
- Modify: `app/src/progress.js` (`emptyProgress`)
- Test: `test/tema.test.mjs`; `test/progress.test.mjs` (ou existente de settings)

**Interfaces:**
- Produces: `resolverTema(setting, prefersDark)` → `'claro' | 'escuro'`. `setting` ∈ `{'auto','claro','escuro'}`; `'auto'` segue `prefersDark` (boolean). Valor desconhecido/undefined trata como `'auto'`.
- `emptyProgress().settings` passa a incluir `tema: 'auto'` e `som: false` (além de `romaji: true`).

- [ ] **Step 1: Escrever os testes que falham** em `test/tema.test.mjs`:

```js
import { resolverTema } from '../app/src/engine/tema.js';
test('auto segue o sistema', () => {
  assert.equal(resolverTema('auto', true), 'escuro');
  assert.equal(resolverTema('auto', false), 'claro');
});
test('claro/escuro forçam', () => {
  assert.equal(resolverTema('claro', true), 'claro');
  assert.equal(resolverTema('escuro', false), 'escuro');
});
test('valor desconhecido/undefined = auto', () => {
  assert.equal(resolverTema(undefined, true), 'escuro');
  assert.equal(resolverTema('xyz', false), 'claro');
});
```

E em `test/progress.test.mjs` (ou um novo bloco): `emptyProgress().settings.tema === 'auto'` e `=== false` para `som`.

- [ ] **Step 2: Rodar e ver falhar** — `node --test test/tema.test.mjs` → FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `resolverTema` em `app/src/engine/tema.js` e acrescentar `tema:'auto', som:false` em `emptyProgress().settings`.
- [ ] **Step 4: Rodar e ver passar** — `node --test test/tema.test.mjs test/progress.test.mjs` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(tema): resolver puro de tema + defaults de settings"`.

---

### Task 2: Fontes e paleta nova (visual)

**Files:**
- Modify: `app/index.html` (link de fontes, `theme-color`)
- Modify: `app/styles.css` (`:root`, bloco dark, stack de fonte, remover regras órfãs da Etapa 1)

**Interfaces:** nenhuma (apenas CSS/HTML).

- [ ] **Step 1: Fontes** — em `index.html`, adicionar `<link>` de preconnect + Google Fonts `Nunito` (400,600,700,800,900) e `Noto+Sans+JP` (400,500,700) com `display=swap`. Atualizar `<meta name="theme-color">` para `#3FB36B`.
- [ ] **Step 2: Stack de fonte** — em `styles.css`, `body { font-family: 'Nunito', 'Noto Sans JP', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }` (latino em Nunito, japonês cai para Noto por fallback de glifo).
- [ ] **Step 3: Tokens** — substituir os valores de `:root` e do bloco `@media (prefers-color-scheme: dark)` pela **Paleta** acima (mantendo os **nomes** dos tokens para não tocar milhares de usos; acrescentar `--brand-dark`, `--err-dark`, `--azul`, `--amarelo`, `--laranja`, `--indigo`). Remover as regras órfãs `.stat-premium`, `.stat-premium.bloqueado …`, `.bloqueio` (minor diferido da Etapa 1).
- [ ] **Step 4: Verificar** — `node --test test/` verde (CSS não quebra testes). **Navegador:** abrir o app no claro e com o SO no escuro; conferir fundo off-white, botões verdes, texto legível, kanji em Noto Sans JP (ex.: `#/progresso`), e contraste AA nos dois temas.
- [ ] **Step 5: Commit** — `git commit -m "feat(tema): nova paleta flat e fontes Nunito + Noto Sans JP"`.

---

### Task 3: Aplicar tema antes do boot + controle em Ajustes

**Files:**
- Modify: `app/index.html` (script inline pré-paint)
- Modify: `app/styles.css` (overrides `:root[data-tema="escuro"]` / `[data-tema="claro"]`)
- Modify: `app/src/ui/settings.js` (seletor de tema + switch de som)
- Modify: `app/src/main.js` (aplicar `data-tema` no boot e ao mudar; espelhar em `localStorage`)
- Test: coberto por Task 1 (`resolverTema`) + verificação no navegador

**Interfaces:**
- Consome `resolverTema` (Task 1).
- Convenção: `localStorage['nihongo-tema']` guarda a **preferência** (`auto|claro|escuro`); `<html data-tema="claro|escuro">` guarda o **resolvido**.

- [ ] **Step 1: Pré-paint** — em `index.html`, antes do `styles.css` (ou no `<head>`), script inline mínimo: lê `localStorage['nihongo-tema']` (default `auto`), calcula claro/escuro com `matchMedia('(prefers-color-scheme: dark)')` e seta `document.documentElement.dataset.tema`. (Mesma regra de `resolverTema`, inline por ser antes dos módulos.)
- [ ] **Step 2: Overrides CSS** — em `styles.css`, duplicar os tokens escuros sob `:root[data-tema="escuro"]` e os claros sob `:root[data-tema="claro"]`, para a escolha manual vencer o `prefers-color-scheme`.
- [ ] **Step 3: Ajustes** — em `settings.js`, adicionar um seletor de tema (auto/claro/escuro) e um switch de som, lendo/gravando `progress.settings.tema`/`.som` (via `deps.ctx.save()`), e ao mudar o tema: atualizar `localStorage['nihongo-tema']` e `document.documentElement.dataset.tema` (usando `resolverTema`).
- [ ] **Step 4: Boot** — em `main.js`, após carregar o progresso, aplicar `data-tema` a partir de `progress.settings.tema` (e manter o espelho do `localStorage` em dia), para a conta na nuvem mandar no tema também.
- [ ] **Step 5: Verificar** — `node --test test/` verde. **Navegador:** com SO no escuro, recarregar e confirmar que **não há flash claro**; em Ajustes, trocar auto→claro→escuro aplica na hora e persiste ao recarregar; desligar som fica salvo.
- [ ] **Step 6: Commit** — `git commit -m "feat(tema): seletor de tema e som em Ajustes, aplicado antes do boot"`.

---

## Verificação visual (fim da parte)

No navegador (dev-server), claro e escuro:
1. Paleta nova aplicada (fundo off-white/escuro, botões verdes).
2. Japonês em Noto Sans JP, português em Nunito; legível offline (fallback).
3. Modo escuro sem flash ao abrir; seletor em Ajustes aplica e persiste.
4. Contraste AA em ambos.

## Próximas partes da Etapa 2

P2 componentes da lição + fluxo escolher→Verificar + barra de feedback · P3 mascotes + frases · P4 remover escolha de personagem (samurai fixo) · P5 trilha vertical.
