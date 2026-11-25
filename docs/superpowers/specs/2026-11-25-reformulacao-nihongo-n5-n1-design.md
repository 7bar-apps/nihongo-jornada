# Reformulação do Nihongo no tabi (N5 → N1) — Design

Data: 2026-11-25 · Pedido de: Eduardo · Abordagem escolhida: **Caminho A — manter JS puro e repaginar**

---

## 1. Intenção e porquê

O app hoje é um PWA em JavaScript puro, tema samurai, hospedado na Vercel,
cobrindo só **N5 e N4**, com um visual pseudo-3D e um plano **Premium** que
bloqueia simulados, estatísticas e treino de erros.

Eduardo quer transformá-lo numa experiência de aprendizado **no estilo
Duolingo** (com identidade própria, sem usar marca/mascote/assets do Duolingo),
**de estudo 100% gratuito**, que leve o aluno do **N5 ao N1** com o objetivo
final de **ser aprovado no JLPT**. O estudo deve ser leve, divertido, mobile-first,
e longo o bastante para levar meses de prática consistente.

O trabalho é feito **em etapas**, preservando o progresso salvo dos usuários, e
ao fim de cada etapa mostramos o que mudou e o que falta.

## 2. Metas

- **Estudo totalmente gratuito e sem limites:** todas as lições de N5 a N1,
  sem vidas/energia, sem limite diário, sem paywall no caminho de aprendizado.
- **Visual flat/cartoon** com identidade própria: fundo claro, cores vivas para
  ações, cantos arredondados, "sombra sólida" que afunda ao toque, barra de
  feedback deslizante, barra de progresso no topo da lição, modo escuro opcional.
- **Mascote samurai original** com várias expressões (feliz, comemorando, triste,
  pensativo) para feedback.
- **Trilha vertical** Nível → Unidade → Lição, cada unidade com tema e uma
  revisão final ("desafio do dojo").
- **Curso longo e completo** alinhado ao JLPT (vocabulário, kanji, gramática,
  leitura e escuta), com conteúdo em arquivos de dados por nível, expansível.
- **Tipos de exercício misturados** em cada lição (ver §7).
- **Simulados** completos para N5–N1 em modo prova com cronômetro e relatório
  por seção.
- **Motivação:** streak, XP, metas diárias configuráveis, conquistas samurai;
  revisão espaçada automática dos erros e do vocabulário/kanji.
- **Teste de nivelamento** para pular unidades já dominadas.

## 3. Não-metas

- **Migração de framework.** Permanece JavaScript puro (ES modules, sem build),
  conforme Caminho A. Preact/componentização fica como porta aberta para o futuro,
  fora desta reformulação.
- **Reescrever o motor que já funciona** (SRS, gating de kanji, construtor de
  sessão, traçado de kanji, pares, fill, simulado). Reaproveitamos tudo e
  estendemos.
- **Remover a economia de moedas/loja/itens nem as doações.** Elas continuam, e a
  compra de itens e as doações **continuam pagas** (Mercado Pago).
- **Tornar os simulados gratuitos.** Simulados seguem **Premium** (ver §5).
- **Imagens fotográficas pesadas** para o MCQ "com imagem": usamos emoji/ilustração
  SVG leve (mobile-first, offline), não bancos de fotos.

## 4. Anti-metas (seria fracasso mesmo "funcionando")

- Perder o progresso salvo de quem já estuda (cards de SRS, moedas, inventário).
- Qualquer bloqueio pago **no caminho de estudo** (lições, revisão, stats, treino).
- Uma palavra aparecer em kanji antes de o kanji ser ensinado (regra já existente,
  mantida).
- Conteúdo de N3–N1 com japonês errado (leitura on/kun incorreta, frase não
  natural). Qualidade do conteúdo é o maior risco — ver §9.
- App que fica pesado/lento no celular ou quebra offline.

## 5. Modelo de negócio (decidido com o Eduardo)

| O quê | Como fica |
|---|---|
| **Todo o aprendizado** (lições N5→N1, vocab, gramática, kanji, leitura, escuta) | **Grátis, ilimitado.** "Ser Premium ou não" não muda nada no estudo. |
| **Estatísticas completas** e **Treino de erros** | **Liberados de graça** (eram Premium; deixam de ser). |
| **Loja / itens / equipamentos** | **Pagos** (Mercado Pago), como hoje. Também ganháveis com moedas do estudo. |
| **Doações** | Mantidas. Botão **discreto** no perfil e ao concluir uma unidade. |
| **Simulados (N5–N1)** | **Premium** (pagos). |
| **Teste de nivelamento** (pular unidades) | **Premium** (reusa o motor de prova). |

Ou seja: o Premium deixa de bloquear estudo/stats/treino; sua **única** função
passa a ser **liberar os simulados** (o dobro de Mon no fim da lição pode ser
mantido como bônus de apoiador — decisão do builder, ver §11).

## 6. Estrutura do curso

### 6.1 Hierarquia Nível → Unidade → Lição
Hoje `curriculo.json` tem uma lista plana de **módulos**; cada módulo já tem
`licoes` (4–5) e um `nivel`. Formalizamos sem reescrever o motor:

- **Nível** = N5, N4, N3, N2, N1 (campo `nivel`, já existe).
- **Unidade** = o atual **módulo** (tema + cena + cenário). Ganha agrupamento
  visual por nível na trilha e um **Desafio do Dojo** (revisão final da unidade —
  o construtor de sessão já tem a flag `desafio`).
- **Lição** = a atual **licao** dentro do módulo.

Isso mantém os ids existentes e, portanto, o progresso. A "trilha vertical" é a
reapresentação da jornada atual (hoje já é um mapa de nós) como caminho vertical
agrupado por Nível/Unidade.

### 6.2 Escala alvo (JLPT)
- N5 e N4: completar/ajustar o que já existe para boa cobertura JLPT.
- N3, N2, N1: **novos**, com muitas unidades (meta de "longo"); nos níveis altos,
  caminhamos para **dezenas de unidades por nível**, 5–8 lições cada. O número
  exato de cada nível é definido na etapa de conteúdo a partir das listas JLPT;
  a arquitetura não impõe limite.
- Cobertura por nível: vocabulário, kanji, gramática, leitura e escuta.

### 6.3 Teste de nivelamento
Novo modo (**Premium**, junto dos simulados) que avalia o aluno em amostras de um
nível e **marca unidades como concluídas** para liberar o avanço, sem precisar
refazê-las, **semeando cards de SRS** do conteúdo pulado (§13b). Reusa o motor de
sessão/simulado. O caminho de estudo normal segue grátis; o nivelamento é atalho
opcional.

## 7. Tipos de exercício

Cada lição **intercala** tipos (vocab, gramática, kanji, leitura, escrita), em vez
de separar por tipo — o construtor de sessão já faz isso. O que já existe e o que
é novo:

| Tipo | Estado |
|---|---|
| Múltipla escolha com imagem (vocab) | **Existe** (usa emoji; "imagem" = emoji/SVG) |
| Completar a frase (palavra/partícula) | **Existe** (`fill`) |
| Montar a frase arrastando blocos (jp→pt e pt→jp) | **Novo** (`montar`) |
| Leitura de kanji (on/kun + significado) | **Existe** (`reading`); reforçar on/kun |
| Escrita: digitar kana/romaji + traçar kanji | **Existe** (`escrever`, canvas de traços) |
| Associar pares (kanji↔significado, palavra↔leitura) | **Existe** (`pares`) |
| Áudio: ouvir e escolher/transcrever (TTS) | **Existe** (`speak.js`) |
| Leitura de textos com perguntas de compreensão | **Novo** (`leitura`); textos crescentes a partir do N3 |
| Furigana opcional, desligável conforme avança | **Existe** (`settings.romaji`); estender |

## 8. Visual e identidade (design system)

- **Base clara:** fundo branco/off-white; verde saturado para acerto e botão
  principal; vermelho suave para erro; azul, amarelo e laranja de apoio.
  **Modo escuro opcional** via tokens CSS + `prefers-color-scheme` + alternância
  nos ajustes.
- **Tipografia:** fonte arredondada para o português (Nunito / Varela Round) e
  japonesa legível com bom kanji/furigana (Noto Sans JP ou M PLUS Rounded 1c).
  Tamanhos generosos, bom espaçamento.
- **Componentes:** opções em cartões/botões de cantos bem arredondados, borda
  visível e **sombra sólida inferior que afunda ao toque**; grade/lista com
  espaçamento amplo, mobile-first.
- **Lição:** botão grande **"Verificar"** fixo no rodapé; ao responder, uma **barra
  de feedback desliza de baixo** (verde/vermelha) com a resposta correta e
  explicação curta; **barra de progresso** no topo; animações leves e **sons
  opcionais** de acerto/erro.
- **Mascote:** um **samurai original** (ou animal samurai) em SVG, com expressões
  (feliz, comemorando, triste, pensativo), usado no feedback e no fim da lição.
  Abandona-se o visual pseudo-3D.

## 9. Conteúdo: geração e validação (o maior risco)

O conteúdo é o item mais longo e arriscado. Regras:

- Mantém-se o pipeline atual: **fontes compactas → gerador → JSON por nível →
  validador** (`node --test`). Nada de JSON gigante escrito à mão.
- Conteúdo autorado a partir de **listas JLPT curadas** (vocabulário e kanji por
  nível) e de pontos gramaticais por nível (índice Tofugu para N5/N4; equivalentes
  para N3–N1).
- **Validação:** o validador recusa erros estruturais (kanji sem traços, palavra em
  kanji não ensinado, etc.). Para leitura on/kun e naturalidade, acrescenta-se
  verificação programática onde possível + **conferência humana por amostragem**.
- Estratégia detalhada de sourcing fica para o **plano** da etapa de conteúdo.

## 10. Abordagens consideradas

- **A — Manter JS puro e repaginar (escolhida).** Baixo risco; preserva motor,
  testes e progresso; entrega rápida; foco sobra para o conteúdo. Contra: JS puro
  exige disciplina conforme cresce.
- **B — Migrar para framework (React/Next).** Melhor componentização, mas joga
  fora UI e testes que funcionam, alto risco de regressão e de quebrar o progresso,
  e atrasa meses o valor real. Descartada.
- **C — Híbrido (Preact/lit só nas telas novas).** Ganho pequeno para o tamanho
  atual, com dois paradigmas convivendo. Descartada por ora (porta aberta no futuro).

## 11. Constraints (restrições)

- **Sem build**, JavaScript puro (ES modules), PWA, deploy na **Vercel**,
  **mobile-first** e funcionando offline.
- **Testes `node --test` e validador de conteúdo devem continuar passando**;
  catálogo de moedas regenerado/aplicado no Supabase quando o conteúdo muda.
- **Supabase** protegido por RLS; chave pública versionada, chave secreta só no
  servidor (como hoje).
- **Progresso preservado:** cards de SRS (por id de item), moedas, inventário,
  personagem, hiragana/katakana. Ids de item e de parada **mantidos** sempre que
  possível; qualquer reset de alguma lição é decisão explícita do Eduardo.
- **Economia de tokens** na autoria de conteúdo: fontes compactas.

## 12. Etapas de entrega

Ao fim de **cada** etapa: mostrar o que mudou e o que falta. Cada etapa vira seu
próprio plano (skill de planos) antes de codar.

**Etapa 1 — Liberar o estudo (remover pagamento do caminho de aprendizado).**
- Tirar o gate Premium de **estatísticas** (`stats.js`) e **treino de erros**
  (`session.js`).
- Manter o gate Premium **só nos simulados**; manter loja/itens/doações pagos.
- Adicionar **botão de doação discreto** no perfil e ao concluir uma unidade.
- Ajustar textos do Premium para refletir "Premium = simulados".
- *Entregável:* estudo 100% livre; Premium reduzido a simulados; sem regressão.

**Etapa 2 — Novo design system e componentes.**
- Tokens de cor (claro + escuro), tipografia (Nunito/Varela Round + Noto Sans JP /
  M PLUS Rounded 1c), reescrita do `styles.css` para flat/cartoon.
- Mascote SVG com expressões; cartões com sombra que afunda; botão "Verificar"
  fixo; barra de feedback deslizante; barra de progresso; sons opcionais; modo
  escuro; trilha vertical.
- *Entregável:* a experiência atual repaginada, sem mudar o conteúdo.

**Etapa 3 — Novos tipos de exercício.**
- `montar` (arrastar blocos, jp↔pt) e `leitura` (texto + perguntas) no construtor
  de sessão; reforçar on/kun no `reading` e a transcrição de áudio.
- *Entregável:* lições com a variedade completa de exercícios, misturados.

**Etapa 4 — Conteúdo por nível.**
- Formalizar Nível→Unidade→Lição + Desafio do Dojo; completar N5/N4 para cobertura
  JLPT; criar N3, N2 e N1 em arquivos de dados por nível; **teste de nivelamento**.
- Revisão espaçada já cobre erros/vocabulário/kanji; ajustar conforme o volume.
- *Entregável:* curso longo e completo, nível a nível (N3, depois N2, depois N1).

**Etapa 5 — Simulados N3 a N1.**
- Adicionar `FORMATO` e banco de questões para N3, N2 e N1 (seções oficiais:
  conhecimento da língua [vocab+gramática], leitura, escuta); modo prova com
  cronômetro e relatório por seção com pontuação estimada e aprovação (já existe
  para N5/N4; estender). Simulados seguem Premium.
- *Entregável:* simulados completos de todos os níveis.

## 13b. Resoluções da revisão (decisões do builder — conferir)

Revisão do design (subagente) levantou 4 pontos; dois são minhas decisões, dois
são do Eduardo (ver §14).

- **Carregamento de conteúdo em escala (minha decisão).** Hoje `content.js`
  `loadBundle()` baixa **todos** os módulos no boot. Com dezenas de unidades por
  nível isso fica pesado no celular. Decisão: migrar para **carregamento por nível
  / sob demanda** (lazy), com o service worker guardando os níveis já visitados
  para offline. Funcionalidades que hoje varrem o bundle inteiro (SRS de revisão,
  simulado, treino) passam a operar sobre os níveis carregados + o progresso
  (que já tem os ids). Fica no plano da Etapa 4 (quando o volume cresce).
- **Pular unidade semeia SRS (minha decisão).** O teste de nivelamento, ao marcar
  uma unidade como concluída, **também cria cards de SRS** (caixa inicial) para o
  vocabulário/kanji daquela unidade — senão o conteúdo pulado nunca entraria na
  revisão espaçada nem contaria nas estatísticas, o que iria contra a meta JLPT.
- **Premium é só no cliente (confirmado).** A RLS do Supabase na tabela `progress`
  é apenas "cada um vê o seu"; não há trava de Premium no servidor para stats nem
  treino. Logo a Etapa 1 é remoção de travas de front-end, baixo risco.
- **"Desafio do Dojo" já existe no motor** (`journey.js` gera um nó `-desafio` por
  módulo): formalizá-lo visualmente **não re-tranca** o progresso salvo de ninguém.

## 14. Decisões tomadas com o Eduardo (revisão)

1. **Textos de leitura N3–N1 são japonês natural (estilo prova) com furigana**,
   desligável conforme o aluno avança, **isentos** da trava estrita de "sem kanji
   antes de ensinado". A trava continua valendo para palavras soltas e frases
   curtas. O novo tipo `leitura` tem schema e validador próprios para isso.
2. **O teste de nivelamento é Premium**, junto dos simulados (reusa o mesmo motor
   de prova). O caminho de estudo normal continua grátis — o nivelamento é um atalho
   opcional.

## 13. Fica a cargo do builder

- Nome e desenho do mascote; paleta exata e tokens; escolha final das fontes.
- Detalhes visuais da barra de feedback, da trilha vertical e do Desafio do Dojo.
- Implementação concreta de `montar` e `leitura` e sua intercalação na sessão.
- Palavras, kanji, frases, textos e cenas de cada lição (dentro das listas JLPT).
- Número de unidades/lições por nível, a partir das listas JLPT.
- Se mantém o bônus de ×2 Mon para apoiador Premium ou não.
- Estratégia fina de sourcing e validação de conteúdo N3–N1 (no plano da Etapa 4).
- Como dividir cada etapa em partes testáveis.
