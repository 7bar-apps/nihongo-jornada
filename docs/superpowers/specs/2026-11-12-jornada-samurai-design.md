# Jornada do Samurai — Especificação de Design

**Data:** 2026-11-12
**Status:** Em revisão
**Substitui em parte:** `2026-11-10-app-estudo-japones-design.md` (a tela inicial em lista e a organização por "aulas"). O restante daquela spec continua valendo: PWA offline, sem login, progresso local, português, zero dependências.

---

## 1. Propósito

Transformar o app de uma lista de aulas em uma **jornada**: um samurai percorre um campo, parada por parada, e novos caminhos se abrem conforme as lições são concluídas. O conteúdo passa a ser um **currículo próprio de nível iniciante (N5)**, com progressão do mais fácil ao mais difícil, em que cada módulo combina um **tema** (apresentações, comidas, viagens…) com um **ponto de gramática** (は/です, これ/それ/あれ, partículas…). As Aulas 1–3 da professora são encaixadas nos módulos correspondentes.

### Critérios de sucesso
- A tela inicial é o mapa; não existe mais lista de aulas nem menu de tipos.
- O usuário sempre sabe qual é a próxima parada e o que falta para abrir cada caminho.
- Um iniciante consegue ir do módulo 1 ao 10 sem encontrar palavra ou gramática que ainda não foi ensinada.
- Tudo continua funcionando offline.

### Fora de escopo (ficam para depois)
- Escrita de kanji com ordem de traços.
- Empacotamento em APK.
- Contas, nuvem, ranking, conquistas.

---

## 2. Currículo

### Tronco (obrigatório, em ordem)

| # | id | Tema | Gramática | Origem |
|---|---|---|---|---|
| 1 | `hiragana` | Hiragana | sons básicos, dakuten, combinações | padrão |
| 2 | `katakana` | Katakana | palavras estrangeiras | padrão |
| 3 | `apresentacoes` | Apresentações | は, です, nacionalidade (〜人) | Aula 1 |
| 4 | `pessoas` | Pessoas | pronomes pessoais, ではありません, か | Aula 2 |
| 5 | `familia` | Família | と, も, の | Aula 3 |
| 6 | `coisas` | Coisas ao redor | これ/それ/あれ, この/その/あの | Aula 2 + novo |
| 7 | `numeros` | Números e idade | 何歳, contagem | apoio + novo |
| 8 | `rotina` | Rotina diária | verbos ます, を, に (hora) | novo |
| 9 | `lugares` | Lugares da cidade | あります/います, に, で | novo |
| 10 | `descrevendo` | Descrevendo | adjetivos い e な | novo |

### Ramos (opcionais)

| id | Tema | Abre após | Gramática |
|---|---|---|---|
| `profissoes` | Profissões | 3 | perguntas com ですか, じゃない |
| `comidas` | Comidas e bebidas | 5 | が好き, を食べます/飲みます |
| `compras` | Compras | 6 | いくら, ください |
| `esportes` | Esportes e hobbies | 8 | をします, 上手 |
| `viagens` | Viagens e transporte | 8 | へ行きます, で, から/まで |
| `clima` | Clima e estações | 10 | でした, adjetivos no passado |

### Regra de progressão do conteúdo
Uma frase ou pergunta de um módulo só pode usar vocabulário e gramática do próprio módulo ou de módulos que são **pré-requisito** dele (o tronco até aquele ponto; para um ramo, o tronco até o módulo que o abre). O validador de conteúdo verifica isso para o vocabulário das frases.

---

## 3. Anatomia de um módulo

Cada módulo tem **4 paradas** no mapa:

1. **Lição 1**, **Lição 2**, **Lição 3** — cada uma com cerca de 8 itens novos.
2. **Desafio** — mistura todos os itens e frases do módulo; não ensina nada novo.

Fluxo de uma lição:
1. **Card de gramática** (só na Lição 1 do módulo, e reabrível): título, explicação curta em português e 2–3 exemplos com furigana.
2. **Ensino** dos itens novos da lição (card atual: emoji, kanji com furigana, áudio em japonês, 4 opções; romaji e tradução só ao espiar).
3. **Prática misturada** (sessão atual), restrita aos itens da lição mais revisão de itens já vistos no módulo.

Módulos de kana (1 e 2): as lições agrupam linhas do silabário; o ensino mostra o caractere com áudio, e a prática alterna caractere→romaji e romaji→caractere. Não há card de gramática nem frases.

### Conclusão e desbloqueio
- Uma parada é **concluída** quando a prática termina com **≥ 80%** de acerto. As respostas do ensino não entram na conta.
- Abaixo de 80%, a parada fica "em andamento" e pode ser refeita.
- Concluir uma parada libera a seguinte do mesmo módulo.
- Concluir o **Desafio** conclui o módulo, liberando o próximo módulo do tronco e os ramos que dependem dele.
- Paradas concluídas podem ser refeitas; o SRS continua priorizando os itens fracos.

---

## 4. Modelo de dados

### `app/content/curriculo.json`
```json
{
  "modulos": [
    { "id": "apresentacoes", "titulo": "Apresentações", "tipo": "tronco",
      "requer": "katakana", "cenario": "vila", "arquivo": "mod-apresentacoes.json" },
    { "id": "profissoes", "titulo": "Profissões", "tipo": "ramo",
      "requer": "apresentacoes", "cenario": "vila", "lado": "direita",
      "arquivo": "mod-profissoes.json" }
  ]
}
```
`requer` é o id do módulo que precisa estar concluído (ausente no primeiro). A ordem do tronco é a ordem no array.

### `app/content/mod-<id>.json`
```json
{
  "id": "apresentacoes",
  "gramatica": { "titulo": "は e です", "explicacao_pt": "...", "exemplos": ["ap-f1", "ap-f2"] },
  "licoes": [
    { "id": "apresentacoes-1", "titulo": "Quem sou eu", "vocab": ["ap-watashi", "..."], "frases": ["ap-f1"] }
  ],
  "vocab":  [ { "id": "ap-watashi", "kanji": "私", "kana": "わたし", "romaji": "watashi", "pt": "eu", "emoji": "🙋" } ],
  "frases": [ { "id": "ap-f1", "template": "私は{0}です。", "furigana": "わたしは{0}です。", "resposta": "学生", "opcoes": ["学生","先生","医者","会社員"], "pt": "Eu sou estudante." } ]
}
```
Os itens e frases mantêm o formato atual. O Desafio não é declarado: é derivado (todos os `vocab` e `frases` do módulo), com id `<modulo>-desafio`.

Os módulos de kana usam `kana.json` (já existente) e declaram as lições por `grupo`.

### Progresso (acréscimo ao estado atual)
```json
{ "cards": { }, "settings": { }, "paradas": { "apresentacoes-1": { "concluida": true, "melhorPct": 92 } } }
```
Estados salvos sem `paradas` são tratados como `{}`.

### Migração
Os arquivos `aula-0X.json` e `index.json` são substituídos pelos novos. Itens que continuam existindo mantêm o mesmo `id` quando possível, para aproveitar o progresso de SRS já salvo; progresso de ids que deixarem de existir é simplesmente ignorado.

---

## 5. Arquitetura

Mantém a separação lógica pura ↔ UI. Peças novas ou alteradas:

| Arquivo | Responsabilidade |
|---|---|
| `src/engine/journey.js` (novo, puro) | A partir de currículo + progresso: lista de paradas, estado de cada uma (`bloqueada`, `disponivel`, `em-andamento`, `concluida`), próxima parada sugerida, módulos concluídos. |
| `src/engine/map-layout.js` (novo, puro) | Calcula as coordenadas das paradas no campo: tronco em zigue-zague vertical, ramos saindo para o lado indicado. |
| `src/engine/session-builder.js` (alterado) | Monta a sessão a partir de uma **parada** (itens da lição + revisão do módulo); passa a suportar itens de kana. |
| `src/progress.js` (alterado) | `recordStop(state, stopId, pct)` e leitura de `paradas`. |
| `src/content.js` (alterado) | Carrega `curriculo.json` e os módulos; indexa por módulo, lição e id. |
| `src/ui/map.js` (novo) | Tela do mapa em SVG: cenário, trilhas, paradas, samurai e painel da parada tocada. |
| `src/ui/grammar-card.js` (novo) | Card de gramática. |
| `src/modes/session.js` (alterado) | Recebe uma parada; mostra gramática quando couber; ao fim calcula o percentual, grava a parada e volta ao mapa. |
| `scripts/validate-content.mjs` (alterado) | Valida currículo, módulos, lições e a regra de progressão. |

Removidos da navegação (e do código, com seus testes): `home.js`, `aula-menu.js`, `labels.js` e os modos isolados `match.js`, `quiz.js`, `flashcards.js`. `fill-blank.js` fica só com `renderPrompt`. `stats.js` e `settings.js` continuam, agora por módulo.

Rotas: `#/` (mapa), `#/parada/:id` (sessão), `#/progresso`, `#/ajustes`.

---

## 6. O mapa

- **Campo vertical rolável**, desenhado em SVG. O início fica embaixo e a jornada sobe (o samurai "avança" para cima); ao abrir o app, a tela rola até a posição do samurai.
- **Cenários** por trecho, definidos pelo campo `cenario` do módulo: vila, arrozal, mercado, estrada, cidade, dojo. Cada cenário é uma faixa de cor de fundo com alguns elementos decorativos simples em SVG (casas, plantações, torii, árvores).
- **Trilhas:** tronco em linha contínua; ramos em linha tracejada saindo para o lado do módulo que os abre.
- **Paradas:** círculos com estado visual claro — concluída (cheia, com marca), disponível (destacada, pulsando levemente), em andamento, bloqueada (apagada, com cadeado). O Desafio de cada módulo é maior e tem ícone próprio. O título do módulo e sua gramática aparecem ao lado da primeira parada.
- **Samurai:** personagem em SVG próprio (capacete kabuto, simples e chapado). Fica na parada mais avançada alcançada; ao tocar uma parada disponível ele caminha até ela (animação curta) e abre o painel.
- **Painel da parada:** título, o que será aprendido (quantas palavras, qual gramática), melhor resultado e o botão "Começar" (ou "Refazer"). Para parada bloqueada, o painel diz o que falta concluir.
- Respeita tema claro/escuro e `prefers-reduced-motion` (sem caminhada animada nem pulsação).

---

## 7. Casos de borda

- Progresso antigo sem `paradas`: mapa abre com tudo no início; o SRS dos itens é preservado.
- Lição com menos de 4 itens distintos: as opções reduzem ao disponível (comportamento atual).
- Sessão interrompida no meio: nada é gravado para a parada; o SRS dos itens respondidos fica.
- Ramo concluído antes do tronco avançar: permitido; não interfere no desbloqueio do tronco.
- Parada já concluída refeita com nota menor: continua concluída; `melhorPct` guarda o maior valor.
- `curriculo.json` com `requer` apontando para id inexistente ou com ciclo: o validador falha no build.

---

## 8. Testes

- Lógica pura no Node (`node --test`): `journey.js` (estados, desbloqueio de tronco e de ramos, próxima parada), `map-layout.js` (coordenadas sem sobreposição, ramos para o lado certo), `session-builder` por parada e com kana, `progress.recordStop`, validador (progressão, referências, ciclos).
- Conteúdo: o validador roda contra todos os módulos reais.
- Visual e fluxo: verificação no navegador de mapa, caminhada, desbloqueio e sessão por parada.

---

## 9. Entrega em duas etapas

A jornada completa é grande; será entregue em dois planos, cada um deixando o app utilizável:

1. **Plano A — Motor da jornada e mapa.** Novo modelo de dados, `journey`, `map-layout`, mapa com samurai, sessão por parada, card de gramática, e os módulos **1 a 5** (kana + conteúdo que já existe das Aulas 1–3, reorganizado em lições) mais o ramo **Profissões**.
2. **Plano B — Currículo novo.** Conteúdo dos módulos **6 a 10** e dos ramos **Comidas, Compras, Esportes, Viagens e Clima**, com cenários correspondentes.

---

## 10. Riscos

- **Volume de conteúdo novo** (cerca de 10 módulos × 24 itens, com frases): mitigado pelo validador e por você revisar a lista de palavras de cada módulo antes de eu fechar o Plano B.
- **Correção do japonês**: o conteúdo novo é escrito por mim; erros são possíveis. Recomendo que a professora ou você passem os olhos nos módulos novos.
- **Desempenho do SVG do mapa em celulares fracos**: o mapa usa formas simples e poucas animações.
