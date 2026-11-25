# Etapa 3 — Novos exercícios: montar a frase e leitura — Design

Data: 2026-11-25 · Pedido de: Eduardo · Parte da reformulação (ver `2026-11-25-reformulacao-nihongo-n5-n1-design.md` §4, §7)

---

## 1. Intenção e porquê

Aumentar a variedade dos exercícios com dois tipos que faltam, alinhados ao JLPT e
ao estilo Duolingo, reusando o fluxo **escolher → Verificar → barra de feedback** e
os mascotes da Etapa 2:

- **Montar a frase** (`montar`): remontar uma frase a partir de **blocos de palavras**,
  nos dois sentidos (japonês → português e português → japonês).
- **Leitura** (`leitura`): ler um **texto** e responder perguntas de compreensão.

Esta etapa entrega o **motor + a tela** dos dois, com **conteúdo de amostra** para
demonstrar; o conteúdo real (frases segmentadas e textos por nível) vem na Etapa 4.

## 2. Decisões tomadas com o Eduardo

- **Montar = tocar para montar** (sem arrastar): tocar num bloco do banco o move para a
  linha de resposta; tocar no bloco já colocado o devolve ao banco. Ótimo no celular.
- **Escopo:** construir `montar` **e** `leitura` (motor + tela) com conteúdo de amostra;
  a Etapa 4 preenche o conteúdo real.
- **Leitura:** textos em japonês **natural com furigana** (decisão §9 do design-mãe),
  furigana desligável; perguntas de múltipla escolha.

## 3. Metas

- Dois novos tipos de desafio **misturados** na lição, no mesmo fluxo da Etapa 2
  (seleção → Verificar → barra de feedback com mascote/frase).
- **`montar`**: linha de resposta + banco de blocos; tocar move/retorna; Verificar
  compara a ordem montada com a correta; feedback mostra a frase certa.
- **`leitura`**: texto (furigana opcional) + pergunta de múltipla escolha; cada
  pergunta passa pelo fluxo de seleção/verificação.
- **Esquema de conteúdo** para os dois, carregado como os demais (JSON por módulo),
  e lógica de montagem **pura e testável**.
- **Amostra** reachable no app (num módulo real) para demonstrar.
- Acessível (teclado onde fizer sentido), mobile-first, offline.

## 4. Não-metas

- Conteúdo real/abrangente de frases segmentadas e textos (é Etapa 4).
- Arrastar-e-soltar literal (ficou de fora por decisão).
- Simulados (Etapa 5) e qualquer mudança no modelo de negócio.

## 5. Anti-metas

- Exercício que trava no celular (toque impreciso) — por isso tocar-para-montar.
- Texto de leitura com kanji não natural ou ilegível; furigana que não desliga.
- Quebrar o fluxo/َos tipos de exercício já existentes.

## 6. Esquema de conteúdo (dados)

Um módulo pode declarar, além de `vocab`/`frases`/`gramatica`:

- **`montar`**: lista de `{ id, direcao: 'jp-pt'|'pt-jp', prompt, blocos: [..], extras: [..] }`
  — `prompt` é a frase dada (no outro idioma); `blocos` é a resposta na ordem certa;
  `extras` são distratores. O banco = `blocos + extras` embaralhado.
- **`leitura`**: lista de `{ id, nivel, texto, furigana, perguntas: [{ pergunta, resposta, opcoes }] }`
  — `texto`/`furigana` como nas frases (`漢字（かんじ）`); cada pergunta vira um desafio.

Kanji/furigana:
- **Blocos do `montar`** seguem a trava "kanji só depois de ensinado" (como frases
  curtas), via `kanji-gate`/`ruby`.
- **Textos de `leitura` são isentos da trava** (japonês natural com furigana,
  desligável), conforme a decisão do design-mãe (§14): renderizados como autorados,
  **não** passam pelo rebaixamento de kanji.

Conteúdo de amostra é hand-authored num JSON pequeno; o pipeline de fontes
compactas para o conteúdo real fica para a Etapa 4.

### 6b. Progresso, feedback e estatísticas (decisões do builder)
- **`montar`/`leitura` NÃO gravam cards de SRS.** Seus ids não são itens do índice
  de conteúdo; gravar `recordResult` criaria cards órfãos no progresso (contra a
  meta "preservar progresso"). Eles contam **só na nota da sessão** (acertos/total)
  e nas estatísticas por tipo — via um caminho de registro **sem** `recordResult`.
- **Feedback:** a barra recebe uma revelação **própria** (a frase correta no
  `montar`; a opção certa na `leitura`), não `textoRevelado(byId)` — que só serve a
  itens do índice. `mostrarFeedback` ganha um parâmetro opcional de revelação.
- **Estatísticas:** `tipoExercicio` ganha categorias `montar` e `leitura`.

## 7. Comportamento (telas)

### 7.1 Montar a frase (`telaMontar`)
- Enunciado: a frase dada (`prompt`) + rótulo ("Monte a frase em japonês/português").
- **Linha de resposta** (vazia) + **banco** de blocos (chips embaralhados).
- Tocar num chip do banco → vai para a resposta (na ordem); tocar num chip da
  resposta → volta ao banco. Verificar habilita quando há ao menos 1 bloco.
- **Verificar**: compara a ordem montada com `blocos`; `registrar` uma vez; barra de
  feedback (verde/vermelha) com a **frase correta** e Continuar.

### 7.2 Leitura (`telaLeitura`)
- Mostra o **texto** (com furigana conforme `settings.romaji`/toggle), rolável.
- Abaixo, **uma pergunta** de múltipla escolha, no fluxo seleção → Verificar →
  feedback (reusa a lógica de opções da `telaEscolha`).
- Várias perguntas do mesmo texto = vários desafios `leitura` em sequência, cada um
  reexibindo o texto.

## 8. Abordagens consideradas

- **A — Novos tipos no motor atual + telas no session.js (escolhida).** `montar` e
  `leitura` viram `kind` de desafio no construtor; telas novas no `session.js`
  reusam a barra de feedback. Baixo risco, consistente com a Etapa 2.
- **B — Módulo de exercícios separado.** Mais isolamento, mas duplica o fluxo de
  sessão e a barra de feedback. Descartada.

## 9. Constraints

- Sem build; JS puro; mobile-first; offline; suíte verde (`node --test test/`, base 470).
- Lógica de montagem/validação **pura e testável**; telas verificadas no navegador.
- Reusar o fluxo e a barra de feedback da Etapa 2; não regredir os exercícios atuais.
- `prefers-reduced-motion`: sem animações dos blocos.

## 10. Fica a cargo do builder

- Divisão em partes testáveis (sugestão: builders puros → integração na sessão →
  tela montar → tela leitura → conteúdo de amostra).
- Blocos exatos, distratores e textos de amostra.
- Detalhes visuais (chips, linha de resposta, toggle de furigana na leitura).
- Como a amostra entra num módulo real sem poluir o currículo (ex.: poucos itens
  num módulo inicial, claramente de amostra).
