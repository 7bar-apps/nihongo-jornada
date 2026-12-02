# Plano B — Fechar o N5 (Implementação)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completar o tronco N5 da jornada acrescentando os módulos temáticos 6–10 e um módulo de consolidação de kanji (`kanji-n5`), como conteúdo JSON que passa pelo validador e pela suíte existentes.

**Architecture:** Conteúdo puro. Cada módulo é um arquivo `app/content/mod-<id>.json` no formato já usado (3 lições + vocab + frases + gramática), registrado em `app/content/curriculo.json`. O motor (`content.js`, `session-builder.js`, `journey.js`), as telas e o validador **não mudam** — os módulos N5 usam os tipos de exercício e o formato que já existem. O validador (`validate-content.mjs`) é a rede de segurança estrutural de cada módulo.

**Tech Stack:** JavaScript ES modules, `node --test` (sem dependências, sem `package.json`), JSON de conteúdo.

**Spec:** `docs/superpowers/specs/2026-11-12-curriculo-ate-n3-design.md` (§2, §3, §5). Este plano implementa a etapa 1 do faseamento (§9).

## Global Constraints

- Sem dependências de runtime; nada de `package.json` nem libs novas. (spec §8)
- Testes: `node --test test/` deve passar; validação: `node scripts/validate-content.mjs app/content` deve sair com código 0. (projeto)
- Regra de progressão: uma frase só pode declarar em `usa` vocabulário do próprio módulo ou de um pré-requisito na cadeia de `requer`. (validador; spec §3)
- Formato de módulo temático fixo: **exatamente 3 lições**, lição `i` com id `"<modulo>-<i>"`, todo vocab do módulo citado em alguma lição, cada `vocab.kana` dentro do silabário, cada `vocab.pt` não-vazio. (validador)
- Todo `id` de vocab/frase é **único em todo o conteúdo**; padrão de nomenclatura `a<n>-<palavra>` já em uso, e `kn5-<palavra>` para o módulo de kanji. (validador + convenção)
- Idioma das explicações e traduções: português. Offline preservado. (spec §1)
- **Correção do japonês não é verificada por teste** (decisão §13.4): o validador só garante consistência estrutural, não que o japonês esteja certo. O conteúdo é escrito com cuidado e corrigido pontualmente depois.

## Review Focus

Riscos que a spec implica e que nenhum teste de tarefa cobre — mais provável primeiro:

1. **Japonês incorreto** (palavra, leitura kana, ou frase agramatical): o validador não julga correção. *Mitigação (não-teste):* revisão humana pontual (§11); fora do alvo automatizável.
2. **Frase que usa gramática/vocabulário ainda não ensinado** mas sem declarar em `usa` (o validador só checa os ids listados em `usa`): autor pode escrever uma frase cujo template contém kanji/estrutura de nível acima. *Teste:* na Tarefa de cada módulo, a frase-âncora da gramática é conferida manualmente contra a cadeia de pré-requisitos; o validador cobre o que estiver em `usa`.
3. **App não carrega os módulos novos no navegador** (`loadBundle` faz `fetch` de cada `arquivo`): um nome de arquivo errado em `curriculo.json` quebra o carregamento sem falhar `node --test`. *Teste:* Tarefa 7 roda o validador (que também carrega todos os `arquivo` via `loadBundleFromDir`) e um smoke no navegador.
4. **Distratores insuficientes numa lição de kanji pequena** (`session-builder` precisa de ≥2 opções): um módulo com poucos itens do mesmo tipo pode gerar desafio inválido. *Teste:* Tarefa 6 inclui teste em `node --test` montando uma sessão de `kanji-n5` e exigindo que todo desafio tenha ≥2 opções.
5. **Desbloqueio do tronco** com o tronco mais longo (10 módulos): `journey.stopStatus`/`nextStop` devem liberar módulo a módulo. *Teste:* Tarefa 7 estende `test/journey.test.mjs` com o currículo real até `descrevendo`.

---

## Procedimento comum por módulo temático

As Tarefas 1–6 seguem este mesmo ciclo; cada tarefa só especifica o que **difere** (id, `requer`, cenário, ponto de gramática, itens obrigatórios, temas das lições). Onde a tarefa não fixa uma palavra, o implementador escolhe vocabulário coerente com o tema, respeitando as constraints.

- [ ] **P1. Registrar o módulo em `curriculo.json`**
  Acrescentar ao array `modulos` a entrada `{ "id", "titulo", "tema", "tipo": "tronco", "requer": "<anterior>", "cenario": "<cenário>", "arquivo": "mod-<id>.json" }`, na posição do tronco indicada pela tarefa.

- [ ] **P2. Criar `app/content/mod-<id>.json`**
  Estrutura: `{ "id", "gramatica": { "titulo", "explicacao_pt", "exemplos": [ids de frase] }, "licoes": [3× { "id": "<id>-<n>", "titulo", "vocab": [ids], "frases": [ids] }], "vocab": [...], "frases": [...] }`.
  - ~8 itens de vocab por lição (~24 no módulo); cada vocab `{ "id", "kanji"?, "kana", "romaji", "pt", "nivel", "aula"?, "tags", "emoji" }`.
  - Os **itens obrigatórios de gramática** da tarefa entram na Lição 1.
  - 1–3 frases com `{ "id", "template" (com `{0}`), "furigana", "resposta", "opcoes" (inclui a resposta), "pt", "romaji", "usa": [ids de vocab usados] }`; `usa` só com ids do módulo ou de pré-requisitos.

- [ ] **P3. Validar**
  Run: `node scripts/validate-content.mjs app/content`
  Expected: `OK — conteúdo válido em app/content` (código 0).

- [ ] **P4. Rodar a suíte**
  Run: `node --test test/`
  Expected: `fail 0`.

- [ ] **P5. Commit**
  ```bash
  git add app/content/mod-<id>.json app/content/curriculo.json
  git commit -m "feat(conteudo): módulo N5 <id>"
  ```

---

## Task 1: Módulo `coisas` (Coisas ao redor)

**Files:** Create `app/content/mod-coisas.json`; Modify `app/content/curriculo.json` (tronco, após `familia`).
**Interfaces:** Produces o módulo tronco `coisas`, `requer: "familia"`, consumido pela Tarefa 2 (`numeros` requer `coisas`).

Segue o Procedimento comum, com:
- **Gramática:** これ/それ/あれ (pronomes demonstrativos) e この/その/あの (adjetivos demonstrativos). `explicacao_pt` curta contrastando "isto/isso/aquilo" com a distância.
- **Itens obrigatórios (Lição 1):** vocab para これ/それ/あれ/この/その/あの (como itens de kana) e ao menos 5 objetos do cotidiano (ex.: 本, 鍵, 傘, 時計, 携帯) para apontar.
- **Frase-âncora:** `これは{0}です。` / `それは{0}ですか。` com `usa` citando um objeto do módulo.
- **Cenário:** `arrozal` (ou `mercado`; call do builder).
- **Temas das lições:** 1) demonstrativos + objetos; 2) objetos da casa; 3) objetos pessoais.

## Task 2: Módulo `numeros` (Números, idade e preço)

**Files:** Create `app/content/mod-numeros.json`; Modify `curriculo.json` (após `coisas`).
**Interfaces:** Produces tronco `numeros`, `requer: "coisas"`.

- **Gramática:** contagem básica, 〜歳 (idade) e 〜円です (preço). `explicacao_pt` sobre ler números e o padrão `[n]円です`.
- **Itens obrigatórios:** 一〜十 (1–10), 百, 千, 円, 歳 (como vocab com kana/romaji).
- **Frase-âncora:** `{0}円です。` e `{0}歳です。` com `usa` citando os números/contadores do módulo.
- **Cenário:** `mercado`.
- **Lições:** 1) 1–10; 2) dezenas/centenas + 円; 3) idade (歳) e combinações.

## Task 3: Módulo `rotina` (Rotina diária)

**Files:** Create `app/content/mod-rotina.json`; Modify `curriculo.json` (após `numeros`).
**Interfaces:** Produces tronco `rotina`, `requer: "numeros"`.

- **Gramática:** verbos na forma ます; partícula を (objeto); partícula に (hora) e へ (direção). *Ensinados como vocabulário e frases prontas* — a conjugação formal só chega no Plano N4-α; aqui os verbos entram como itens (ex.: 食べます, 飲みます, 行きます, 起きます, 寝ます) e em frases fixas.
- **Itens obrigatórios:** 5+ verbos cotidianos em ます, を, に, へ, e palavras de hora (時, 朝, 夜).
- **Frase-âncora:** `{0}を食べます。` e `七時に起きます。`(variando o número) com `usa` adequado.
- **Cenário:** `estrada`.
- **Lições:** 1) acordar/dormir + horas; 2) comer/beber + を; 3) ir/voltar + へ/に.

## Task 4: Módulo `lugares` (Lugares da cidade)

**Files:** Create `app/content/mod-lugares.json`; Modify `curriculo.json` (após `rotina`).
**Interfaces:** Produces tronco `lugares`, `requer: "rotina"`.

- **Gramática:** あります (coisas) / います (seres vivos); partícula に (local de existência) e で (local de ação). `explicacao_pt` sobre a diferença あります↔います.
- **Itens obrigatórios:** あります, います, 5+ lugares (駅, 店, 学校, 病院, 公園) e palavras de posição (上, 下, 中).
- **Frase-âncora:** `{0}に本があります。` / `公園に猫がいます。`
- **Cenário:** `cidade`.
- **Lições:** 1) あります/います; 2) lugares da cidade; 3) posições (上/下/中/となり).

## Task 5: Módulo `descrevendo` (Descrevendo)

**Files:** Create `app/content/mod-descrevendo.json`; Modify `curriculo.json` (após `lugares`).
**Interfaces:** Produces tronco `descrevendo`, `requer: "lugares"`. Último módulo temático do N5; pré-requisito de `kanji-n5` (Tarefa 6).

- **Gramática:** adjetivos い e な; negativa 〜くない / 〜じゃない. `explicacao_pt` sobre as duas classes e como negar.
- **Itens obrigatórios:** 4+ adjetivos い (大きい, 小さい, 高い, 安い), 3+ adjetivos な (きれい, 静か, 有名), e a forma negativa.
- **Frase-âncora:** `この{0}は大きいです。` e `ここは静かじゃないです。`
- **Cenário:** `cidade`.
- **Lições:** 1) adjetivos い; 2) adjetivos な; 3) negativas e combinação com objetos/lugares já vistos.

## Task 6: Módulo `kanji-n5` (Consolidação de kanji N5)

**Files:** Create `app/content/mod-kanji-n5.json`; Modify `curriculo.json` (após `descrevendo`); Create `test/kanji-n5-session.test.mjs`.
**Interfaces:** Consumes `indexContent`/`buildStopSession` (já existentes); Produces tronco `kanji-n5`, `requer: "descrevendo"`.

Módulo temático de kanji: vocab são **kanji isolados** com `{ "id": "kn5-<leitura>", "kanji", "kana", "romaji", "pt", "onyomi": [], "kunyomi": [], "nivel": "N5", "tags": ["kanji"], "emoji" }`. Sem frases, sem gramática obrigatória (pode ter `gramatica` curta sobre on'yomi/kun'yomi, sem `exemplos`). Ids novos — não reutilizar ids de vocab existentes.

- [ ] **Step 1 — Escrever o teste de sessão (falha primeiro)**
  Em `test/kanji-n5-session.test.mjs`: carregar `mod-kanji-n5.json` real, indexar com `indexContent`, montar `buildStopSession(c.stopItems(stop('kanji-n5-1',...)), estadoVazio, now)` e afirmar que **todo desafio gerado tem `opcoes.length >= 2`** e que há ao menos um desafio.
- [ ] **Step 2 — Rodar o teste e ver falhar**
  Run: `node --test test/kanji-n5-session.test.mjs`
  Expected: FAIL (arquivo `mod-kanji-n5.json` ainda não existe).
- [ ] **Step 3 — Criar `mod-kanji-n5.json`** com 3 lições × ~8 kanji frequentes do N5 ainda não ensinados como caractere isolado (ex.: 日, 月, 人, 山, 川, 木, 水, 火, 金, 土, 一…十, 大, 小, 中, 上, 下, 口, 目, 手, 力). Cada lição agrupa por tema (natureza / números / corpo-posição).
- [ ] **Step 4 — Registrar em `curriculo.json`** (tronco, `requer: "descrevendo"`, `cenario: "dojo"`, `arquivo: "mod-kanji-n5.json"`).
- [ ] **Step 5 — Rodar o teste e ver passar**
  Run: `node --test test/kanji-n5-session.test.mjs` → Expected: PASS.
- [ ] **Step 6 — Validar** `node scripts/validate-content.mjs app/content` → `OK`.
- [ ] **Step 7 — Suíte** `node --test test/` → `fail 0`.
- [ ] **Step 8 — Commit** `git add app/content/mod-kanji-n5.json app/content/curriculo.json test/kanji-n5-session.test.mjs && git commit -m "feat(conteudo): módulo kanji-n5 e teste de sessão"`.

## Task 7: Verificação do tronco N5 completo

**Files:** Modify `test/journey.test.mjs`.
**Interfaces:** Consumes `journey.stopStatus`, `journey.nextStop` (existentes) e o `curriculo.json` real.

- [ ] **Step 1 — Teste de desbloqueio em cadeia (falha primeiro)**
  Em `test/journey.test.mjs`, novo caso: a partir do `curriculo.json` real e de um estado com o Desafio de `familia` concluído, `stopStatus` marca a 1ª parada de `coisas` como `disponivel` e as de `numeros` como `bloqueada`; concluindo em cadeia até `descrevendo`, `nextStop` aponta para a 1ª parada de `kanji-n5`.
- [ ] **Step 2 — Rodar e ver falhar** (`node --test test/journey.test.mjs`) — FAIL enquanto os módulos não estão no currículo.
  *(Observação: se as Tarefas 1–6 já foram concluídas, este teste pode passar direto; nesse caso escreva-o para travar a ordem esperada do tronco e confirme que reflete `curriculo.json`.)*
- [ ] **Step 3 — Ajustar o teste** para ler o currículo real e refletir a ordem `…familia → coisas → numeros → rotina → lugares → descrevendo → kanji-n5`.
- [ ] **Step 4 — Rodar e ver passar** → PASS.
- [ ] **Step 5 — Smoke no navegador**
  Rodar `node scripts/dev-server.mjs`, abrir o app, confirmar que o mapa mostra as paradas novas, que a jornada sobe até `kanji-n5` e que uma sessão de `coisas` roda sem erro no console. (Verificação visual; spec §10 da jornada.)
- [ ] **Step 6 — Commit** `git add test/journey.test.mjs && git commit -m "test(jornada): desbloqueio do tronco N5 completo"`.

---

## Fora deste plano (deferido)

- **Ramos do N5** (`comidas`, `compras`, `esportes`, `viagens`, `clima`): embora a spec §9 cite "ramos previstos" no Plano B, eles são enriquecimento opcional e não fazem parte do tronco que "fecha o N5". Vão para um **Plano B-ramos** curto, mesmo formato (um módulo `ramo` por tarefa, com `requer` + `lado`). Confirmar com o autor se prefere incluí-los já aqui.
- Novos tipos de exercício, `kanji-ref.json` e modo de leitura: Planos N4-α em diante (spec §9).

## Self-review (feito)

- **Cobertura da spec:** §3.1 bloco N5 (módulos 6–10) → Tarefas 1–5; §3.2/§5 kanji dedicado → Tarefa 6; §9 etapa 1 → todas; desbloqueio do tronco (§ jornada) → Tarefa 7. Ramos "previstos" (§9) → deferidos explicitamente acima, com confirmação pendente.
- **Granularidade:** cada tarefa produz um módulo validável e commitável independentemente; passos têm resultado checável (comando + saída esperada).
- **Consistência de tipos:** nomes de arquivo (`mod-<id>.json`), ids de lição (`<id>-<n>`), campos de vocab/frase e a assinatura de `buildStopSession`/`stopItems` conferem com `content.js`, `session-builder.js` e o validador lidos.
- **Proporção:** o plano fixa decisões (estrutura, gramática, itens obrigatórios, testes) e deixa a escolha de vocabulário temático ao implementador — não transcreve o conteúdo.
