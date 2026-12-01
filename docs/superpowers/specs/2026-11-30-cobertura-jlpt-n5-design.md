# Cobertura completa do JLPT N5 — Design

**Data:** 2026-11-30
**Autor:** Eduardo + Claude
**Status:** aguardando aprovação

## Intenção (o porquê)

Hoje, terminar o nível N5 do jogo **não** deixa o jogador apto a prestar o JLPT N5.
O objetivo é que, ao concluir o N5 do app, o jogador consiga **ler com fluência
razoável qualquer frase de nível N5** — reconhecendo os kanji, conhecendo as
palavras e entendendo a gramática — e, portanto, esteja realmente apto ao exame.
Depois de provado no N5, o mesmo método se repete para N4 → N1.

## A realidade do JLPT (restrição honesta)

O JLPT **não publica** listas oficiais de vocabulário/kanji/gramática nem provas
antigas (parou em 2010). As provas são confidenciais e mudam todo ano. Logo:

- **Não existe** "o banco de frases do teste" para copiar.
- O que prepara de verdade é cobrir **100% do *syllabus* padrão** — a lista-consenso
  que escolas e livros (Genki, Minna no Nihongo) usam para montar as provas.
- Com todo o vocabulário, kanji e gramática do N5 no app, **qualquer frase N5 fica
  legível**. É isso que torna a meta atingível e verificável.

## Meta de cobertura (a lista-alvo)

Referência de consenso adotada: **JLPT Sensei** (a mais completa e citada), cruzada
com Genki I e Tae Kim para a gramática.

| Eixo | App hoje | Meta N5 | A adicionar |
|---|---|---|---|
| Vocabulário | ~457 | ~800 | ~350 |
| Kanji | 70 | ~103 | ~33 |
| Gramática (pontos explicados) | ~22 | ~84 | ~60 |
| Frases de exemplo | 175 | ≥ 1 por ponto de gramática + por palavra-chave | muitas |

## Goals / Non-goals

**Goals**
- Toda palavra da lista-padrão N5 aparece no app, com leitura e tradução.
- Todo kanji N5 é ensinado (com on'yomi/kun'yomi e traços em `strokes.json`).
- Todo ponto de gramática N5 tem uma lição com explicação (estilo Genki/Tofugu/Tae Kim)
  e pelo menos uma frase de exemplo usando só vocabulário/kanji já ensinados.
- Um **validador de cobertura** (`scripts/validate-cobertura-n5.mjs`) que falha se
  faltar qualquer item da lista-alvo. "N5 completo" = validador verde.

**Non-goals**
- Não recriamos o exame nem simulamos frases reais confidenciais.
- Não garantimos aprovação (depende do jogador); garantimos **cobertura do syllabus**.
- Não mexemos em N4–N1 nesta fase (vêm depois, mesmo método).
- Áudio/escuta já é coberto pela síntese de voz existente; não gravamos faixas.

## Espinha dorsal: lista de gramática N5 (~84 pontos)

Legenda: ✅ já no app · ➕ a adicionar · ↩ hoje está em N4 do app, mas é N5 padrão
(vou reavaliar/trazer para N5).

**Partículas**
- ✅ は (tópico) · ✅ です/だ · ✅ の (posse) · ✅ も · ✅ か (pergunta) · ✅ を
- ✅ で (lugar/meio) · ✅ と (e/com) · ✅ から〜まで · ✅ ね/よ
- ➕ が (sujeito) · ➕ へ (direção) · ➕ や (e, não-exaustivo) · ➕ に (tempo/alvo, sistematizar)
- ➕ より (comparação) · ➕ ほうが (preferência) · ➕ しか〜ない · ➕ だけ · ➕ ずつ
- ➕ の/んです (explicativo) · ➕ でしょう · ➕ くらい/ぐらい · ➕ ごろ

**Verbos**
- ✅ ます/ません · ✅ ました/ませんでした · ✅ たい · ✅ てください · ✅ ています
- ➕ ましょう/ましょうか · ➕ ませんか (convite) · ➕ てもいいです (permissão)
- ➕ てはいけません (proibição) · ➕ ないでください · ➕ てから · ➕ まえに · ➕ あとで
- ➕ ことができる/can · ➕ がほしい · ➕ 〜に行く/来る (ir fazer) · ➕ もう〜ました · ➕ まだ〜ていません

**Adjetivos**
- ✅ adj-い · ✅ adj-な · ➕ passado (かった/でした) · ➕ て-form/linking (くて/で)
- ➕ advérbio (く/に) · ➕ 〜くなる/になる (tornar-se)

**Existência / posição**
- ✅ あります/います · ➕ posição (うえ/した/なか/まえ/うしろ/となり…)

**Demonstrativos / interrogativos**
- ✅ これ/それ/あれ · ✅ ここ/そこ/あそこ · ➕ この/その/あの · ➕ どれ/どの/どこ
- ➕ interrogativos (なに/だれ/いつ/いくら/どう…) · ➕ なにか/だれか · ➕ なにも/だれも〜ない

**Números / contadores / tempo**
- ✅ números · ✅ tempo · ➕ contadores (まい/ほん/こ/にん/さい/かい) · ➕ relógio (じ/ふん)

**Comparação / gosto / misc**
- ➕ 〜のほうが〜より · ➕ 〜でいちばん · ➕ 〜がすき/きらい/じょうず/へた
- ➕ 〜という (chamado) · ➕ そして/それから/でも/しかし · ➕ te-form encadeando ações

↩ Reavaliar trazer p/ N5: とき, 〜なる, もう/まだ (hoje em N4).

> A lista final será fixada 1:1 contra JLPT Sensei no início do build (pode variar
> ±5 pontos conforme a fonte). O validador usa essa lista como fonte da verdade.

## Abordagens consideradas

1. **Reaproveitar e expandir as 22 unidades atuais, 1 ponto de gramática por lição,
   agrupadas por cenário (escolhida).** Mantém o mapa, a progressão e o pipeline de
   conteúdo (`conteudo/trilha/*.txt` → JSON). Adiciona ~18 unidades novas e engorda
   algumas existentes. Menor risco, zero retrabalho de engine.
2. Reescrever o N5 do zero alinhado ao Genki capítulo-a-capítulo. Mais coeso como
   livro, mas joga fora a estrutura de cenários/mapa e a curadoria já feita. Rejeitada.
3. Só adicionar os ~60 pontos de gramática sem fechar vocab/kanji. Rejeitada pelo
   próprio Eduardo (quer cobertura total).

## Como fica estruturado (abordagem 1)

- N5 cresce de **22 → ~38–40 unidades** (`dividir:` mantém lições de 5–7 itens).
- Cada ponto de gramática novo = uma lição com `gramatica:` + frases de exemplo que
  respeitam o kanji-gate (só kanji já ensinado; resto em kana).
- Kanji novos entram com on'yomi/kun'yomi e **traços adicionados a `strokes.json`**.
- Novas unidades registradas em `_ordem.txt` na posição certa (contiguidade de nível),
  regeneradas com `node scripts/gerar-modulos.mjs --substituir`.
- Cenários novos reutilizam as peças de `scenery.js` (vila/arrozal/etc.) — N5 continua
  no tema interior/rural.

## Verificação (o que torna "completo" mensurável)

- `scripts/validate-cobertura-n5.mjs`: lê a lista-alvo (vocab/kanji/gramática em
  `conteudo/metas/n5.json`) e o conteúdo gerado; **falha** listando o que falta.
- O validador de conteúdo atual (`scripts/validate-content.mjs`) continua valendo
  (kanji-gate, furigana, strokes, links de gramática, emojis seguros).
- `node --test test/` continua verde (cada unidade adiciona seus testes de "parada jogável").
- Revisão de japonês por humanos fica como etapa final (fora do meu alcance), como já combinado.

## O que fica para o jogador / humano revisar

- Naturalidade das frases e nuance de uso (professor/nativo).
- Ajustes de dificuldade percebida ao jogar.

## Fora de escopo desta fase

N4, N3, N2, N1 — mesmo método, depois do N5 aprovado e no ar.
