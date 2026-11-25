# Etapa 2 · Parte 4 — Samurai fixo (remover a escolha de personagem) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remover a tela de escolha de personagem e a geisha do fluxo: todo jogador passa a ser **samurai**, mantendo o avatar e a loja de equipamentos funcionando nele, **sem migrar dados** e sem quebrar o progresso de quem já jogou (inclusive quem havia escolhido geisha).

**Architecture:** `ctx.personagem` passa a ser a constante `'samurai'`. Some o guard que forçava `/personagem`, a rota e a tela `escolha-personagem.js`, e a leitura de perfil em `main.js` (o campo `personagem` do banco é ignorado). `samurai.js` mantém o desenho da geisha (dado inofensivo, coberto por teste) mas ninguém mais o pede. `auth-screen.js` deixa de oferecer "trocar". Avatar/loja/mapa seguem chamando `personagemSvg(ctx.personagem)` — agora sempre samurai. Rota desconhecida (ex.: `#/personagem` digitado) já cai no mapa pelo roteador.

**Tech Stack:** JavaScript puro (ES modules), `node:test` (sem DOM), PWA.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa2-design-system-design.md` (§3, §7.4).

## Global Constraints

- Sem build; JS puro; suíte verde (`node --test test/`, base 650).
- **Sem migração de dados:** não escrever no banco; o `personagem` salvo é ignorado a favor de samurai.
- **Preservar** progresso, moedas, inventário, equipamentos (continuam no samurai).
- Não mexer em loja/moedas/pagamentos além de fixar o avatar.
- Manter o desenho da geisha em `samurai.js` (coberto por `personagem.test.mjs`); só o **fluxo de escolha** sai.

## Review Focus

- **Novo usuário logado** não é mais levado à tela de escolha; vai direto ao mapa. → Task 1 (código: guard removido) + navegador.
- **Usuário que havia escolhido geisha** passa a ver o samurai, sem crash e sem migração. → Task 1 (ctx.personagem constante) + navegador.
- **`#/personagem` digitado na mão** cai no mapa (rota removida; fallback do roteador). → Task 1 (navegador).
- **Avatar e loja** continuam renderizando o samurai e os equipamentos. → Task 1/2 (navegador).
- **`auth-screen`** não mostra mais um link "trocar" quebrado. → Task 1 (navegador).

---

### Task 1: Fixar o samurai e remover a escolha

**Files:**
- Modify: `app/src/main.js`
- Delete: `app/src/ui/escolha-personagem.js`
- Delete: `app/src/auth/profile.js` (só tinha `carregarPerfil`/`definirPersonagem`, agora sem chamadores)
- Modify: `app/src/ui/auth-screen.js`
- Test: regressão (`node --test test/`, incl. `personagem.test.mjs` que mantém a geisha) + navegador

**Interfaces:** `ctx.personagem` é sempre `'samurai'`; nada mais lê `ctx.perfilPronto`.

- [ ] **Step 1: main.js** — `ctx.personagem: 'samurai'` (constante). Remover: o campo/uso de `ctx.perfilPronto`; o guard em `render()` que redireciona para `/personagem`; a rota `/personagem`; em `onSession`, a importação/uso de `carregarPerfil` e o set de `ctx.personagem`/`perfilPronto`; o redirect `if (location.hash === '#/personagem' …)`. No `else` (deslogado), **não** zerar o personagem (segue `'samurai'`). Manter todo o resto (carteira, loja, inventário, tema, recompensa pendente).
- [ ] **Step 2: Apagar** `app/src/ui/escolha-personagem.js` e `app/src/auth/profile.js`.
- [ ] **Step 3: auth-screen.js** — remover o import/uso que aponta para a escolha: a linha do personagem vira `<dt>Personagem</dt><dd>Samurai</dd>` (sem link "trocar", sem `#/personagem`). Manter o avatar (`personagemSvg(ctx.personagem, …)`).
- [ ] **Step 4: Verificar** — `node --test test/` verde (a geisha continua desenhável, então `personagem.test.mjs` passa; nenhuma importação órfã de `profile.js`/`escolha-personagem.js`). Conferir com `grep` que nada mais importa esses dois arquivos nem `carregarPerfil`/`definirPersonagem`/`perfilPronto`. **Navegador:** deslogado, o mapa mostra o avatar samurai; `#/personagem` cai no mapa; a conta (`#/entrar`) não mostra link "trocar".
- [ ] **Step 5: Commit** — `git commit -m "feat(personagem): samurai fixo; remove a tela de escolha"`.

---

### Task 2: Limpeza de CSS da escolha

**Files:**
- Modify: `app/styles.css`

- [ ] **Step 1: Remover** as regras agora órfãs da tela de escolha: `.escolha`, `.escolha-grade`, `.escolha-card`, `.escolha-svg` (e variações `:hover/:focus`). Confirmar com `grep` que nenhuma outra tela usa essas classes.
- [ ] **Step 2: Verificar** — `node --test test/` verde. **Navegador:** sem regressão visual no mapa/conta/loja.
- [ ] **Step 3: Commit** — `git commit -m "chore(css): remove estilos órfãos da escolha de personagem"`.

---

## Verificação visual (fim da parte)

No navegador: deslogado, o mapa e a lateral mostram o samurai; a loja/inventário vestem o samurai; `#/entrar` mostra "Personagem: Samurai" sem link de troca; `#/personagem` redireciona ao mapa; nada quebra e o progresso/moedas seguem.

## Próxima parte

P5 — trilha vertical (reescrita do mapa como coluna única, preservando o desbloqueio de journey.js).
