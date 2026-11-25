# Etapa 2 — Novo design system, mascotes e trilha — Design

Data: 2026-11-25 · Pedido de: Eduardo · Parte de: `2026-11-25-reformulacao-nihongo-n5-n1-design.md` (§8, §12 Etapa 2)

---

## 1. Intenção e porquê

Abandonar o visual pseudo-3D e dar ao app uma **identidade flat/cartoon própria**,
clara e divertida, no espírito do Duolingo mas sem seus assets. O estudo já é
gratuito (Etapa 1); agora o app precisa **parecer** leve e acolhedor: fundo claro,
cores vivas para ação, cantos arredondados, feedback caloroso e um **elenco de
mascotes** que acompanha o aluno. Tudo mantendo JavaScript puro, sem build, e
sem quebrar progresso, loja ou testes.

## 2. Metas

- **Design system em tokens CSS**: cores (claro + escuro), tipografia, raios,
  sombras, espaçamentos — um único lugar para o tema.
- **Modo escuro opcional**, por `prefers-color-scheme` + alternância nos Ajustes
  (persistida no progresso).
- **Tipografia**: Nunito (PT) + Noto Sans JP (japonês/furigana), via Google Fonts,
  com fallback de sistema.
- **Elenco de mascotes** (animais samurai, flat): Neko (gato), Shiba (cão) e
  Kaeru (sapo) de início, cada um com 4 expressões (feliz, comemorando, triste,
  pensativo). Eles se **revezam por lição** e dão feedback com **frases curtas de
  incentivo** (acerto, erro, fim de lição, sequência). Estrutura pronta para
  **adicionar mais** mascotes depois.
- **Componentes da lição**: opções em cartões arredondados com **borda inferior
  grossa que afunda ao toque**; botão **Verificar** grande e fixo no rodapé; **barra
  de feedback** que desliza de baixo (verde no acerto, vermelho suave no erro) com a
  resposta e explicação curta; **barra de progresso** no topo; animações leves e
  **sons opcionais** de acerto/erro.
- **Trilha mais vertical e flat** (ver §6, decisão de abordagem).
- **Remover a escolha de personagem**: o avatar do jogador passa a ser **sempre o
  samurai** (sai a geisha e a tela de escolha). Loja, equipamentos, moedas e
  inventário **permanecem** funcionando no samurai.
- **Paleta aprovada** (clara): fundo `#FBF7F0`; acerto/principal `#3FB36B` (sombra
  `#2E9A55`); erro `#E5706B` (sombra `#C85450`); azul `#3C8DD6`; amarelo `#F2C14E`;
  laranja `#EC8A3C`; índigo samurai `#3B4C9E`; tinta `#2B2B32`.

## 3. Não-metas

- **Novos tipos de exercício** (arrastar blocos, leitura) — são da Etapa 3.
- **Mudar o conteúdo** das lições (palavras, kanji, gramática) — Etapa 4.
- **Migrar framework** — segue JS puro (Caminho A).
- **Mexer em loja/moedas/pagamentos/doações** além de trocar o avatar para samurai
  fixo.
- **Mexer nos simulados** (Premium) a não ser repaginar visualmente.

## 4. Anti-metas (seria fracasso mesmo "funcionando")

- Perder progresso, moedas ou inventário de quem já joga.
- Mascote que atrapalha ou atrasa o estudo (precisa ser leve, rápido, pulável).
- Contraste ruim ou ilegível no modo escuro, ou kanji/furigana apertados.
- App mais pesado/lento no celular, ou que quebra offline por causa das fontes.
- Texto de incentivo repetitivo ou fora de tom.

## 5. Decisões tomadas com o Eduardo

- **Elenco de mascotes rotativo** (Neko, Shiba, Kaeru), grátis, com expressões e
  frases de incentivo; separado do avatar do jogador; pronto para crescer.
- **Samurai fixo**: remover a tela de escolha e a geisha; manter avatar + loja.
- **Paleta, modo escuro, fontes e a tela de lição** do mockup — aprovados.

## 6. Abordagens consideradas (trilha/mapa)

O mapa atual (`ui/map.js`, `engine/map-layout.js`, `ui/scenery.js`) é um **campo 2D
elaborado**: trilha com curvas, ramos laterais, cenários por tema e portais por
nível. Repaginar isso é a parte mais pesada da Etapa 2.

- **A — Repaginar flat, mantendo o motor do mapa (recomendada).** Mantemos
  `map-layout.js`/`journey.js` e deixamos o fluxo **predominantemente vertical**
  (coluna central), achatando o visual: nós redondos grandes e flat, cores da nova
  paleta, cenário simplificado (sem pseudo-3D), ramos laterais discretos. Baixo
  risco, preserva a riqueza samurai e todo o comportamento de desbloqueio.
- **B — Reescrever como trilha vertical pura estilo Duolingo.** Coluna única,
  nós empilhados, sem campo/cenário. Mais fiel ao pedido original, porém reescreve
  o layout, descarta o cenário e arrisca regressões no desbloqueio. Maior custo.
- **C — Só trocar cores no mapa atual.** Barato, mas continua "pseudo-mapa", não
  entrega a sensação de trilha vertical limpa.

**Recomendei A** (baixo risco), mas o **Eduardo escolheu B** (§8c): trilha vertical
pura. O plano trata a reescrita do mapa como a parte mais pesada e a entrega por
último, preservando o desbloqueio de `journey.js`.

Para o **CSS** em si: refatorar o `styles.css` atual para tokens e componentes
novos **no lugar** (não reescrever do zero), removendo as regras órfãs da Etapa 1
(`.stat-premium`, `.bloqueio`).

## 7. Comportamento (detalhes)

### 7.1 Mascotes
- Dado puro: lista de mascotes, cada um com id, nome e as 4 expressões (SVG inline).
- **Seleção estável por lição**: função pura `mascoteDaParada(stopId)` → sempre o
  mesmo mascote para a mesma parada; revezando entre paradas.
- **Banco de frases** puro por situação (`acerto`, `erro`, `fimBom`, `fimFraco`,
  `streak`), sorteado; testável. Tom brincalhão, PT-BR.
- Aparece no **ensino**, na **barra de feedback** e na **tela de fim**; nunca
  bloqueia nem adia a interação (é decorativo + texto).

### 7.2 Barra de feedback
- Ao responder, desliza de baixo: verde (acerto) ou vermelho suave (erro), com o
  mascote da lição (expressão conforme o resultado), a **resposta correta** e uma
  **explicação curta**; botão "Continuar". Substitui o fluxo de revelação atual.

### 7.3 Modo escuro
- Tokens redefinidos sob `@media (prefers-color-scheme: dark)` e sob um atributo
  `data-tema` no `<html>`/`<body>`. Ajuste em Ajustes: `auto` (padrão) / `claro` /
  `escuro`, salvo em `progress.settings.tema`.

### 7.4 Remoção do personagem
- `main.js`: remover o guard que força `/personagem`; assumir `personagem =
  'samurai'` por padrão. Rota e tela `escolha-personagem.js` saem.
- Avatar (`samurai.js`) renderiza sempre o samurai; laterais/loja/perfil seguem.
- Progresso/perfil de quem já escolheu geisha: passa a exibir samurai (decisão do
  builder: sem migração de dados; o campo `personagem` é ignorado a favor de samurai).

### 7.5 Sons opcionais
- Dois sons curtos (acerto/erro), silenciáveis em Ajustes (`progress.settings.som`).
  Decisão do builder: WebAudio sintetizado (sem arquivos) para não pesar/offline.

## 8. Constraints

- **Sem build; JS puro (ES modules); PWA; Vercel; mobile-first; offline.**
- **Fontes Google** com `display=swap` e fallback de sistema; o app deve renderizar
  bem mesmo se as fontes não carregarem (offline).
- **Testes `node --test` e validador** continuam passando; lógica nova (mascote,
  frases, tema, som) em **funções puras testáveis**.
- **Preservar progresso**, moedas, inventário, hiragana/katakana.
- **Acessibilidade**: contraste AA em claro e escuro; `prefers-reduced-motion`
  desliga animações; mascote é decorativo (`aria-hidden`), com texto equivalente.

## 8b. Resoluções da revisão (decisões do builder — conferir)

Revisão do design levantou 5 pontos; dois são do Eduardo (§8c), três decido aqui:

- **Modo escuro não re-tematiza as ilustrações (escopo contido).** O tema escuro
  cobre **fundos, chrome, menus, Ajustes e a tela de lição** (tokens CSS). As
  ilustrações em SVG com cores fixas — avatar samurai (`samurai.js`), cenário
  (`scenery.js`) e os mascotes — **mantêm suas próprias cores**, apoiadas sobre
  fundos/painéis já tematizados, garantindo contraste. Re-colorir todo o sistema de
  ilustração para o escuro fica fora da Etapa 2 (evita estourar o escopo).
- **A "explicação curta" da barra de feedback vem dos campos existentes** (leitura
  em kana/romaji + tradução `pt`), exatamente o que `reveladoHtml` já compõe hoje.
  **Nada de texto novo por item** (conteúdo é congelado até a Etapa 4).
- **Defaults:** sons **desligados** por padrão (`settings.som = false`), para não
  atrapalhar; **tema aplicado antes do boot assíncrono** via um espelho síncrono do
  tema em `localStorage` (evita o "flash" claro↔escuro ao abrir), além de salvo em
  `progress.settings.tema`.

## 8c. Decisões tomadas com o Eduardo (revisão)

1. **Trilha vertical pura (abordagem B).** Reescrevemos a jornada como **coluna
   única** estilo Duolingo: nós empilhados verticalmente, agrupados por Nível →
   Unidade, sem o campo 2D/cenário atual. Implica reescrever `map.js` e
   `map-layout.js` e aposentar `scenery.js`; **preservar o comportamento de
   desbloqueio** de `journey.js` é requisito (os ids de parada e as regras de
   `stopStatus`/`nextStop` continuam valendo). As práticas **laterais** (escrita,
   palavras) viram nós auxiliares **presos ao seu nó principal** na coluna (não
   mais ramos curvos). Os **portais/rótulos de nível** viram cabeçalhos de seção.
2. **Fluxo "escolher → Verificar → barra de feedback" (estilo Duolingo).** Nas
   questões de escolha (`mcq`, `fill`): tocar uma opção apenas **seleciona** (não
   corrige); o botão **Verificar** (fixo no rodapé) corrige; então a **barra de
   feedback** desliza com resultado, resposta e explicação, e **Continuar** avança.
   `pares`, `flash`, `escrever` e `escrever-palavra` mantêm sua interação própria,
   mas o resultado passa pela **mesma barra de feedback + Continuar** (sem
   autoavanço por timeout). Reescreve `telaEscolha` e ajusta o bloco de teclado em
   `main.js` (Enter: 1º seleciona/foca, 2º verifica, 3º continua).

**Nota de tamanho:** com B + novo fluxo, a Etapa 2 ficou grande. O **plano** vai
dividi-la em partes testáveis e entregáveis (tokens+tema → componentes+fluxo da
lição → mascotes+frases → remoção do personagem → trilha vertical), mostrando o
antes/depois ao fim de cada parte.

## 8d. Refinamentos da trilha (Parte 5, decididos com o Eduardo)

- **Trilha 100% limpa, sem cabeçalhos** de nível nem de unidade: coluna vertical
  em zig-zag, nós com estado (concluída / atual / bloqueada) e o **Desafio do Dojo**
  fechando cada unidade. O nome do nível/unidade/lição aparece **no painel ao tocar
  um nó** (reusa `stopPanelModel`), não como faixa.
- **Sem práticas laterais na trilha:** as paradas laterais `escrita` e `palavras`
  deixam de existir (`journey.js` para de gerá-las). O conteúdo delas é
  **incorporado na própria lição**: o construtor de sessão é **reforçado** para
  garantir escrita e exercícios de palavras dentro de cada lição. Os caminhos mortos
  de `soEscrever`/`palavras` saem de `session.js`.
- Preservar o **desbloqueio** de `journey.js` (ordem, `requer`, Desafio conclui a
  unidade) e o progresso por id de parada das lições/desafios.

## 9. Fica a cargo do builder

- Desenho final dos SVGs dos mascotes e das 4 expressões de cada um.
- Redação do banco de frases de incentivo (PT-BR, tom brincalhão).
- Tokens exatos de espaçamento/raio/sombra e mapeamento das classes atuais.
- Grau de simplificação do cenário do mapa na abordagem A.
- Síntese dos sons (WebAudio) e volume padrão.
- Como dividir a Etapa 2 em partes testáveis (sugestão: tokens+tema → componentes
  da lição+feedback → mascotes+frases → remoção do personagem → mapa flat).
