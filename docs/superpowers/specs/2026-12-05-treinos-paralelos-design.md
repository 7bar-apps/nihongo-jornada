# Treinos paralelos por lição — vocabulário e escrita

Data: 2026-12-05

## Intenção e porquê

Hoje cada parada da jornada roda uma **sessão misturada** (vocabulário +
kana + frases, com ensino e card de gramática). O usuário sente falta de
poder treinar, de forma isolada e sob demanda, **só o vocabulário** de uma
lição e **só a escrita dos kanji/kana**. São revisões avulsas: servem para
praticar quando se quer, sem atrapalhar a progressão.

Por isso, "treinos paralelos" = prática opcional, **fora do caminho
principal**, acessível por lição. Não desbloqueiam nada e não mudam a nota
da parada.

## Objetivos

- A partir de qualquer lição **desbloqueada**, iniciar um treino só de
  vocabulário ou só de escrita daquela lição.
- Treino de vocabulário reaproveita o motor de desafios atual, mas restrito
  ao vocabulário da lição (sem frases, sem kana, sem ensino nem gramática).
- Treino de escrita: tela com canvas onde o caractere/palavra aparece
  **esmaecido ao fundo** como guia e o usuário desenha por cima, com
  autoavaliação.
- Funcionar offline (PWA), como o resto do app.

## Não-objetivos

- Validação automática de traços ou ordem de pincelada.
- Base de dados de ordem de traços (KanjiVG e similares).
- Novos nós/ramos no mapa.
- Treinos no **Desafio** (ele já é a revisão misturada do módulo).

## Anti-objetivos (o que seria fracasso mesmo "funcionando")

- Um treino que altere a progressão, a nota da parada ou o desbloqueio.
- Poluir o SRS com um sinal que não corresponde à habilidade treinada
  (escrever ≠ reconhecer).
- Deixar o mapa mais cheio/confuso.

## Restrições

- Stack atual: JS vanilla (ESM), roteador por hash, sem dependências,
  service worker para offline. Manter esse estilo e a separação
  "lógica pura × DOM".
- Não há dado de ordem de traços; o guia de escrita será o próprio glifo
  renderizado em opacidade baixa pela fonte do sistema.
- Itens de vocabulário podem ter só kana (estrangeirismos, ex.: アニメ);
  módulos de kana têm `char`/`romaji` e nenhum `pt`/`kanji`.

## Abordagens consideradas

1. **Nós paralelos no mapa** — fiéis a "lições paralelas", mas dobram/
   triplicam os pontos e poluem o zigue-zague. Descartado.
2. **Dojo (central de treino)** — tela única listando lições vistas.
   Separa bem treino de progressão, mas é mais tela e mais navegação para
   algo que o usuário quer "à mão" na lição. Descartado por ora.
3. **Botões no painel da lição** (ESCOLHIDA) — ao tocar numa lição, o
   painel ganha "✍️ Escrita" e "📝 Vocabulário". Mapa intacto, treino a um
   toque, encaixa no fluxo que já existe.

Para o **guia de escrita**, a única alternativa real a "glifo esmaecido"
seria traçados reais (KanjiVG): exigiria ~2000 SVGs e quebraria o offline.
Descartada; glifo esmaecido resolve agora e pode evoluir depois.

Para o **motor do treino de vocabulário**: função pura nova e enxuta
(`buildVocabDrill`) em vez de sobrecarregar `buildStopSession` com flags —
mantém `session-builder` legível e permite teste direto.

## Decisões de implementação (como construir)

### Disponibilidade
- Botões só em paradas com `tipo: 'licao'` (nunca `desafio`).
- Só quando o status da parada **não** é `bloqueada`.
- Treino de vocabulário só aparece quando a lição tem vocabulário tratável
  (itens com `pt`). Em módulos de kana (sem `pt`), o botão de vocabulário
  não aparece; o de escrita, sim (treina o kana).
- Treino de escrita só aparece quando há ao menos um item com forma
  escrevível (`kanji`, `kana` ou `char`).

### Rotas
- `#/treino/vocab/:stopId`
- `#/treino/escrita/:stopId`
- Em `main.js`, o papel de parede dessas rotas usa o mesmo fundo de sessão
  (`data-tela="sessao"`); ajustar o teste de prefixo para incluir
  `/treino/`.

### Itens de uma lição (reuso)
- Já existe `content.stopItems(stop)` → `{ novos, revisao, frases }`.
  Os itens **da própria lição** são `novos`. Os treinos usam `novos`.

### Treino de vocabulário — `modes/vocab-drill.js`
- Nova função pura `buildVocabDrill(itensDaLicao, state, { length, rng })`
  em `engine/session-builder.js`:
  - considera só itens de vocabulário (`it.pt` presente; exclui kana e
    frases);
  - ordena por SRS (reaproveita `ordenarPorSrs`);
  - gera um desafio por item com os tipos `jp-pt`, `pt-jp`, `reading`
    (só com kanji) e `flash` (reaproveita `desafioPara`/`mcqChallenge`/
    `flashChallenge`, já existentes);
  - `length` padrão = nº de itens (sem teto artificial; lições são curtas).
- O modo renderiza igual à fase de prática do `session.js` (reaproveitar
  `telaEscolha`/`telaFlash` — extrair para um helper compartilhado ou
  reimplementar enxuto no modo; decidir na implementação pelo caminho de
  menor duplicação).
- Grava SRS via `recordResult` (ajuda as revisões). **Não** chama
  `recordStop`. No fim, tela simples de resultado com "Treinar de novo" e
  "Voltar ao mapa". Não há fase de ensino nem card de gramática.

### Treino de escrita — `modes/escrita-drill.js`
- Lista de itens escrevíveis da lição (vocab: `kanji || kana`; kana:
  `char`). Um item por vez.
- Tela por item:
  - área de desenho: um `<canvas>` por cima de um fundo com o
    caractere/palavra em opacidade baixa (guia). Pode ser o mesmo canvas
    desenhando o guia esmaecido primeiro, ou um elemento de texto atrás e
    canvas transparente na frente (decidir na implementação; preferir
    canvas único que se limpa sem apagar o guia, ou redesenhar o guia ao
    limpar).
  - desenho com Pointer Events (funciona com dedo e mouse); traço simples
    (linha com `lineTo`), espessura fixa.
  - legenda abaixo: leitura (kana) + significado (pt), quando houver.
  - botões: **Limpar**, **🔊 Ouvir** (via `speakSequence`, ja-JP) e, para
    avançar, **Consegui** / **Não consegui**.
- É prática livre: **não** grava SRS nem progressão. A autoavaliação só
  controla uma mensagem de incentivo no fim (ex.: "Você desenhou X de Y").
- Fim: "Treinar de novo" e "Voltar ao mapa".

### Painel do mapa — `ui/map.js`
- `stopPanelModel` (ou o render do painel) passa a oferecer os botões de
  treino conforme as regras de disponibilidade acima, como links
  `#/treino/vocab/<id>` e `#/treino/escrita/<id>`.
- Visual discreto (secundário), abaixo do botão principal
  Começar/Continuar/Refazer.

### CSS — `styles.css`
- Estilo do canvas de escrita (moldura, guia esmaecido, área de toque
  confortável no celular) e dos botões de treino no painel.

## O que fica a cargo de quem implementar

- Melhor forma de evitar duplicação entre a renderização de desafios do
  `session.js` e o treino de vocabulário (extrair helper vs. reimplementar).
- Mecânica exata do guia no canvas (texto atrás + canvas transparente, ou
  canvas único redesenhando o guia ao limpar), escolhendo a mais simples e
  robusta no celular.
- Espessura/suavização do traço e tamanho do canvas responsivo.
- Textos de resultado/incentivo.

## Testes

- Unitário puro para `buildVocabDrill`: ignora kana/frases, cobre os itens
  da lição, gera desafios válidos, respeita `length`.
- Os modos (DOM/canvas) seguem o padrão atual do projeto (sem teste de DOM
  pesado); validar manualmente no dev-server.
