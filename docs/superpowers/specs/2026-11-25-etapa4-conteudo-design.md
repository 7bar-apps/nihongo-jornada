# Etapa 4 — Conteúdo N3–N1 (fundação + amostra) e teste de nivelamento — Design

Data: 2026-11-25 · Pedido de: Eduardo · Parte da reformulação (ver `2026-11-25-reformulacao-nihongo-n5-n1-design.md` §6, §9, §13b)

---

## 1. Intenção e porquê

Preparar o curso para crescer até o **N1** sem comprometer a **qualidade do japonês**
— que é o maior risco do projeto. Em vez de gerar centenas de lições de uma vez
(risco alto de leitura on/kun errada e frase não natural), esta etapa entrega a
**fundação** para o conteúdo N3–N1 e uma **amostra validada**, e deixa o volume para
um trabalho **incremental** (rascunhos gerados, revisados por amostragem).

## 2. Decisões tomadas com o Eduardo

- **Fonte:** partir de **listas JLPT abertas e curadas** (vocabulário e kanji por
  nível) e **gerar frases/textos passando pela validação** (trava de kanji, leituras).
- **Escopo desta etapa:** **fundação + amostra validada** — estrutura
  Nível→Unidade→Lição estendida a N3–N1, pipeline de conteúdo, validação reforçada,
  **teste de nivelamento**, e **uma unidade-modelo de N3** revisada e jogável. O
  volume de N3–N1 vem depois, incremental.
- **Teste de nivelamento é Premium** (decisão anterior), semeia SRS do conteúdo
  pulado (§13b) e o estudo normal segue grátis.
- **Textos de leitura** naturais com furigana (isentos da trava); frases/palavras
  seguem a trava.

## 3. Metas

- **Estrutura N3–N1:** módulos (= unidades) com `nivel` N3/N2/N1 entram no currículo
  pelo mesmo mecanismo das unidades atuais (fontes compactas → `gerar-modulos`),
  encadeados após o N4; a trilha vertical já os exibe.
- **Pipeline de conteúdo estendido:** a fonte compacta passa a declarar **kanji com
  leitura (on/kun) e significado**, e os novos exercícios **`montar`** e **`leitura`**;
  um utilitário scaffolda uma unidade a partir de uma **lista de palavras** (ingestão
  das listas JLPT curadas).
- **Validação reforçada** (`validate-content`): kanji com leitura/significado e
  traços; estrutura de `montar` (blocos não vazios) e `leitura` (resposta entre as
  opções); a trava de kanji nas palavras/frases; textos de leitura isentos.
- **Teste de nivelamento** (Premium): amostra o nível, estima a posição e **marca
  unidades como concluídas** (+ semeia SRS), liberando o avanço.
- **Uma unidade-modelo de N3** (compacta → gerada → validada), jogável no app, com
  vocabulário/kanji N3, um ponto de gramática, e exercícios `montar`/`leitura`.

## 4. Não-metas

- **Mass-gerar** o conteúdo completo de N3, N2 e N1 (fica incremental, pós-etapa).
- Simulados N3–N1 (Etapa 5).
- Mudar o modelo de negócio, o visual ou o fluxo de lição (Etapas 1–3).

## 5. Anti-metas

- Leitura on/kun incorreta, kanji fora da lista do nível, ou frase/texto não natural
  passando sem validação/revisão.
- Conteúdo malformado (bloco vazio, resposta fora das opções) aceito em silêncio.
- Pipeline que exija editar JSON gigante à mão (segue fonte compacta + gerador).

## 6. Fonte e geração (estratégia)

- **Listas curadas:** vocabulário e kanji por nível vêm de listas JLPT abertas,
  curadas num formato simples (um item por linha). Para a amostra, curo à mão uma
  unidade de N3 a partir de listas N3 conhecidas; o utilitário de scaffold aceita uma
  lista maior depois.
- **Frases/textos:** rascunhos gerados (por mim, quando o Eduardo pedir mais
  conteúdo), **sempre** passando pela validação automática + revisão por amostragem.
  Nada entra sem validar.
- **Formato:** a fonte compacta (`conteudo/trilha/<id>.txt`) ganha blocos para kanji
  (`漢字|on|kun|significado|traços?`), `montar` e `leitura`. `gerar-modulos`/
  `fonte-modulo` passam a emiti-los no `mod-<id>.json`.

## 7. Teste de nivelamento (comportamento)

- Rota `/nivelamento` (Premium). O aluno escolhe o nível-alvo; o app monta um
  questionário curto amostrando o conteúdo do nível (reusa o motor de sessão/simulado).
- Pela pontuação, estima até onde o aluno domina e **marca as unidades até ali como
  concluídas** (`recordStop` com aprovação) e **semeia cards de SRS** (caixa inicial)
  do vocabulário/kanji pulado — para a revisão espaçada e as estatísticas não ficarem
  com buracos (§13b).
- É um atalho opcional; o caminho normal segue grátis e intacto.

## 8. Abordagens consideradas

- **A — Estender o pipeline atual + amostra (escolhida).** Reusa fonte compacta,
  gerador e validador; adiciona kanji/montar/leitura e o nivelamento. Baixo risco,
  consistente. O volume é incremental.
- **B — Mass-gerar N3–N1 agora.** Entrega volume, mas risco alto de japonês incorreto
  e revisão inviável. Descartada.
- **C — Banco de dados/CMS externo.** Fora de escopo (sem build, offline-first).

## 9. Constraints

- Sem build; JS puro; offline; suíte verde (`node --test test/`, base 476); validador
  verde; catálogo de moedas regenerado quando o conteúdo muda.
- **Qualidade do japonês é o risco central:** toda frase/texto novo passa pela
  validação automática **e** por revisão humana por amostragem antes de virar volume.
- Preservar progresso, ids e desbloqueio; teste de nivelamento é Premium.

## 10b. Resoluções da revisão (decisões do builder — conferir)

1. **Fonte compacta é a fonte da verdade.** `fonte-modulo` passa a **parsear e
   emitir** blocos de `kanji` (`漢字|on|kun|significado|traços?`), `montar` e
   `leitura`; a amostra da Etapa 3 (hoje só no `mod-n5-01-saudacoes.json`) é
   **retroportada** para `conteudo/trilha/n5-01-saudacoes.txt`, e um **teste de
   snapshot** garante que regenerar reproduz o JSON (ids inclusive; esquema de id
   determinístico para montar/leitura). Nada de "merge": regenerar é autoritativo.
2. **Nivelamento NÃO reusa `montarSimulado`.** Como `FORMATO` só tem N5/N4 (N3–N1 é
   Etapa 5) e `ateNivel` é hardcoded, o teste de nivelamento usa um **amostrador
   leve** próprio sobre `content.stopItems`/`session-builder` (pura, testável), sem
   depender do formato de simulado. Isso mantém a fronteira com a Etapa 5.
3. **Primitiva de "concluir unidades".** Nova função pura
   `marcarConcluidas(state, stopIds)` que marca `concluida` nas paradas dadas
   (sem a trava `pct>=80 && cobriuTudo`), e o nivelamento itera sobre `listStops`
   até o ponto estimado, marcando **todas** as lições **e** os `-desafio` até ali —
   senão `stopStatus` não libera o próximo nível.
4. **Semear SRS.** Nova função pura `semearCards(state, itemIds, box, now)` que cria
   cards numa caixa inicial (decisão: **box 2**, com `dueAt` escalonado no futuro
   para **não** inundar a fila de revisão), cobrindo todo o vocab+kanji das unidades
   puladas. Resolve os buracos em revisão/estatísticas sem flood.
5. **Validador para N3+.** `validate-content` é estendido: a trava de kanji no N3 é
   **por progressão** (nunca usar kanji antes de ensinado) + lista mínima
   `kanji-alvo` para a unidade-modelo; a regra do link de gramática deixa de exigir
   a URL do Tofugu e passa a aceitar **qualquer URL válida** para N3+ (Tofugu segue
   para N5/N4). Estrutura de `montar` (blocos não vazios) e `leitura` (resposta nas
   opções) validada (resolve o minor da Etapa 3).
6. **Carregamento lazy fica para depois.** O refactor de carregamento por nível
   (§13b) só compensa quando o **volume** cresce; como esta sub-etapa é fundação +
   amostra, **mantemos o carregamento atual** e deixamos o lazy para quando o
   conteúdo N3–N1 de verdade entrar. Reduz muito o tamanho da Etapa 4.

## 10. Fica a cargo do builder

- Divisão em partes testáveis (sugestão: formato+gerador de kanji/montar/leitura →
  validação reforçada → teste de nivelamento → unidade-modelo de N3).
- A curadoria exata da unidade-modelo de N3 (palavras, kanji, gramática, frases,
  texto) e os critérios finos de validação.
- O utilitário de scaffold a partir de lista de palavras.
- Como o nivelamento estima a posição a partir da pontuação.
