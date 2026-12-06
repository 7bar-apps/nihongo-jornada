# Treinos paralelos por lição — no app principal (main)

**Desenho · 2026-12-05 · autor: Eduardo + Claude**

## Intenção (o porquê)
Treinar **só vocabulário** e **só escrita**, por lição, de forma **repetível** e
**fora do caminho principal** — no app real (`main`, publicado na Vercel).
Hoje o `main` embute escrita + vocabulário **dentro** da sessão misturada de cada
lição; não há como treinar **apenas um** desses, repetidamente, sem refazer a
lição inteira nem mexer na progressão.

## Metas
- No painel de **cada lição** (no mapa) aparecem dois botões opcionais:
  **✍️ Escrita** e **📝 Vocabulário**.
- Cada um abre um treino **isolado e repetível**, montado com os itens **daquela
  lição**.
- Reaproveita os motores reais do `main`: escrita com **ordem de traço**
  (`renderWrite`/`stroke.js`) e os **renderizadores de desafio** da sessão.
- **Não afeta progressão/desbloqueio** (nunca chama `recordStop`).
- Funciona offline e no build publicado da Vercel.

## Não-metas
- Nenhuma parada nova / bolinha lateral no mapa (mapa continua limpo).
- Sem fase de gramática nem de ensino nos treinos (é prática, não aula).
- Sem moedas/recompensa, sem mudança de nível, sem convite de doação no treino.
- Não altera a prática misturada que já existe dentro da lição.

## Anti-metas (seria falha mesmo "funcionando")
- Reimplementar os renderizadores de desafio (duplicação e divergência do visual
  real da lição).
- Um treino que, silenciosamente, conclua ou desbloqueie uma lição.
- Botão aparecendo sem dado: Vocabulário numa lição de kana puro sem palavras, ou
  Escrita numa lição sem dados de traço.

## Restrições globais
- JS puro (ES modules), roteador por hash, **sem build**, sem `package.json`.
  Testes: `node --test test/*.test.mjs`.
- Service worker é **network-first**; `service-worker-core.test.mjs` exige que
  todo caminho do `CORE` exista em `app/`. Ao mexer na casca, bumpar `CACHE`.
- Lógica pura em `engine/` (testável); DOM em `modes/` e `ui/`.

## Abordagens consideradas
- **A (escolhida): botões no painel da lição.** Mapa limpo; por lição; treino
  repetível que não mexe na progressão.
- B: re-ligar as bolinhas laterais no mapa. Recusada: devolve a poluição visual
  que foi removida de propósito; prende a prática ao mapa.
- C: dojô central. Recusada: distante do "em cada lição".

Dentro de A, duas formas de implementar:
- **(i) escolhida — estender o `mountSession`** com um modo "treino" (parada
  virtual), reaproveitando TODOS os renderizadores; builders restritos puros; tela
  de resultado própria, sem progressão.
- (ii) extrair os renderizadores para um módulo compartilhado. Recusada **agora**:
  refatoração grande e arriscada de um arquivo de 742 linhas, sem ganho visível ao
  usuário.

## Como fica (decisões)

### 1. Rotas (`app/src/main.js`)
- `#/treino/vocab/:stopId` → `mountSession(c, { stopId, treino: 'vocab' }, d)`
- `#/treino/escrita/:stopId` → `mountSession(c, { stopId, treino: 'escrita' }, d)`
- A rota `/treino` (treino dos erros) continua intacta; os padrões são
  regex de match exato, então não colidem.
- `render()` passa a tratar `/treino/` como tela `sessao` (papel de parede).

### 2. `mountSession` (cirúrgico, `app/src/modes/session.js`)
- Novo parâmetro `treino` (`'vocab'` | `'escrita'` | ausente).
- Quando presente:
  - usa a **parada real** da lição (para itens e título), mas em modo treino;
  - **pula** `gramatica()` e a fase de ensino → vai direto a `praticar()`;
  - `praticar()` monta com o **builder restrito**:
    - vocab → `buildVocabDrill(itens, progress, { strokes })`
    - escrita → `buildEscritaDrill(itens, strokes, {})`
  - `fim()` desvia para `fimTreino()`: **sem** `recordStop`, `registrarSessao`,
    nível, moedas ou doação. Tela: título "Treino de escrita/vocabulário",
    "X de N", botões **"Treinar de novo"** (remonta o treino) e **"Voltar ao
    mapa"**.
- **SRS:** durante o treino, `registrar()` continua chamando `recordResult`
  (atualiza o SRS do item) — igual à lição. Isso **ajuda a memória** e **não é
  progressão**. A escrita já grava "acertou" ao concluir, exatamente como hoje
  dentro da lição. Progressão (`recordStop`) **nunca** é tocada.
- Título do treino: `"${modulo.titulo} · Lição ${indice+1} · Escrita/Vocabulário"`.

### 3. Builders restritos (`app/src/engine/session-builder.js`, puros, TDD)
- `buildVocabDrill(itens, state, { length = 12, rng = Math.random })`
  - base: `itens.novos` + `itens.palavras` (módulos de kana guardam as palavras
    aqui, não em `novos`) + `itens.revisao`, só **palavras** (tem `pt`, não é kana).
  - tipos permitidos: `jp-pt`, `pt-jp`, `reading`, `flash`, `digitar`, `pares`
    (sem `escrever`). Reaproveita `mcqChallenge`/`flashChallenge`/
    `digitarChallenge`/`paresChallenge`.
  - ordena por SRS; corta em `length`.
- `buildEscritaDrill(itens, strokes, { rng = Math.random })`
  - base: `itens.novos` (+ `itens.palavras` nos módulos de kana).
  - só itens **com dados de traço**; `escreverChallenge` (kana) ou
    `escreverPalavraChallenge` (palavras). Um por item.
- Ambos retornam `[]` quando não há material (tela de treino trata isso).

### 4. Disponibilidade (`app/src/ui/map.js`, pura, TDD)
- `treinoOpcoes(stop, status, itens, strokes)` → `{ vocab, escrita }`:
  - `false/false` se `status === 'bloqueada'` ou `stop.tipo !== 'licao'`.
  - `vocab`: existe palavra (item com `pt`) em `novos`/`palavras`.
  - `escrita`: existe glifo (char/kanji) com dados em `strokes`.

### 5. Painel (`map.js`, `abrirPainel`)
- Depois do botão principal, bloco `.painel-treinos` com os botões disponíveis:
  `<a class="btn secundario" href="#/treino/escrita/${id}">✍️ Escrita</a>` e
  `<a class="btn secundario" href="#/treino/vocab/${id}">📝 Vocabulário</a>`.
  Só em `tipo === 'licao'` e não bloqueada.

### 6. Guarda de rota
- Os botões só aparecem para lição não bloqueada (via `treinoOpcoes`), então o
  acesso normal já é filtrado. Para **não acoplar** `stopStatus` ao `mountSession`,
  a rota em si **não** checa bloqueio: entrar direto na URL de um treino roda a
  prática com os itens daquela lição (inofensivo).
- Parada inexistente, ou sem material para o tipo pedido → mensagem curta +
  "Voltar ao mapa", seguindo o padrão de "parada não encontrada" já existente.

### 7. Service worker + CSS
- **Nenhum arquivo novo** (tudo em arquivos já no `CORE`). Bumpa `CACHE`
  `nihongo-v52` → `v53` para limpar cache antigo no activate.
- `styles.css`: pequeno ajuste `.painel-treinos` (espaçamento dos botões). Já está
  no `CORE`.

## O que fica para quem implementa
- Texto/rótulos exatos, ordem dos botões, CSS fino.
- Nomes e asserções dos testes virão no plano.

## Foco de revisão (entradas que os testes precisam cobrir)
1. Lição sem palavras (kana inicial) → botão Vocabulário some; rota de vocab nessa
   parada → "nada para treinar" + voltar.
2. Lição sem dados de traço → botão Escrita some; rota de escrita → vazio tratado.
3. Parada `desafio` e parada bloqueada → sem botões (via `treinoOpcoes`).
4. "Treinar de novo" remonta re-sorteado.
5. Treino **nunca** chama `recordStop` (progressão intacta); vocab/escrita gravam
   SRS via `recordResult`.

## Integração / publicação
- Branch a partir de `origin/main`; ao concluir, merge/PR para `main` → a Vercel
  publica em **nihongo-jornada.vercel.app** no próximo deploy.
