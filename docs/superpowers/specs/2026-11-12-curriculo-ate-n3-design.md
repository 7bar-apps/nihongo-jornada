# Currículo até N3 — Ler notícias e mangá (Especificação de Design)

**Data:** 2026-11-12
**Autor:** Eduardo (edu.franca13@gmail.com) + Claude
**Status:** Em revisão
**Depende de:** `2026-11-12-jornada-samurai-design.md` (motor da jornada, mapa, formato de módulo). Esta spec **estende** aquela: mantém o mapa, o samurai, as paradas, o SRS e o formato de conteúdo, e descreve como o currículo cresce do N5 atual até o N3.

---

## 1. Propósito e meta

Levar o estudante de **quase-zero** (os 6 módulos N5 já existentes) até conseguir **ler notícias fáceis e mangá com furigana ocasional** — o marco **JLPT N3**. Esse é um passo intermediário no caminho maior (ler livros e notícias como um adulto, ≈N1); o N1 fica como continuação futura e não é escopo aqui.

Caminho de construção escolhido: **A — currículo primeiro**. Estendemos o conteúdo artesanal (módulos com vocabulário curado, frases e card de gramática) subindo N5 → N4 → N3, e só na etapa final adicionamos o **modo de leitura** de texto corrido. As alternativas B (leitura primeiro) e C (motor de dados) foram descartadas nesta rodada — ver §4.

### O que o aluno sabe ao terminar (critérios de sucesso)
- Lê os dois silabários sem esforço e **~650 kanji** (cobertura N5+N4+N3).
- Reconhece **~2.500–3.000 palavras** de vocabulário.
- Domina a gramática intermediária: て-form e seus usos, formas simples (passado/negativo), potencial, condicionais, dar/receber, passiva e causativa, keigo básico.
- Consegue ler **um texto curto autêntico simplificado** (notícia fácil, página de mangá com furigana) e responder perguntas de compreensão.
- Tudo continua **offline**, em português, sem login, com progresso local.

### Não-objetivos / fora de escopo
- N2 e N1 (livros e jornais sem apoio) — continuação futura.
- Escrita manual de kanji com ordem de traços (já era fora de escopo da jornada).
- Áudio nativo gravado, contas, nuvem, ranking.
- Reconhecimento de escrita à mão.

### Anti-objetivos (o que tornaria isto um fracasso mesmo "funcionando")
- Um app que ensina a **reconhecer palavras soltas** mas em que o aluno nunca lê uma frase/texto de verdade.
- Perder o tom artesanal e acolhedor atual (emoji, frases curadas, o "samurai") em troca de listas áridas.
- Um salto de dificuldade em que aparece gramática ou kanji antes de ter sido ensinado (quebra a regra de progressão).

---

## 2. Onde estamos hoje (linha de base)

Módulos de conteúdo existentes (tronco, salvo indicado):
`hiragana` → `katakana` → `apresentacoes` (は/です) → `pessoas` (pronomes, か) → `familia` (と/も/を), mais o ramo `profissoes`.

Capacidades do motor hoje (`session-builder.js`):
- Múltipla escolha: `jp-pt`, `pt-jp`, `reading` (kanji→kana), `kana-romaji`, `romaji-kana`.
- Flashcard, e **completar frase** (`fill`) com template + furigana + opções.
- SRS Leitner priorizando itens fracos; conclusão de parada com ≥80%.

**Lacuna central para chegar ao N3:** o motor só testa **reconhecimento** e preenchimento de lacuna. A partir do N4 o japonês é sobre **conjugar e transformar** (て-form, passado, potencial, condicional). Isso exige **tipos de exercício novos** (ver §6). E a meta — **ler texto corrido** — exige um **modo de leitura** que ainda não existe (ver §7).

---

## 3. O currículo N5 → N3

Regra de ouro mantida: uma frase/texto só usa vocabulário e gramática do próprio módulo ou de pré-requisitos. O validador (`validate-content.mjs`) continua garantindo isso.

### 3.1 Tronco por nível

**Bloco N5 — terminar (continua o Plano B da jornada)**

| # | id | Tema | Gramática-chave |
|---|---|---|---|
| 1–5 | *(existentes)* | Kana, Apresentações, Pessoas, Família | は, です, pronomes, か, と/も/を |
| 6 | `coisas` | Coisas ao redor | これ/それ/あれ, この/その/あの |
| 7 | `numeros` | Números, idade, preço | contagem, 歳, 円, 〜円です |
| 8 | `rotina` | Rotina diária | verbos ます, を, partícula に (hora), へ |
| 9 | `lugares` | Lugares da cidade | あります/います, に, で |
| 10 | `descrevendo` | Descrevendo | adjetivos い e な, 〜くない/〜じゃない |

**Bloco N4 — intermediário inicial**

| # | id | Tema | Gramática-chave |
|---|---|---|---|
| 11 | `forma-te` | Pedidos e ações em curso | て-form, 〜てください, 〜ています |
| 12 | `permissao` | Pode / não pode | 〜てもいい, 〜てはいけない, 〜から/ので |
| 13 | `forma-simples` | Falar informal | forma simples (辞書形), negativa simples, passado simples 〜た |
| 14 | `planos-desejos` | Querer e planejar | 〜たい, 〜つもり, 〜ましょう/〜よう |
| 15 | `experiencias` | Experiências e sequência | 〜たことがある, 〜たり〜たり, 〜あとで/〜まえに |
| 16 | `comparar` | Comparar e escolher | より, 〜のほうが, いちばん, 〜とき |
| 17 | `dar-receber` | Dar e receber | あげる/もらう/くれる, 〜てあげる/てもらう/てくれる |
| 18 | `poder-dever` | Poder e precisar | potencial 〜える, 〜なければならない, 〜なくてもいい |

**Bloco N3 — ponte para leitura**

| # | id | Tema | Gramática-chave |
|---|---|---|---|
| 19 | `condicoes` | Condições | 〜ば, 〜たら, 〜なら, 〜と (conjunto completo) |
| 20 | `mudancas` | Mudanças e decisões | 〜ようになる, 〜ことにする, 〜ことになる |
| 21 | `passiva` | Voz passiva | 〜られる (passiva), usos em notícia |
| 22 | `causativa` | Fazer/deixar fazer | 〜させる, causativa-passiva (intro) |
| 23 | `keigo` | Linguagem educada | sonkeigo/kenjougo básicos, 〜ていただく |
| 24 | `conectar` | Ligar ideias | のに, ように, ため(に), はず, べき, らしい/そう/みたい |
| 25 | `ler-noticias` | Ler o mundo | nominalização (の/こと), orações relativas longas, vocabulário de notícia |

**Ramos (opcionais, abrem ao longo do tronco):** mantêm os já previstos (`profissoes`, `comidas`, `compras`, `esportes`, `viagens`, `clima`) e, no N4/N3, podem entrar ramos temáticos de leitura leve (`mangá-slice-of-life`, `cultura`) — definidos quando chegarmos lá.

### 3.2 Módulos de kanji dedicados
Intercalados no tronco (decisão §5): **`kanji-n5`** (consolida os ~100 kanji do bloco N5), **`kanji-n4`** (ao longo do N4), **`kanji-n3`** (ao longo do N3) — e possivelmente subdivididos (`kanji-n4a/b`) se o volume pedir. Cada um é uma parada própria no mapa, com ícone distinto, e alimenta o SRS. Contam no total do tronco (daí ~28–29 paradas de módulo, não 25).

### 3.3 Forma de cada módulo
Mantém a anatomia da jornada: 3 lições (~8 itens novos cada) + 1 Desafio. Card de gramática na Lição 1. A diferença por nível é **o que a prática exige** (ver §6), não a estrutura do mapa.

---

## 4. Approaches considerados

| Caminho | Ideia | Por que (não) escolhido |
|---|---|---|
| **A — Currículo primeiro** ✅ | Continuar artesanal, subir N5→N4→N3, modo de leitura por último. | **Escolhido.** Menor risco de código, qualidade uniforme, app utilizável a cada etapa. Custo: a leitura real chega mais tarde. |
| B — Leitura primeiro | Construir o modo de leitura já e crescer o conteúdo em volta. | Descartado agora: o aluno veria "ler de verdade" antes, mas exige design novo grande de imediato e um fluxo de textos graduados pronto. |
| C — Motor de dados | Trocar arquivos artesanais por listas JLPT e gerar módulos. | Descartado: única forma sustentável no volume total (N1), mas arrisca perder o charme e adia aulas novas; reavaliar se formos além do N3. |

Observação de projeto: mesmo no caminho A, **pegamos emprestada de C** a ideia de uma **lista estruturada de kanji** como espinha dorsal a partir do N4, para o volume não virar autoria manual item a item (§5).

---

## 5. Estratégia de kanji (o gargalo de volume)

**Decisão (Eduardo): módulos dedicados de kanji**, ao lado dos módulos temáticos.

- **N5 (atual):** kanji segue embutido no vocabulário temático, como hoje (~100 kanji ao fim do bloco).
- **A partir do N4:** entram **módulos de kanji dedicados**, intercalados no tronco (um por bloco), cada um apresentando ~25–30 kanji agrupados por frequência/forma, com suas leituras on/kun e significado, e praticados pelos tipos existentes (`reading` kanji→kana, `jp-pt`) + SRS. Os módulos temáticos continuam usando kanji nas palavras, mas é no módulo de kanji que eles são formalmente ensinados e consolidados.
- **Fonte da verdade:** `content/kanji-ref.json` (lista Jōyō por série/nível, só leituras + significado, sem traços). O validador avisa se um módulo temático usar um kanji antes de ele ter sido ensinado no módulo de kanji correspondente.
- Meta de cobertura: ~650 kanji ao fim do N3.
- Custo aceito desta escolha: mais paradas no mapa e kanji um pouco mais fora de contexto do que no modelo embutido; em troca, cobertura sistemática e contagem garantida.

---

## 6. Novos tipos de exercício (motor)

Do N4 em diante, reconhecimento não basta. Adições a `session-builder.js` (lógica pura, testável em Node), introduzidas **quando o bloco correspondente começar**:

1. **Conjugação** (`conjugar`) — dá a forma de dicionário + o alvo ("peça: 〜てください") e o aluno escolhe/monta a forma conjugada. Começa múltipla escolha; pode evoluir para montar por toque em pedaços. Necessário já no módulo `forma-te`.
2. **Partícula na lacuna** (`particula`) — frase com lacuna onde entra a partícula certa (は/が/を/に/で/へ/と…). Reaproveita o formato `fill`, com banco de partículas como opções.
3. **Ordenar a frase** (`ordenar`) — peças embaralhadas de uma frase para montar na ordem correta. Treina estrutura, essencial para ler.
4. **Transformar** (`transformar`) — afirmativa↔negativa, presente↔passado, formal↔simples. Reforça as formas do N4.

Cada tipo nasce com testes (`node --test`) de avaliação de resposta antes da UI (TDD). A UI de cada um reusa `choice-grid`/card existentes sempre que possível.

---

## 7. Modo de leitura (etapa final do caminho A)

Capacidade que fecha a meta. Entra **depois** de o conteúdo chegar ao N3, mas é desenhado aqui para orientar o currículo.

- **Texto graduado:** passagens curtas (2–6 frases no N4; 1–2 parágrafos no N3), cada uma marcada com o módulo mínimo necessário; só aparecem textos que o aluno "já pode ler".
- **Furigana que desmama:** liga/desliga global; opção "só em kanji novos"; a meta é o aluno ler cada vez com menos apoio.
- **Toque na palavra:** mostra leitura + significado em PT sem sair do texto.
- **Compreensão:** 2–3 perguntas de múltipla escolha por texto (ideia principal, detalhe, inferência simples).
- **No mapa:** aparece como um tipo de parada especial ("Biblioteca" / "Pergaminho") que se abre ao concluir certos módulos; respeita tema claro/escuro e `prefers-reduced-motion`.
- **Conteúdo:** passagens autorais simplificadas usando só vocab/gramática liberados (mesma regra de progressão; validador estende-se a elas). Fontes como notícias fáceis servem de inspiração, reescritas para o nível — não copiadas.

---

## 8. Impacto na arquitetura

Mantém a separação lógica pura ↔ UI e zero dependências de runtime.

| Arquivo | Mudança |
|---|---|
| `content/mod-*.json` | +15 módulos novos (6–25) no formato atual. |
| `content/curriculo.json` | Novas entradas de tronco e ramos, com `requer` e `cenario`. |
| `content/kanji-ref.json` (novo) | Lista de referência Jōyō (leituras + significado) p/ validação e consolidação. |
| `src/engine/session-builder.js` | +4 tipos de desafio (§6), por bloco. |
| `src/modes/` | Telas dos novos tipos; nova tela `reading.js` (§7). |
| `src/engine/reading.js` (novo, puro) | Seleção de textos liberados, lógica de furigana/compreensão. |
| `scripts/validate-content.mjs` | Valida novos tipos, `kanji-ref` e textos de leitura. |
| `src/ui/map.js` | Suporte à parada "Biblioteca" e a mais cenários. |

Cenários novos de mapa conforme sobe: arrozal → mercado → estrada → cidade → biblioteca/dojo.

---

## 9. Faseamento (entregas, cada uma deixa o app usável)

1. **Plano B — fechar o N5.** Módulos 6–10 + módulo `kanji-n5` + ramos previstos. (Já era o próximo passo da jornada.)
2. **Plano N4-α.** Módulos 11–13 + `kanji-ref.json` + módulo `kanji-n4a` + tipos de exercício `conjugar` e `transformar`.
3. **Plano N4-β.** Módulos 14–18 + `kanji-n4b` + `particula` e `ordenar`.
4. **Plano N3-α.** Módulos 19–22 + `kanji-n3a`.
5. **Plano N3-β.** Módulos 23–25 + `kanji-n3b` + ramos de leitura leve.
6. **Plano Leitura.** Modo de leitura (§7) com textos N4 e N3.

Cada plano vira um documento próprio via `superpowers:writing-plans` e é implementado com TDD. Você revisa a lista de vocabulário/gramática de cada bloco antes de eu fechá-lo.

---

## 10. Testes e qualidade

- **Lógica pura (Node):** cada novo tipo de exercício, `reading.js`, regras de progressão estendidas, consolidação de kanji.
- **Validador de conteúdo** roda contra todos os módulos e textos reais; falha o build se um item usar algo não ensinado, se `requer` apontar para id inexistente ou houver ciclo, ou se um kanji aparecer antes de constar em `kanji-ref`.
- **Revisão de japonês (decisão de Eduardo):** o conteúdo é escrito por Claude e entra **sem trava de revisão humana obrigatória**; correções são feitas pontualmente quando um erro for notado (por você, pela professora ou em uso). O **validador automático** segue sendo a rede de segurança estrutural (progressão, referências, kanji fora de ordem) — mas ele não julga se o japonês está *correto*, só se está *consistente*. Isto troca velocidade por um risco maior de erro de japonês passar despercebido; aceito conscientemente (§11).
- **Visual/fluxo:** demonstração no navegador a cada bloco e no modo de leitura.

---

## 11. Riscos

- **Volume e correção do japonês:** ~15 módulos + kanji + textos; erros de japonês são o maior risco. Mitigação: validador + revisão humana por bloco + `kanji-ref` como fonte única de contagem.
- **Escopo que cresce:** do N3 ao N1 há outro tanto de trabalho; por isso N1 é explicitamente fora de escopo e o caminho A é reavaliado (talvez virando C) se formos além.
- **Novos tipos de exercício** podem exigir ajuste de UX (montar frase por toque em celular). Mitigação: começar em múltipla escolha e evoluir.
- **Desempenho/offline:** mais conteúdo aumenta o cache; manter JSON enxutos e carregar módulo sob demanda.

---

## 12. O que fica a cargo do builder (decisões menores)

- Nomes exatos de ids de módulos/itens seguindo o padrão atual (`a<bloco>-<palavra>`).
- Escolha de cenário visual por módulo dentro da paleta existente.
- Tamanho exato da sessão por parada (hoje 12) e proporção de cada tipo de desafio.
- Formato interno de `kanji-ref.json` (campos), desde que sirva a validação e consolidação.

---

## 13. Decisões tomadas com Eduardo (2026-11-12)

1. **Marco:** N3 (ler notícias fáceis e mangá com furigana), não N1 nesta rodada.
2. **Caminho de construção:** A — currículo primeiro; modo de leitura por último.
3. **Kanji:** módulos dedicados de kanji, intercalados no tronco (§5, §3.2).
4. **Revisão de japonês:** sem trava humana obrigatória; confiar no Claude e corrigir pontualmente (§10, §11).
5. **Leitura:** entra só na etapa final (Plano Leitura), sem amostra antecipada no N4.

Nenhuma decisão em aberto. Próximo passo após aprovação: escrever o **Plano B (fechar o N5)** via `superpowers:writing-plans`.
