# Design — Frases extra de N5 (10 novas)

Data: 2026-11-19

## Intenção e porquê
O Eduardo quer praticar mais frases no nível N5. Ele passou 10 frases e uma
lista de 31 kanji. Decisões tomadas na conversa:

- **Kanji:** os 31 kanji pedidos **já são todos ensinados** no jogo (as lições
  ensinam 260 kanji via o campo `kanji`). Nada a fazer neles → foco só nas frases.
- **Onde:** cada frase entra como **exercício novo na parada cuja gramática ela
  pratica** (mantém a progressão), não numa parada nova.

## Objetivos
- Adicionar 10 frases jogáveis, uma por ponto gramatical já existente.
- Passar no validador (`scripts/validate-content.mjs`) sem novos erros.

## Não-objetivos / anti-objetivos
- Não criar parada nova nem novo vocabulário.
- Não ensinar kanji novo (já cobertos).
- Não duplicar exercício já existente (ver nota de duplicatas).

## Convenções seguidas (observadas no conteúdo atual)
- Frases N5 em **kana puro**, números **por extenso** (くじ, しちじ) — 174/175
  frases N5 são assim; `furigana` = `template`.
- Lacuna `{0}` no ponto gramatical da parada; 4 opções, resposta inclusa.
- `usa` referencia vocab do próprio módulo ou de um pré-requisito.

## Nota de duplicatas (frases do Eduardo que já existem)
- #10 `9時から5時まで働きます` já existe como `p21-frase-2` (testa まで). A nova
  testa **から** (exercício diferente, mesma frase).
- #5 `学校に行きます`: `p12-frase-1` já testa **へ**. A nova testa o **verbo**.
- #8 `友達と学校へ行きます`: sem exercício que teste **と** aqui → nova testa と.

## As 10 frases (abordagem acordada)

| # | Parada (lição) | id | template (= furigana) | resposta | opções | pt |
|---|---|---|---|---|---|---|
| 1 | n5-02-desu (lição 1) | p02-frase-9 | わたしはせんせい{0}。 | です | です / でした / じゃありません / ます | Sou professor(a). |
| 2 | n5-02-desu (lição 3) | p02-frase-10 | わたしはがくせい{0}。 | じゃありません | じゃありません / です / でした / じゃありませんでした | Não sou estudante. |
| 3 | n5-06-ka (lição 1) | p06-frase-9 | あなたはせんせいです{0}。 | か | か / ね / よ / わ | Você é professor(a)? |
| 4 | n5-11-masu (lição 2) | p11-frase-9 | ほん{0}よみます。 | を | を / が / に / で | Leio um livro. |
| 5 | n5-12-ir-vir (lição 1) | p12-frase-9 | がっこうに{0}。 | いきます | いきます / きます / かえります / します | Vou à escola. |
| 6 | n5-13-de (lição 1) | p13-frase-9 | うち{0}べんきょうします。 | で | で / に / を / へ | Estudo em casa. |
| 7 | n5-04-no (lição 1) | p04-frase-9 | わたし{0}くるま。 | の | の / は / を / と | Meu carro. |
| 8 | n5-14-to (lição 1) | p14-frase-9 | ともだち{0}がっこうへいきます。 | と | と / に / を / も | Vou à escola com amigos. |
| 9 | n5-11-masu (lição 4 "O dia") | p11-frase-10 | しちじに{0}。 | おきます | おきます / ねます / たべます / みます | Acordo às 7 horas. |
| 10 | n5-21-kara-made (lição 2) | p21-frase-9 | くじ{0}ごじまではたらきます。 | から | から / まで / に / で | Trabalho das 9 às 5. |

Campos fixos de cada frase: `leituras: {}`, `nivel: "N5"`, `furigana` igual ao
`template`. `usa` por frase: #1 [p02-sensei,p02-desu] · #2 [p02-gakusei,
p02-jaarimasen] · #3 [p06-ka,p02-sensei] · #4 [p11-wo,p11-yomimasu] · #5
[p12-ikimasu] · #6 [p13-de,p11-benkyoushimasu] · #7 [p04-no,p04-kuruma] · #8
[p14-to] · #9 [p11-okimasu] · #10 [p21-kara,p13-hatarakimasu].

## O que fica com o implementador
- Inserir cada frase no array `frases` do módulo e o id no array `frases` da
  lição indicada.
- Rodar `node scripts/validate-content.mjs app/content` e a suíte de testes.
