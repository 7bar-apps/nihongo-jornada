# Kana mais rico, leitura no hover e explicações melhores — Design

**Data:** 2026-11-13
**Autor:** Eduardo (edu.franca13@gmail.com) + Claude
**Status:** Em revisão
**Contexto:** Lote de melhorias pedidas após testar o app. Estende a jornada do samurai e as features recém-feitas (escrita de kanji, romaji no hover). São **três frentes** independentes; viram planos separados. Ordem sugerida: F2 (leitura) → F3 (explicações) → F1 (kana), por entregar valor visível mais rápido primeiro.

---

## Frente 1 — Kana menos árido: escrita + palavras desde o início

### Intenção
Aprender hiragana/katakana só reconhecendo letras é árido. Desde as primeiras lições o aluno deve **desenhar** os kana e **ler palavras reais** formadas apenas pelas sílabas já aprendidas.

### Decisões
- **Lições menores (de Eduardo):** o kana deixa de ter 3 blocos grandes e passa a ter **mais lições, ~uma linha de sílabas por lição** (vogais; K; S; T; …; depois dakuten e combinações). Assim as palavras surgem gradualmente.
- **Escrita de kana:** reusa o motor de escrita (write-canvas + stroke.js). O KanjiVG **tem os traços dos kana** (confirmado: あ=3, き=4, ア=2). `fetch-strokes` passa a baixar também os kana; cada lição de kana inclui desafios de **escrever** o caractere.
- **Palavras por lição:** cada lição ganha um punhado de **palavras** escritas só com os kana acumulados até ali (ex.: com あいうえお + か-linha → かお "rosto", あおい "azul"; mais adiante とうきょう "Tóquio"). As palavras entram no **ensino e nos testes** daquela lição em diante.
- As palavras de kana são itens de vocabulário normais (kana + pt + romaji + emoji), marcadas para pertencer à lição certa.

### O que muda
- `kana.json` ganha um campo de **ordem/linha** por sílaba que permita lições por linha (ou as lições passam a citar grupos mais finos, já existentes).
- `mod-hiragana.json` / `mod-katakana.json` passam a ter mais lições e uma lista de **palavras** por lição.
- O validador ganha uma regra: uma palavra de lição de kana só usa kana já ensinados até aquela lição (progressão dentro do silabário).
- `session-builder`/`content.js`: a sessão de uma lição de kana mistura caracteres (reconhecer + escrever) e as palavras da lição.

### Fora de escopo (desta frente)
- Kanji nas palavras de kana (as palavras de kana são 100% em kana).

---

## Frente 2 — Leitura: revelar no hover (modelo unificado)

### Intenção
Hoje o furigana aparece sempre (e pequeno) e o romaji vem entre parênteses. O aluno quer **ler sem muleta**, revelando a ajuda só quando precisa.

### Modelo unificado "revelar a leitura"
Passar o mouse (PC) / tocar (celular) sobre uma palavra japonesa revela **um nível mais simples**:
- Sobre **hiragana/katakana → mostra o romaji**.
- Sobre **palavra com kanji → mostra o furigana (leitura em hiragana), SEM romaji, em tamanho legível** (não o `<rt>` minúsculo de hoje).
- O **furigana deixa de aparecer de pronto** — fica no hover.
- **Depois de responder** um desafio, revela **tudo** (furigana + romaji + tradução) de uma vez.
- Nas **explicações de gramática**, o romaji também vira hover sobre a palavra (sem os parênteses "(desu)").

### Comportamento por tela
- **Enunciado de desafio (ex.: 音楽):** o kanji fica **um pouco maior**; hover no kanji → furigana (legível); hover nas **opções em hiragana** → romaji; ao responder, mostra furigana + romaji + tradução.
- **Card de ensino:** a palavra aparece sem furigana; hover revela a leitura (kana se for kanji; romaji se for kana); "espiar" (ao responder/tocar) mostra tudo.
- **Exemplos do card de gramática:** a frase aparece **sem** a linha de furigana; hover sobre as palavras com kanji mostra a leitura em tamanho decente; a tradução aparece ao tocar/numa segunda interação.

### Como funciona
- Um helper `leituraHint(texto, { kana, romaji })` decide o que revelar: se `texto` tem kanji (kana ≠ texto) → dica = kana (classe de furigana, fonte maior); senão → dica = romaji. Reaproveita a ideia do `romajiHint` atual, generalizada.
- O balão de furigana usa fonte maior que a do romaji (legibilidade).
- Liga-se ao interruptor global de romaji? **Proposta:** o interruptor de romaji passa a significar "mostrar a leitura de pronto" (comportamento antigo), e com ele desligado vale o modelo de revelar-no-hover. (A confirmar.)

### Observação
Isto **substitui** a Parte A (romaji no hover) recém-feita, ampliando-a: a Parte A fica como primeiro passo deste modelo mais completo.

---

## Frente 3 — Explicações de gramática claras (estilo Tofugu)

### Intenção
As explicações estão secas e curtas demais; o aluno fica perdido. Devem ser **mais completas, claras e didáticas**, no espírito do **Tofugu** (tom amigável, exemplos, o "porquê"), **sem copiar** texto de lá.

### O que muda
- Reescrever `gramatica.explicacao_pt` de **todos os módulos** existentes (apresentações, pessoas, família, profissões, e os N5 novos: coisas, números, rotina, lugares, descrevendo).
- Cada explicação passa a ter: a ideia central, **por que** se usa, a estrutura (A は B です), 2–3 exemplos curtos comentados, e os contrastes importantes (は vs が, これ/それ/あれ pela distância, humilde vs respeitoso…).
- O card de gramática pode ganhar **parágrafos/subtítulos** (hoje é um parágrafo só) e uma pequena tabela quando ajudar.
- Regra mantida: tudo condizente com o vocabulário/gramática já ensinados até a lição.

### Fora de escopo
- Reescrever a estrutura de dados além de permitir texto mais longo/estruturado (markdown simples ou blocos).

---

## Arquitetura (impacto geral)
Mantém separação lógica pura ↔ UI e zero dependências.

| Área | Mudança |
|---|---|
| `content/kana.json` | ordem por linha (p/ lições menores). |
| `content/mod-hiragana.json`, `mod-katakana.json` | mais lições + palavras por lição. |
| `content/strokes.json` + `scripts/fetch-strokes.mjs` | incluir traços dos kana. |
| `src/ui/ruby.js` | `leituraHint` (generaliza `romajiHint`). |
| `src/ui/grammar-card.js` | explicação estruturada; exemplos sem furigana fixo. |
| `src/modes/session.js` | enunciado maior; furigana no hover; revelar-tudo ao responder; escrita de kana. |
| `src/engine/session-builder.js` | `escrever` para itens de kana; palavras nas lições de kana. |
| `scripts/validate-content.mjs` | progressão de kana nas palavras; traços de kana. |
| `app/styles.css` | balão de furigana (maior); kanji do enunciado maior. |

## Faseamento (planos, nesta ordem)
1. **Plano Leitura (F2)** — modelo de revelar-no-hover, furigana no hover (legível), enunciado maior, revelar-tudo ao responder, romaji nas explicações.
2. **Plano Explicações (F3)** — reescrever as explicações de todos os módulos (conteúdo), card estruturado.
3. **Plano Kana-rico (F1)** — reestrutura das lições de kana (menores), traços de kana, escrita de kana, palavras por lição + validação.

Cada plano deixa o app utilizável e é implementado com TDD; você revisa o conteúdo (explicações; palavras de kana) por bloco.

## Riscos
- **Volume de conteúdo** (explicações de ~11 módulos + palavras de muitas lições de kana): revisão humana recomendada; o validador cobre a estrutura e a progressão, não a correção do japonês.
- **Modelo de hover em celular** (sem hover): toque revela; segundo toque/toque fora fecha (já resolvido na Parte A).
- **Reestrutura do kana** mexe em progresso salvo: ids de kana são preservados; lições novas recebem ids novos; progresso antigo de paradas que deixarem de existir é ignorado (comportamento atual).

## Decisões em aberto
1. O interruptor global de romaji passa a significar "mostrar leitura de pronto" (§F2)? (Proposta: sim.)
2. Quão fina a granularidade das lições de kana — uma por linha (≈15 lições de hiragana) ou agrupando algumas linhas (≈6–8 lições)? (Proposta: agrupar em ~8, para não encher o mapa; decido na F1 com você.)
