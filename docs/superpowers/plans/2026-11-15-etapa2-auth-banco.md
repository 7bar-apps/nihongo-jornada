# Etapa 2 — Auth + Banco (Supabase) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development ou superpowers:executing-plans para implementar tarefa a tarefa. Passos com checkbox (`- [ ]`).

**Goal:** Dar contas ao app — login com Google e e-mail/senha (com recuperação), e progresso salvo por usuário na nuvem (Supabase), mantendo o visitante jogando no local e migrando ao logar. Preservar todo o app educacional atual.

**Architecture:** Frontend JS puro + cliente Supabase via ESM (sem build). Supabase cuida de Auth + Postgres + RLS. `storage.js` passa a ter um "backend de nuvem" quando logado e o IndexedDB atual quando visitante. Deploy estático na Vercel.

**Tech Stack:** JS ES modules, `@supabase/supabase-js@2` (ESM/CDN), Supabase (Auth + Postgres + RLS), Vercel, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-15-nihongo-rpg-arquitetura-design.md` (§5 Etapa 2).

## Global Constraints
- Sem build; dependências só via ESM/CDN (supabase-js). `node --test test/` passa.
- **Segurança:** só a `SUPABASE_URL` e a `anon key` vão ao front; `service role` e segredos nunca no cliente. A RLS protege os dados.
- Preservar o app educacional atual (lições, escrita, leitura) sem regressão.
- Responsivo; estilo visual japonês atual nas telas de conta.
- Visitante: progresso local (IndexedDB) + migração local→nuvem no primeiro login.

## Review Focus
1. **Usuário A não pode ler/alterar dados do usuário B** (RLS). *Teste:* Tarefa 2 (SQL/manual) + revisão das policies.
2. **Conflito local vs nuvem** ao logar (progresso em ambos): regra determinística (manter o mais avançado por parada; união dos cards por maior box/menor due). *Teste:* Tarefa 5 (lógica pura, TDD).
3. **Estado sem login** não quebra o app (sessão nula): tudo funciona como visitante. *Teste:* Tarefa 4/5 (guardas de sessão) + navegador.
4. **Recuperação de senha e OAuth com URLs certas** (redirect) — senão o login falha em produção. *Teste:* Tarefa 7 (verificação no navegador, produção).
5. **Perda de progresso na migração** (sobrescrever sem merge): nunca apagar o que já existe na nuvem sem aplicar o merge. *Teste:* Tarefa 5.

---

## Tarefa 1: Projeto Supabase + Vercel (navegador, com o autor)
**Files:** Create `app/src/config.js`.
- [ ] **Passo 1:** No Chrome, criar o projeto no **Supabase** (nome, região, senha do banco — a senha fica com o autor). Anotar `Project URL` e `anon public key`.
- [ ] **Passo 2:** Criar/ligar o projeto na **Vercel** ao repositório do app (ou preparar deploy manual do `app/`).
- [ ] **Passo 3:** Gravar `app/src/config.js` com `export const SUPABASE_URL` e `SUPABASE_ANON_KEY` (públicos). Nada de chaves secretas aqui.
- [ ] **Passo 4:** Commit — `chore(auth): config pública do Supabase`.

## Tarefa 2: Esquema do banco + RLS
**Files:** Create `supabase/schema.sql`.
**Interfaces:** Tabelas `profiles(id, nome, personagem, criado_em)` e `progress(user_id, estado jsonb, atualizado_em)`.
- [ ] **Passo 1:** Escrever `supabase/schema.sql`: tabelas acima; **RLS habilitada**; policies `select/insert/update` com `auth.uid() = id` (profiles) e `auth.uid() = user_id` (progress); trigger que cria `profiles` + `progress` vazio ao surgir um usuário (ou feito no app no primeiro login).
- [ ] **Passo 2:** Rodar o SQL no editor do Supabase (navegador).
- [ ] **Passo 3:** Verificar RLS: como usuário logado, `select` só retorna a própria linha (teste no SQL/REST do painel).
- [ ] **Passo 4:** Commit — `feat(auth): schema profiles/progress com RLS`.

## Tarefa 3: Cliente Supabase + estado de sessão
**Files:** Create `app/src/auth/supabase.js`, `app/src/auth/session.js`.
**Interfaces:** `getSupabase()` (singleton do cliente); `session.js` expõe `onSession(cb)`, `currentUser()`, `signInGoogle()`, `signInEmail()`, `signUpEmail()`, `resetPassword()`, `signOut()`.
- [ ] **Passo 1:** `supabase.js` importa `createClient` de `https://esm.sh/@supabase/supabase-js@2` e usa a config.
- [ ] **Passo 2:** `session.js` com os wrappers acima e um observador de mudança de sessão (`onAuthStateChange`).
- [ ] **Passo 3:** Smoke no navegador: cliente carrega sem erro no console.
- [ ] **Passo 4:** Commit — `feat(auth): cliente supabase e estado de sessão`.

## Tarefa 4: Telas de conta (entrar, cadastrar, recuperar)
**Files:** Create `app/src/ui/auth-screen.js`; Modify `app/src/main.js`, `app/src/router.js`, `app/styles.css`.
**Interfaces:** Rotas `#/entrar`, `#/cadastrar`, `#/recuperar`; botão de conta no topo do mapa.
- [ ] **Passo 1:** `auth-screen.js` (estilo atual): **Entrar com Google**, formulário **e-mail/senha**, link **esqueci a senha** e **cadastrar**. Mensagens de erro claras em PT.
- [ ] **Passo 2:** Integrar no roteador e um indicador de "entrar/sair" no topo.
- [ ] **Passo 3:** Verificação no navegador: abrir as telas, validar campos; (login real é testado na Tarefa 7, após deploy e OAuth configurado).
- [ ] **Passo 4:** Commit — `feat(auth): telas de entrar/cadastrar/recuperar`.

## Tarefa 5: Progresso na nuvem + visitante + migração (lógica pura com TDD)
**Files:** Create `app/src/engine/merge-progress.js`; Modify `app/src/storage.js`, `app/src/main.js`; Test `test/merge-progress.test.mjs`.
**Interfaces:** `mergeProgress(local, nuvem) -> estado` (puro). `storage.js`: `loadProgress()` e `saveProgress()` usam a nuvem quando há sessão, IndexedDB quando visitante.
- [ ] **Passo 1 (TDD):** teste de `mergeProgress`: por parada mantém o maior `melhorPct`/`concluida`; por card mantém o maior `box` (e menor `dueAt`); settings da nuvem prevalecem; entradas só-local entram.
- [ ] **Passo 2:** Rodar e ver falhar.
- [ ] **Passo 3:** Implementar `mergeProgress` e ligar em `storage.js` (ler/gravar `progress.estado` no Supabase quando logado; debounce no save).
- [ ] **Passo 4:** No primeiro login, migrar: `mergeProgress(local, nuvem)` → grava na nuvem → segue usando a nuvem.
- [ ] **Passo 5:** Rodar e ver passar; `node --test test/` → `fail 0`.
- [ ] **Passo 6:** Commit — `feat(auth): progresso na nuvem com merge local↔nuvem`.

## Tarefa 6: Seleção samurai/geisha
**Files:** Create `app/src/ui/escolha-personagem.js`; Modify `app/src/main.js`, `app/src/ui/samurai.js` (ou novo `personagem.js`).
- [ ] **Passo 1:** No primeiro acesso logado sem `personagem`, mostrar a escolha **samurai/geisha**; gravar em `profiles.personagem`.
- [ ] **Passo 2:** O boneco do mapa passa a refletir a escolha (por ora, duas variantes do SVG atual).
- [ ] **Passo 3:** Verificação no navegador.
- [ ] **Passo 4:** Commit — `feat(auth): escolha samurai/geisha no perfil`.

## Tarefa 7: Deploy e teste ponta a ponta
**Files:** Create `vercel.json` (se necessário) e, se preciso, `app/_redirects`/config de SPA.
- [ ] **Passo 1:** Configurar no Supabase o **provedor Google** (OAuth) e as **Redirect URLs** (local + domínio Vercel) — no navegador, com o autor; segredos ficam no painel.
- [ ] **Passo 2:** Deploy na Vercel (publica `app/`).
- [ ] **Passo 3:** Teste ponta a ponta: cadastrar com e-mail, recuperar senha, login com Google, logar em outra aba/aparelho e **reencontrar o progresso**; visitante joga e, ao logar, o progresso local migra.
- [ ] **Passo 4:** `node --test test/` → `fail 0`. Commit — `chore(auth): deploy e config de produção`.

---

## Self-review (feito)
- **Cobertura (Etapa 2 da spec):** projetos (T1), schema+RLS (T2), cliente/sessão (T3), telas (T4), progresso nuvem+visitante+migração (T5), personagem (T6), deploy+OAuth+E2E (T7).
- **Granularidade:** cada tarefa commita sozinha; a lógica pura (merge) tem TDD; o resto tem verificação no navegador/SQL.
- **Consistência:** `session.js` (T3) é consumido por telas (T4), storage (T5) e personagem (T6); `mergeProgress` (T5) usado na migração.
- **Proporção:** fixa interfaces, tabelas e regras; deixa o visual exato das telas e os campos finos ao implementador.
- **Nota:** T1, T2 e T7 têm passos no **navegador** (Supabase/Vercel) — faço no Chrome com você; senhas e códigos de verificação ficam com você.
