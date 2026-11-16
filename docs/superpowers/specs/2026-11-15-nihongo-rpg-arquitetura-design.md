# Nihongo RPG — Arquitetura e Etapa 2 (Auth + Banco) — Design

**Data:** 2026-11-15
**Autor:** Eduardo (edu.franca13@gmail.com) + Claude
**Status:** Em revisão

---

## 1. Intenção e o porquê

Transformar o app estático de estudo de japonês num **site educacional em formato RPG**, acessível por qualquer pessoa (hospedado, com banco de dados), em que o usuário acompanha a jornada de um **samurai ou geisha** (escolha após o login) do iniciante ao **JLPT N1**, com **moedas, loja, inventário, personagem customizável, estatísticas** e **compras premium reais**. Sem login, o progresso não é salvo na nuvem (perde-se ao trocar de aparelho).

A base educacional atual é sólida e **não será reescrita** — ela ganha uma camada de contas, nuvem e gamificação.

### Critérios de sucesso
- Qualquer pessoa cria conta (Google ou e-mail/senha), faz login em qualquer aparelho e **reencontra seu progresso, moedas e inventário**.
- Moedas e itens **não podem ser forjados pelo navegador** (validação no servidor).
- Tudo roda em **planos gratuitos**; custo só aparece se houver escala grande.
- O **design e as funcionalidades educacionais atuais** continuam funcionando.

### Não-objetivos (agora)
- Multiplayer/ranking social, chat, notificações push.
- App nativo (segue PWA).
- Conteúdo N2–N1 completo (currículo cresce à parte; aqui é a plataforma).

### Anti-objetivos
- Moedas/itens manipuláveis pelo cliente.
- Liberar item premium só pelo retorno do checkout (sem webhook).
- Quebrar as lições/escrita/leitura que já funcionam.
- Custo recorrente obrigatório ou dependência paga onde há grátis.

---

## 2. Restrições
- **Gratuito** (Supabase free, Vercel free, Mercado Pago sem mensalidade).
- **Preservar o design atual** e a separação lógica-pura ↔ UI.
- **Sem build pesado:** continua JS puro (ES modules); dependências só via CDN/ESM quando inevitável (cliente do Supabase).
- **Isolamento por usuário** garantido no servidor (RLS).
- **Responsivo** (celular e desktop).
- Entrega **em etapas**, cada uma testável e isolada.

---

## 3. Approaches (como construir) — escolhido

| Opção | Resumo | Decisão |
|---|---|---|
| **Supabase + Vercel** ✅ | Supabase = Auth (Google + e-mail/senha + recuperação) + Postgres + RLS + Edge Functions; Vercel hospeda o estático e roda o webhook. | **Escolhido por Eduardo.** Dados relacionais (inventário, transações, estatísticas) e anti-trapaça (RLS + funções no servidor) ficam diretos; tudo grátis. |
| Firebase + Vercel | Auth + Firestore (NoSQL). | Descartado: funciona, mas o modelo relacional e o isolamento/anti-trapaça ficam menos naturais que Postgres+RLS. |
| Backend próprio (Node) | Servidor dedicado. | Descartado: mais custo e manutenção; Supabase já entrega auth, DB e funções prontos. |

Frontend: **mantém JS puro**; adiciona `@supabase/supabase-js` por ESM (sem bundler). O app segue estático na Vercel.

---

## 4. Arquitetura

```
Navegador (PWA estático, JS puro)
  ├─ app educacional atual (lições, escrita, leitura…)  [inalterado]
  ├─ cliente Supabase (ESM)  → Auth + leitura/escrita dos próprios dados (RLS)
  └─ chamadas a Edge Functions (ganho de moedas, compra) → regras no servidor
        │
Supabase (grátis)
  ├─ Auth: Google OAuth, e-mail/senha, recuperação
  ├─ Postgres + RLS (cada usuário só vê/edita o que é seu)
  └─ Edge Functions (service role): concede moedas e processa compras com segurança
        │
Vercel (grátis)
  ├─ hospeda o app/ estático
  └─ /api/webhook-mercadopago (valida pagamento no servidor e libera o item)
```

### Chaves e segurança
- A **anon key** do Supabase é pública (vai no front); quem protege os dados é a **RLS**, não a chave.
- A **service role key** (e o segredo do Mercado Pago) ficam **só** nas funções do servidor (Edge Functions / Vercel), nunca no front.

### Modelo de dados (inicial)
Reaproveita o formato de progresso atual guardando-o como **JSONB** (sem reescrever a lógica de SRS/paradas); o que é RPG entra em tabelas próprias.

- `profiles` — `id` (= usuário do Auth), `nome`, `personagem` ('samurai'|'geisha'), `criado_em`.
- `progress` — `user_id`, `estado` JSONB (o shape atual: `cards`, `paradas`, `settings`), `atualizado_em`.
- `wallet` — `user_id`, `saldo` int.
- `rewards` — `user_id`, `delta` int, `motivo`, `criado_em` (histórico de moedas).
- `items` — catálogo (id, nome, categoria, slot, `preco_moedas`, `preco_reais`?, `premium` bool). (Pode começar como JSON no app e virar tabela.)
- `inventory` — `user_id`, `item_id`, `adquirido_em`, `equipado` bool, `slot`.
- `transactions` — `user_id`, `provider`, `external_id` (único), `status`, `item_id`, `valor`, `criado_em` (pagamentos; evita duplicidade por `external_id`).

**RLS:** em todas as tabelas de usuário, `user_id = auth.uid()` para SELECT/INSERT/UPDATE. `items` é leitura pública. Ganho de moedas e compras **não** são INSERT direto do cliente — passam por **Edge Function** que valida (ex.: concluiu a parada X? então credita N moedas; compra: tem saldo? debita e adiciona item, atômico).

### Modo visitante (sem login)
- Proposta (minha): o visitante continua jogando com o progresso **local** (IndexedDB, como hoje), com um aviso "entre para salvar na nuvem". Ao **fazer login**, o progresso local é **migrado** para a conta (uma vez). Sem login, nada vai para o banco (perde-se entre aparelhos), como você pediu. *A confirmar: se preferir visitante 100% efêmero (sem nem o local), eu troco.*

---

## 5. Etapa 2 — Auth + Banco (o que esta etapa entrega)

1. **Projeto Supabase** criado (via Chrome, com você) + projeto Vercel ligado ao repo.
2. **Config** no front: `app/src/config.js` com `SUPABASE_URL` e `SUPABASE_ANON_KEY` (públicos).
3. **Cliente** `app/src/auth/supabase.js` (ESM) e **estado de sessão**.
4. **Telas de conta:** entrar/cadastrar com **Google**, **e-mail/senha**, e **recuperar senha**. Design no estilo atual (japonês, limpo).
5. **Tabelas** `profiles` e `progress` + **RLS** (migração SQL versionada em `supabase/`).
6. **Progresso na nuvem:** `storage.js` passa a ler/gravar em `progress` quando logado; **visitante** continua no IndexedDB; **migração** local→nuvem no primeiro login.
7. **Seleção samurai/geisha** no primeiro acesso (grava em `profiles.personagem`).
8. Deploy na **Vercel** e teste ponta a ponta (criar conta, logar em outra aba/aparelho, ver o progresso).

**Fora da Etapa 2** (próximas): moedas (E4), loja/inventário (E5), personagem visual (E6), Mercado Pago (E7), estatísticas (E8), menu lateral completo (junto de E6/E8).

### Testes da Etapa 2
- Lógica pura nova (ex.: merge de progresso local↔nuvem) em Node.
- RLS: um usuário não lê o progresso de outro (teste manual/SQL).
- Fluxo no navegador: cadastro, login Google, recuperação de senha, persistência entre sessões.

---

## 6. Roteiro geral (etapas)
1. Arquitetura (este doc). 2. **Auth + banco** (esta etapa). 3. Progresso por usuário (coberto na E2). 4. Moedas e recompensas. 5. Loja + inventário. 6. Personagem e equipamentos visuais (+ menu lateral). 7. Mercado Pago (webhook). 8. Estatísticas/painel. 9. Segurança, testes, otimização.

Cada etapa: design curto (quando necessário) → plano → implementação com teste → arquivos informados → só então a próxima.

---

## 7. Riscos
- **Configuração de OAuth/URLs** (Google + Supabase + Vercel) tem passos sensíveis — faço no Chrome com você, deixando senhas/códigos com você.
- **Anti-trapaça** depende de disciplina: nada de creditar moeda/itens no cliente; sempre Edge Function + RLS.
- **Migração do progresso local**: tratar conflito (local vs nuvem) com uma regra clara (manter o mais avançado por parada).
- **Custos**: free tiers bastam no começo; monitorar se escalar.

---

## 8. Decisões tomadas / a confirmar
- **Stack:** Supabase + Vercel (confirmado).
- **Execução:** posso usar o Chrome para criar/configurar (confirmado).
- **Progresso como JSONB** reaproveitando o shape atual (minha decisão, para não reescrever a lógica).
- **Visitante com progresso local + migração no login** (minha proposta; confirmar se prefere efêmero total).
