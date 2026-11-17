# Revisão didática do N5 e N4 — Design

Data: 2026-11-16 · Pedido de: Eduardo · Abordagem escolhida: **A (kanji liberado aos poucos + reescrita)**

## 1. Intenção e porquê

O curso está difícil desde os primeiros minutos: as lições temáticas do N5
trazem 7–8 palavras quase todas escritas em kanji e o módulo de kanji
apresenta muitos de uma vez. O aluno se assusta. Queremos um curso **leve e
divertido**, que só aperta quando o aluno já domina o básico, mesmo que isso
exija bem mais aulas para chegar ao fim do N4.

### Metas
- N5: **no máximo 2 kanji novos por aula**; as **primeiras aulas** (alguns
  módulos iniciais) **sem kanji**.
- N4: **no máximo 3 kanji novos por aula**.
- **Cada módulo (tema) = um ponto de gramática do Tofugu** (N5 e N4), com
  explicação curta em português e link "Saiba mais no Tofugu".
- **A 1ª vez numa aula é sempre fácil**; a dificuldade sobe a cada vez que o
  aluno volta a uma aula já concluída (nível de domínio 1→5, já existente).
- Aulas curtas (5–6 itens novos), com cenas do cotidiano e tom leve.

### Não-metas
- N3–N1 (fora desta rodada).
- Mudar loja, moedas, personagem, laterais, pagamentos.
- Mudar o trilho de kana (hiragana/katakana) além da regra de dificuldade
  por nível (1ª vez mais leve).

### Anti-metas (seria fracasso mesmo funcionando)
- Uma palavra aparecer em kanji antes de o kanji ser ensinado.
- A 1ª passada numa aula pedir escrita, frase longa ou produção sem dica.
- Explicações de gramática longas/acadêmicas.

## 2. Referências
- Tofugu Japanese Grammar Index — https://www.tofugu.com/japanese-grammar/
  (~40 pontos de nível N5 com página própria; demais N4+).
- Irodori e Marugoto (Fundação Japão, edições em português pela FJSP):
  comunicativos, A1, por situações do dia a dia, kana primeiro e kanji
  gradual. Usados como inspiração de temas/cenas, não copiados.

## 3. Comportamento

### 3.1 Escrita das palavras: kanji só depois de ensinado
- Todo conteúdo continua sendo escrito com kanji nas fontes (palavras e
  frases com furigana `漢（かん）`).
- Para cada parada, o conjunto de **kanji permitidos** = kanji ensinados nas
  aulas do tronco até aquela parada (inclusive), na ordem do currículo
  (ramos: os do tronco até o seu `requer` + os do próprio ramo até a parada).
- **Palavra**: se todos os kanji dela são permitidos, aparece em kanji (com
  furigana/hover como hoje); senão aparece **inteira em kana**.
- **Frase**: cada grupo `漢字（よみ）` com algum kanji não permitido vira a
  leitura em kana; os demais ficam em kanji.
- Opções de múltipla escolha, pares, cartões e revelação seguem a mesma regra.
- É uma função pura (testável) aplicada na hora de montar a sessão.

### 3.2 Kanji por aula
- Cada aula pode declarar `kanji:` (0–2 no N5, 0–3 no N4). Esses kanji
  entram como itens da aula: cartão de ensino (significado, on/kun), prática
  e escrita (traços KanjiVG). Os módulos de kanji separados (kanji-n5,
  kanji-n4a/b/c) **deixam de existir**: os kanji passam a ser distribuídos
  pelas aulas temáticas, ligados às palavras do tema.
- **Validador** recusa: aula N5 com >2 kanji novos; aula N4 com >3; kanji
  usado numa palavra que precisa estar em kanji sem estar ensinado (não se
  aplica: a palavra cai para kana) — mas recusa kanji declarado sem traços.
- Primeiros módulos do N5 (cerca de 3) não declaram kanji.

### 3.3 Gramática do Tofugu por módulo
- Fonte do módulo ganha `tofugu: <URL>`. O card de gramática mostra título,
  explicação em português simples (3–5 frases curtas, exemplos com as
  palavras do próprio módulo) e o botão "Saiba mais no Tofugu ↗".
- Não copiamos texto do Tofugu; escrevemos explicação própria em português.

### 3.4 Dificuldade por nível de domínio (a 1ª vez é fácil)
O nível da parada **antes** da sessão define a sessão:

| Nível | Como é a sessão |
|---|---|
| 0 (1ª vez) | Ensino de todos os itens novos; prática só de **reconhecimento** (japonês→português, kana→romaji), **3 alternativas**, romaji/furigana visíveis, ligar pares; **sem** escrita, **sem** frases de lacuna; ~8 perguntas |
| 1 | + sentido inverso (português→japonês, romaji→kana), 4 alternativas, frases de lacuna; ~10 |
| 2 | + escrita (kana e kanji da aula), furigana só no hover; ~12 |
| 3+ | + leitura de kanji (kanji→kana), sem romaji na revelação, frases de revisão de aulas anteriores; ~14 |

Vale para kana e temático. Moedas/nível continuam como hoje.

### 3.5 Leveza e diversão
- Cada módulo tem uma **cena** de uma linha (ex.: "Você chegou a Tóquio e
  precisa se apresentar na escola de idiomas"), mostrada no card do módulo.
- Aulas de 5–6 itens novos; frases curtas e reaproveitando palavras já vistas.
- Mensagens de incentivo no fim (já existem; ajustar tom).

## 4. Currículo (estrutura; conteúdo fino fica para o plano)

N5 (≈22 módulos, 4–5 aulas cada, ≈100 aulas). Ponto Tofugu entre parênteses:
1 Saudações (frases prontas, sem gramática formal; sem kanji)
2 Eu sou… (です — /japanese-grammar/desu/; sem kanji)
3 Isto, isso, aquilo (これ・それ・あれ — /kore-sore-are-dore/; sem kanji)
4 De quem é? (の — /particle-no-noun-modifier/)
5 Eu também (も — /particle-mo/)
6 Perguntas (か e palavras interrogativas — /particle-ka/, /question-words/)
7 Aqui e ali (ここ・そこ・あそこ — /koko-soko-asoko-doko/; 前・後 /mae-ushiro/)
8 Tem/há (ある・いる — /iru-aru/)
9 Números e contadores (/numbers-and-counters/)
10 Datas e horas (/date-and-time/)
11 Verbos educados (〜ます e を — /masu/, /particle-wo/)
12 Ir e vir (行く・来る, へ e に — /iku-kuru/, /particle-he/, /particle-ni/)
13 Onde acontece (で — /particle-de/)
14 Com quem (と — /particle-to/)
15 Adjetivos い (/i-adjective/, くない)
16 Adjetivos な (/na-adjective/)
17 Passado (でした, 〜ました, 〜かった — /deshita/, /i-adjective-past-form-katta/)
18 Pedidos (〜てください — /te-form/, /kudasai/)
19 Agora mesmo (〜ている — /verb-continuous-form-teiru/)
20 Desejos (〜たい — /tai-form/)
21 De… até… (から・まで — /particle-kara/, /particle-made/)
22 Conversa natural (ね・よ — /particle-ne/, /particle-yo/)

N4 (≈20 módulos, 4–5 aulas, ≈90 aulas), cada um com um ponto Tofugu N4:
forma ない; forma た (simples); forma de dicionário/plain; potencial;
volitiva; condicionais ば / たら / なら; passiva; causativa; てみる; ておく;
ながら; そう (aparência); つもり; あげる・くれる・もらう; すぎる; やすい・にくい;
かもしれない; とき; ことがある; ので・のに・けど; し; なる; まだ・もう.
(URLs exatas do índice Tofugu.)

Vocabulário: reaproveitar as palavras já escritas (N5 e conteudo/n4),
redistribuídas pelos temas acima, mais palavras novas onde faltar.

## 5. Abordagens consideradas
- **A — kanji liberado aos poucos + reescrita (escolhida)**: regra de kanji
  garantida por código/validador, gramática Tofugu por módulo, dificuldade
  por nível. Mais trabalho, mas cumpre tudo.
- B — reescrever tudo em kana à mão: mesmo trabalho, regra frágil (erro
  humano). Descartada.
- C — só suavizar o conteúdo atual: não resolve excesso de itens nem ordem
  gramatical. Descartada.

## 6. Restrições
- Sem build; vanilla JS; conteúdo gerado pelo gerador de fontes compactas.
- Testes (`node --test`) e validador devem passar; catálogo de moedas
  regenerado e aplicado no Supabase.
- Progresso existente: o N5 temático e o N4 viram uma trilha nova, linear por
  gramática, com ids novos; **o progresso nessas lições zera** (decidido com o
  Eduardo). Hiragana, katakana, moedas, itens e inventário permanecem.
- Economia de tokens: fontes compactas; nada de JSON escrito à mão.

## 7. Decisões tomadas com o Eduardo
- Escopo N5 + N4; gramática do Tofugu nos dois.
- Máx. 2 kanji/aula no N5; só as primeiras aulas sem kanji.
- Dificuldade sobe só depois da 1ª conclusão.
- Abordagem A.
- Progresso nas lições temáticas antigas (N5 temático e N4) pode zerar.

## 7b. Decisões do builder (Claude), para o Eduardo conferir
- **Trilha linear, sem ramos**: o ramo Profissões é absorvido como tema de
  um módulo; cada módulo tem cena e cenário de mapa próprios.
- **N4 = módulos nomeados pelo ponto gramatical** (como o N5), cada um com
  uma cena temática; palavras de conteudo/n4 reaproveitadas.
- **Meta de kanji**: os kanji dos atuais kanji-n5 (24) e kanji-n4a/b/c (169).
  Aula do N5 só ensina kanji de nível N5 (猫, 犬… ficam em kana até o N4).
  O validador acusa kanji da meta nunca ensinado.
- **Entrega em partes**: (1) motor — filtro de kanji, dificuldade por nível,
  card Tofugu, validador; (2) conteúdo N5; (3) conteúdo N4.
- **Supabase**: o Claude aplica o catálogo de moedas regenerado, como antes.

## 8. Fica a cargo do builder
- Palavras exatas, emojis, frases e cenas de cada aula.
- Limite N4 de 3 kanji/aula (proposta minha).
- Detalhes visuais do card de gramática e da cena.
- Como dividir o trabalho em partes testáveis.
