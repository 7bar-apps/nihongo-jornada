# Escrita de kanji (guiada) e Romaji no hover — Design

**Data:** 2026-11-13
**Autor:** Eduardo (edu.franca13@gmail.com) + Claude
**Status:** Em revisão
**Contexto:** Estende a jornada do samurai (ver `2026-11-12-jornada-samurai-design.md` e `2026-11-12-curriculo-ate-n3-design.md`). São **duas funcionalidades** pedidas juntas, independentes entre si; podem virar dois planos de implementação.

---

## Parte A — Romaji no hover (mudança pequena)

### Intenção
Hoje o romaji só aparece quando o autor digita entre parênteses no texto (ex.: "です (desu)"), o que polui. O aluno quer ver o romaji **ao passar o mouse (PC) ou tocar (celular)** sobre uma palavra japonesa.

### Decisões (de Eduardo)
- **Onde:** só nos **itens que já têm romaji nos dados** — vocabulário (card de ensino e desafios) e as frases de exemplo. **Não** mexe no texto livre da explicação de gramática.
- **Gesto:** hover no PC, toque no celular (mesma função, gesto certo em cada um). Minha proposta, aceita.
- **Relação com o interruptor global de romaji:** quando o romaji está **ligado**, ele já aparece como hoje. Quando está **desligado**, o hover/toque **revela sob demanda** — a muleta opcional.

### Como funciona
- Um helper puro `romajiHint(textoJp, romaji)` devolve HTML: `<span class="romaji-hint" data-romaji="…" tabindex="0">texto</span>`. Sem romaji → devolve o texto escapado sem marcação.
- CSS mostra o romaji num balão (`::after` com `content: attr(data-romaji)`) em `:hover` e `:focus`. No celular, um toque dá foco/alterna o balão (um pequeno handler delega o toque; um segundo toque/tocar fora fecha).
- Aplicado onde há dado de romaji: card de ensino do item, enunciados de desafio que mostram a palavra, e a linha japonesa dos exemplos do card de gramática (as frases têm `romaji`).
- Respeita tema claro/escuro e `prefers-reduced-motion` (sem animação de balão se reduzido).

### Limpeza de conteúdo
Com o hover disponível, remover o "(desu)" e similares embutidos nos textos de `explicacao_pt` é opcional e fica a seu critério — não é necessário para a feature. (Fora do escopo automático; posso fazer numa passada depois.)

### Fora de escopo
- Romaji por palavra no **texto livre** da explicação (exigiria segmentar japonês arbitrário). Pode entrar depois com conversão automática kana→romaji.

### Testes
- `romajiHint` puro (Node): com romaji → marca; sem romaji → texto limpo; escapa HTML.
- Visual: hover no PC e toque no celular revelam/fecham o balão.

---

## Parte B — Escrita de kanji guiada (projeto)

### Intenção
O aluno deve **escrever à mão** os kanji que aprende, começando pelos **24 kanji do módulo `kanji-n5`**. Estilo **guiado**, sem correção automática pesada: o aluno **traça sobre uma sombra** do kanji, ou **completa os traços que faltam**. A ordem dos traços vem do **KanjiVG**.

### Critérios de sucesso
- Numa parada de escrita do `kanji-n5`, o aluno desenha o kanji com o dedo/mouse, seguindo a ordem correta dos traços.
- Dois tipos de exercício, sorteados:
  1. **Traçar sobre a sombra** — o kanji inteiro aparece apagado; o aluno traça por cima, traço a traço, na ordem.
  2. **Completar traços faltantes** — alguns traços já vêm desenhados; o aluno desenha os que faltam, na ordem.
- Funciona **offline** e no **celular** (toque), sem travar a rolagem da página ao desenhar.
- Conclusão por **conferência leve** (o traço passou perto do modelo, na direção certa) com tolerância generosa; nunca uma reprovação dura — sempre dá para repetir o traço.

### Não-objetivos
- Reconhecimento "mágico" de escrita livre (ML).
- Correção rígida de qualidade caligráfica.
- Escrita dos kanji embutidos no vocabulário temático nesta etapa (só o módulo `kanji-n5` agora; expansível depois).

### Dados: KanjiVG
- Fonte: **KanjiVG** (licença **CC BY-SA**; atribuição incluída no app). Dá, por kanji, os **caminhos SVG de cada traço na ordem correta**.
- `scripts/fetch-strokes.mjs` (dev): baixa do KanjiVG apenas os kanji usados (os 24 de `kanji-n5`) e grava `app/content/strokes.json` no formato `{ "日": { "vb": [0,0,109,109], "tracos": ["M…","M…"] }, … }` (viewBox + lista de paths de traço, em ordem).
- **Risco/decisão:** se este ambiente não tiver rede para baixar o KanjiVG, os caminhos dos 24 kanji entram manualmente a partir do dataset. Em qualquer caso, `strokes.json` é versionado e o app não depende de rede.
- O validador de conteúdo passa a avisar se um kanji de `kanji-n5` não tiver entrada em `strokes.json`.

### Arquitetura
Mantém a separação lógica pura ↔ UI e zero dependências de runtime.

| Arquivo | Responsabilidade |
|---|---|
| `app/content/strokes.json` (novo) | Caminhos de traço por kanji (KanjiVG). |
| `app/src/engine/stroke.js` (novo, puro) | `strokeOk(pontosDesenhados, caminhoAlvo, opts)` → aceita/recusa um traço por proximidade de início/fim e direção, com tolerância; amostragem de um path SVG em pontos; qual traço mostrar/esconder por modo. |
| `app/src/ui/write-canvas.js` (novo, DOM) | Área de desenho SVG/Canvas: desenha a sombra e os traços-modelo, captura o traço do ponteiro (toque/mouse), chama `stroke.js`, avança traço a traço, dá feedback visual. |
| `app/src/engine/session-builder.js` (alterado) | Novo tipo de desafio `escrever` para itens com kanji e com dados de traço; sorteia entre "sombra" e "faltantes". |
| `app/src/modes/session.js` (alterado) | Renderiza o desafio `escrever` com `write-canvas`; conclui quando todos os traços são aceitos; conta como acerto na parada. |
| `scripts/validate-content.mjs` (alterado) | Valida `strokes.json` e a cobertura dos kanji de `kanji-n5`. |
| `scripts/fetch-strokes.mjs` (novo, dev) | Baixa/gera `strokes.json`. |

### Fluxo do desafio de escrita
1. Mostra o kanji-alvo (significado + leitura), o quadriculado de guia e a sombra (ou os traços iniciais, no modo "faltantes").
2. O aluno desenha o traço atual; `stroke.js` confere com tolerância generosa: início e fim perto dos do modelo e direção coerente. Aceito → fica verde e avança; quase → deixa repetir sem punir.
3. Ao completar todos os traços, o desafio é concluído (conta como 1 acerto na sessão da parada).
4. Botão "ver ordem" reexibe a animação/numeração dos traços a qualquer momento.

### Integração na jornada
- O módulo `kanji-n5` passa a incluir desafios de `escrever` na prática da parada (misturados com os de reconhecimento `reading`/`jp-pt`), para cada kanji da lição.
- **Decisão (a confirmar):** escrita **dentro da mesma parada** do kanji (prática mista), em vez de uma parada separada só de escrita. Mais integrado; menos paradas novas no mapa.

### Approaches considerados (escrita)
| Caminho | Ideia | Escolha |
|---|---|---|
| **Guiado + conferência leve** ✅ | Sombra/faltantes com checagem generosa de traço (início/fim/direção). | **Escolhido.** É o que você descreveu; entrega escrita de verdade sem o ajuste fino da correção rígida. |
| Só autoavaliação | Aluno traça e marca "acertei/errei" sozinho, sem checagem. | Mais simples, mas sem nenhum retorno objetivo; a conferência leve custa pouco mais e orienta melhor. |
| Correção rígida (KanjiVG completo) | Validação precisa de cada traço, tolerância fina. | Fora de escopo agora (seu pedido afasta a correção pesada); pode evoluir a partir de `stroke.js`. |

### Casos de borda
- Kanji sem entrada em `strokes.json`: o item não gera desafio de `escrever` (cai nos de reconhecimento); o validador avisa.
- Tela pequena/pouca precisão: tolerância generosa; "ver ordem" sempre disponível; nunca trava o avanço (sempre dá para repetir).
- `prefers-reduced-motion`: sem animação de traço; mostra a numeração estática.
- Desenho não deve rolar a página: o canvas captura o toque (touch-action: none na área).

### Testes
- **Puro (Node):** `stroke.js` — aceitar um traço que segue o modelo; recusar um invertido/fora; amostragem de path; sequência de traços mostrados por modo (sombra vs faltantes). `session-builder`: item de kanji com dados de traço gera desafio `escrever`; sem dados, não gera.
- **Validador:** roda contra `kanji-n5` + `strokes.json`.
- **Visual/fluxo:** no navegador (PC e celular) traçar sobre a sombra e completar faltantes; offline.

### Faseamento sugerido
1. **Plano Romaji-hover** (Parte A) — pequeno, entrega rápida e isolada.
2. **Plano Dados de traço** — `strokes.json` dos 24 kanji + `fetch-strokes.mjs` + validação.
3. **Plano Escrita** — `stroke.js`, `write-canvas`, tipo `escrever`, integração na sessão do `kanji-n5`.

### Riscos
- **Acesso ao KanjiVG** para gerar `strokes.json` (rede): mitigado versionando o arquivo; se faltar rede, os 24 kanji entram manualmente.
- **UX de desenho no celular** (precisão do dedo): tolerância generosa, guia e "ver ordem"; começar simples e ajustar.
- **Tamanho do bundle**: 24 kanji de traço é leve; o service-worker cacheia.

---

## Decisões em aberto
Nenhuma estrutural. A confirmar na entrega: escrita na mesma parada do kanji (vs parada separada) e o faseamento acima.
