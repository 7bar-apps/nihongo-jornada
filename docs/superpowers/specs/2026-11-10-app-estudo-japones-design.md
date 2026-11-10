# App de Estudo de Japonês — Especificação de Design

**Data:** 2026-11-10
**Autor:** Eduardo (edu.franca13@gmail.com) + Claude
**Status:** Em revisão

---

## 1. Propósito e contexto

App para estudar japonês a partir das aulas da professora Eto (江藤先生) e de
material de apoio. Destinado ao **Eduardo e a amigos/alunos**: distribuído como
**APK** (empacotado a partir de um PWA), **sem servidor** e **sem login**. Cada
pessoa que instalar tem o próprio progresso, salvo no aparelho.

### Objetivos
- Treinar vocabulário, kanji, leituras e gramática das aulas por meio de 8 tipos
  de exercício.
- Funcionar **offline** e ser **fácil de atualizar** com novas aulas.
- Ensinar **escrita** de kana e kanji (ordem de traços), com treino guiado e prova.

### Não-objetivos (v1)
- Sem contas de usuário, nuvem ou sincronização entre aparelhos.
- Sem reconhecimento "mágico" de escrita à mão (adivinhar o caractere desenhado).
- Sem áudio de pronúncia nativo na v1 (pode entrar depois; ver §12).
- Sem publicação na Play Store na v1 (o empacotamento em APK é previsto, mas a
  loja fica para depois).

---

## 2. Fontes de conteúdo

| Fonte | Conteúdo aproveitado |
|---|---|
| `AULA 2.pdf` | Pessoas, pronomes pessoais, saudações, です/ではありません/じゃない, partícula か, frases de exemplo. |
| `AULA 3.pdf` | Família (humilde x respeitosa), partículas と/も/を, vocabulário N5/N4/N3, textos de leitura. |
| `MATERIAL EXTERNO DE APOIO.pdf` | Aula 1 (apresentação), partícula は e fundamentos de joshi, hobbies, profissões, nacionalidade/moradia, **números 0–90.000**, regras de ordem de traços, referência dos 214 radicais. |
| `Folhas de Caligrafia.html` | Referência de caligrafia (consulta; os traços vêm do KanjiVG). |
| Dados padrão (conhecimento geral) | Tabelas completas de **hiragana** e **katakana** (gojūon + dakuten + combinações). |
| **KanjiVG** (CC BY-SA) | Caminhos SVG de traços, na ordem correta, de kana e de todos os kanji usados. |

Observação: o material de apoio tem 213 páginas, a maioria **imagens** (tabelas de
kana, 214 radicais, folhas de prática). O texto estruturado extraído já basta; os
traços para desenho vêm do KanjiVG, não das imagens.

---

## 3. Escopo da v1

Conteúdo inicial embutido:
- **Aula 1** — Apresentação: は, joshi básicos, hobbies, profissões, nacionalidade.
- **Aula 2** — Pessoas, pronomes, saudações, です / ではありません / か.
- **Aula 3** — Família, partículas と / も / を, vocabulário N5–N3.
- **Kana** — hiragana e katakana completos.
- **Números** — 0 a 90.000.

Estrutura pronta para plugar **Aula 4, 5…** adicionando um arquivo `aula-0X.json`
(ver §5). Nenhuma mudança de código é necessária para novas aulas que usem os
tipos de exercício existentes.

---

## 4. Arquitetura

PWA de arquivos estáticos. Sem framework pesado: **HTML + CSS + JavaScript ES
modules**. Lógica pura (geração de exercícios, SRS, avaliação de traços) separada
da interface, para poder ser testada no Node.

```
/app
  index.html               Casca do app
  manifest.webmanifest      Metadados PWA (nome, ícones, cores)
  service-worker.js         Cache para funcionamento offline
  /src
    main.js                 Bootstrap, roteador de telas
    router.js               Navegação entre telas (hash-based)
    state.js                Estado da sessão em memória
    storage.js              Persistência (IndexedDB) de progresso e SRS
    srs.js                  Lógica de repetição espaçada (Leitner) — pura
    content.js              Carrega e indexa os JSON de conteúdo
    /modes                  Um módulo por tipo de exercício (ver §6)
      match-word-pt.js
      match-kanji-pt.js
      match-kanji-kana.js
      fill-blank.js
      quiz.js
      write-kanji.js
      write-radical.js
      flashcards-srs.js
    /engine
      exercise-factory.js   Monta rodadas de exercício a partir do conteúdo — pura
      stroke-eval.js        Avaliação de traçado (ordem/direção) — pura
    /ui
      screen.js             Base de tela
      card.js               Cartão (frente/verso)
      choice-grid.js        Grade de opções de múltipla escolha
      canvas-write.js       Tela de desenho (guia + prova)
      progress-bar.js
      toast.js
  /content
    index.json             Lista de aulas e metadados
    aula-01.json
    aula-02.json
    aula-03.json
    kana.json
    numeros.json
    gramatica.json         Pontos de gramática e frases com lacuna
  /data
    strokes/               SVGs de traços (KanjiVG) só dos caracteres usados
  /assets
    icons/                 Ícones do PWA
    fonts/                 Fonte japonesa (Noto Sans JP) embutida p/ offline
/test                      Testes de lógica pura (Node), por módulo
/scripts
  build-content.mjs        Gera os JSON a partir de fontes/planilhas
  fetch-strokes.mjs        Baixa do KanjiVG só os caracteres usados
  package-apk.md           Passo a passo para empacotar o APK (Bubblewrap/PWABuilder)
```

### Princípios
- Cada módulo de exercício é **isolado**: recebe uma lista de itens e devolve um
  resultado (acertos/erros), sem conhecer os outros módulos.
- Separação **lógica ↔ UI**: `engine/` e `srs.js` não tocam no DOM, então rodam em
  teste de Node.
- Sem dependências de runtime além do navegador. Ferramentas de build (Node) só no
  desenvolvimento.

---

## 5. Modelo de dados do conteúdo

### Item de vocabulário
```json
{
  "id": "a2-hito",
  "kanji": "人",
  "kana": "ひと",
  "romaji": "hito",
  "pt": "pessoa",
  "onyomi": ["ジン", "ニン"],
  "kunyomi": ["ひと"],
  "nivel": "N5",
  "aula": 2,
  "tags": ["pessoas"]
}
```
Campos opcionais (`onyomi`, `kunyomi`, `romaji`) podem faltar sem quebrar nada.

### Frase com lacuna (exercício "completar")
```json
{
  "id": "a2-frase-01",
  "template": "私は{0}です。",
  "furigana": "わたしは{0}です。",
  "resposta": "学生",
  "opcoes": ["学生", "先生", "医者", "会社員"],
  "pt": "Eu sou estudante.",
  "aula": 2
}
```

### Ponto de gramática
```json
{
  "id": "a2-desu",
  "titulo": "です / ではありません",
  "aula": 2,
  "explicacao_pt": "...",
  "exemplos": ["a2-frase-01", "a2-frase-02"]
}
```

### Kana (`kana.json`)
```json
{ "id": "hira-a", "char": "あ", "romaji": "a", "tipo": "hiragana", "grupo": "vogais" }
```

### Número (`numeros.json`)
```json
{ "id": "num-639", "valor": 639, "kana": "ろっぴゃくさんじゅうきゅう", "romaji": "roppyaku sanjuu kyuu" }
```

### `content/index.json`
Lista as aulas disponíveis, título, quantos itens, e quais tipos de exercício cada
uma suporta. É o que a tela inicial lê para montar o menu.

---

## 6. Os 8 tipos de exercício

Cada tipo é uma tela acessada a partir de **Aula → Tipo de exercício**. Todos
registram resultado no progresso (§7).

1. **Palavra ↔ tradução PT** (`match-word-pt`)
   Parear palavra japonesa (kana/kanji) com a tradução. Grade de 4–6 pares; tocar
   num e no par correspondente. Erro destaca em vermelho e volta ao fim da rodada.

2. **Kanji ↔ tradução PT** (`match-kanji-pt`)
   Igual, filtrando itens que têm kanji.

3. **Kanji ↔ hiragana/furigana** (`match-kanji-kana`)
   Parear o kanji com sua leitura em kana.

4. **Completar a frase** (`fill-blank`)
   Mostra a frase com lacuna (opção de ver furigana e tradução) e 4 opções; toque
   na correta. Usa os registros de frase (§5).

5. **Perguntas** (`quiz`)
   Múltipla escolha sobre gramática/vocabulário/diálogos (ex.: "Qual a negativa de
   です?"). Banco de perguntas em `gramatica.json` e geradas a partir do vocabulário.

6. **Escrever kanji inteiro** (`write-kanji`)
   - **Modo guia:** mostra o caractere fantasma + ordem/numeração dos traços; o
     usuário escreve por cima. `stroke-eval` confere ordem e direção de cada traço
     (tolerância configurável) usando os dados do KanjiVG.
   - **Modo prova:** tela em branco; o usuário escreve de memória e depois revela o
     modelo para comparar e autoavaliar (acertei / errei).

7. **Escrever parte do kanji / radical** (`write-radical`)
   Treina componentes e radicais (ex.: 子＋供, 友＋達, 彼＋女, e radicais da lista dos
   214). Mesma mecânica do modo guia, focada no componente.

8. **Memorização com repetição espaçada** (`flashcards-srs`)
   Cartões de hiragana, katakana e kanji. Frente = caractere; verso = leitura +
   significado. Sistema **Leitner** (ver §8): o que você erra reaparece cedo, o que
   acerta espaça. Pode-se filtrar por aula, nível (N5/N4/N3) ou tipo (kana/kanji).

---

## 7. Progresso e persistência

- **IndexedDB** (via `storage.js`). Nada sai do aparelho.
- Por item: nº de acertos/erros, última vez visto, caixa SRS atual, "dominado".
- Por aula/tipo: percentual concluído, para a barra de progresso da tela inicial.
- Função de **exportar/importar progresso** (arquivo JSON) — útil porque não há
  nuvem; permite trocar de aparelho manualmente. (Simples, opcional na v1.)

---

## 8. Repetição espaçada (SRS) — modelo Leitner

Cinco caixas com intervalos crescentes (ex.: 0, 1, 3, 7, 16 dias).
- Acerto → sobe uma caixa (intervalo maior).
- Erro → volta para a caixa 1.
- A sessão de estudo puxa os itens "vencidos" (due) na data atual.

Lógica pura em `srs.js`, testável sem UI. Intervalos configuráveis numa constante.

---

## 9. Escrita e avaliação de traços

- Dados de traço do **KanjiVG** (licença CC BY-SA; atribuição incluída no app).
- `scripts/fetch-strokes.mjs` baixa só os caracteres que aparecem no conteúdo,
  mantendo o app leve.
- `canvas-write.js` desenha o guia (caminhos SVG, numerados) e captura o traço do
  dedo/caneta como pontos.
- `stroke-eval.js` (puro) compara cada traço desenhado com o do modelo:
  direção/ordem aproximadas, com tolerância. **Não** é reconhecimento de formas
  livre — é checagem de "você fez o traço certo, na ordem certa".
- Tela de introdução do módulo com as **regras de ordem de traços** (do material de
  apoio): de cima para baixo, da esquerda para a direita, horizontais antes de
  verticais, contorno antes do interior, fechamento por último.

---

## 10. Interface e navegação

- Idioma: **português**. Visual **limpo e claro, estilo Duolingo** (cores vivas,
  botões grandes, feedback imediato, leve gamificação com a barra de progresso e
  "ofensiva"/streak simples).
- **Romaji** com interruptor liga/desliga global (muleta opcional).
- **Furigana** exibível sob demanda nos exercícios de frase.
- Tema claro e escuro (respeita o sistema).
- Fluxo: Início → escolher Aula (ou "Tudo") → escolher tipo de exercício → rodada →
  tela de resultado → voltar.
- Alvo primário: **celular** (layout responsivo, área de desenho confortável).

---

## 11. Testes

- **Lógica pura** (Node, sem navegador): `srs.js`, `exercise-factory.js`,
  `stroke-eval.js`, `storage.js` (com IndexedDB mockado), e cada `modes/*` na parte
  de avaliação de resposta. TDD: teste antes da implementação.
- **Validação de conteúdo:** script que checa cada JSON (campos obrigatórios,
  referências de frase existentes, kana válido) — roda no CI local.
- **Visual:** demonstro rodando no navegador (PC e celular) a cada tela concluída.

---

## 12. Fora de escopo (ideias para depois)

- Áudio de pronúncia (TTS ou gravações).
- Reconhecimento real de escrita à mão (ML).
- Sincronização em nuvem / contas.
- Modo "ofensiva" avançado, conquistas, ranking entre amigos.
- Publicação na Play Store.

---

## 13. Entrega / empacotamento

1. Desenvolvimento e teste como PWA (roda no navegador, instalável).
2. Quando estável, empacotar em **APK** via Bubblewrap ou PWABuilder (TWA). Esse é
   o único passo que exige instalar o **JDK** uma vez. Passo a passo em
   `scripts/package-apk.md`.
3. Distribuir o APK para os amigos/alunos (fora da loja).

---

## 14. Riscos e decisões em aberto

- **Dados do KanjiVG**: dependemos do dataset aberto; mitigação — baixar e versionar
  localmente só o necessário.
- **Avaliação de traços**: encontrar a tolerância certa (nem rígida demais, nem
  frouxa) exige ajuste iterativo; começar generoso.
- **Qualidade da extração dos PDFs**: parte do material é imagem; vocabulário será
  conferido manualmente durante a geração dos JSON.
- **Em aberto:** incluir "ofensiva"/streak já na v1 ou deixar para depois?
  (Proposta: streak simples sim, resto não.)
