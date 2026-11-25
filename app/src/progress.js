// Estado de progresso do estudo — funções puras e imutáveis.
// Depende só de srs.js. `now` é timestamp em ms.
import { nextBox, intervalForBox } from './srs.js';

const DIA_MS = 86400000;
const MASTER_BOX = 4;

export function emptyProgress() {
  return { cards: {}, settings: { romaji: true, tema: 'auto', som: false }, paradas: {} };
}

// ---- Paradas da jornada ----
export const PASS_PCT = 80;

// Situação de uma parada. Estados antigos, sem "paradas", contam como nunca tentados.
// Domínio de uma parada: cada vez que ela é feita com aprovação, o nível sobe
// (até NIVEL_MAX). Estados antigos sem contagem: concluída = nível 1.
export const NIVEL_MAX = 5;
export function nivelDe(info) {
  return Math.min(NIVEL_MAX, info.vezes || (info.concluida ? 1 : 0));
}

export function stopInfo(state, stopId) {
  const p = (state.paradas || {})[stopId];
  if (!p) return { concluida: false, melhorPct: 0, tentada: false, vezes: 0 };
  return { concluida: !!p.concluida, melhorPct: p.melhorPct || 0, tentada: true, vezes: p.vezes || 0 };
}

// Registra o resultado de uma sessão numa parada (imutável).
// Conclui com pct >= 80 e se todos os itens da parada já foram vistos (cobriuTudo).
// Uma parada concluída nunca volta atrás; melhorPct guarda o maior valor; vezes
// conta as sessões aprovadas depois de concluída (domínio).
export function recordStop(state, stopId, pct, cobriuTudo = true) {
  const antes = stopInfo(state, stopId);
  const concluida = antes.concluida || (pct >= PASS_PCT && cobriuTudo);
  const base = antes.vezes || (antes.concluida ? 1 : 0);
  const parada = {
    concluida,
    melhorPct: Math.max(antes.melhorPct, pct),
    vezes: concluida && pct >= PASS_PCT ? base + 1 : base,
  };
  return { ...state, paradas: { ...(state.paradas || {}), [stopId]: parada } };
}

// Marca paradas como CONCLUÍDAS diretamente (sem a trava de pct/cobriuTudo) —
// usado pelo teste de nivelamento para liberar unidades. Imutável.
export function marcarConcluidas(state, stopIds) {
  const paradas = { ...(state.paradas || {}) };
  for (const id of stopIds) {
    const ant = paradas[id] || {};
    paradas[id] = { concluida: true, melhorPct: Math.max(ant.melhorPct || 0, 100), vezes: Math.max(ant.vezes || 0, 1) };
  }
  return { ...state, paradas };
}

// Semeia cards de SRS para itens ainda SEM card, numa caixa inicial alta e com
// dueAt no futuro (não inunda a fila de revisão). Não sobrescreve cards existentes.
export function semearCards(state, itemIds, box = 2, now = Date.now()) {
  const cards = { ...state.cards };
  for (const id of itemIds) {
    if (cards[id]) continue;
    cards[id] = { box, dueAt: now + intervalForBox(box) * DIA_MS, acertos: 0, erros: 0, ultimaVez: now };
  }
  return { ...state, cards };
}

// Registra um resultado para um item e devolve um NOVO estado (não muta o anterior).
export function recordResult(state, itemId, correct, now) {
  const atual = state.cards[itemId] || { box: 0, dueAt: 0, acertos: 0, erros: 0 };
  const box = nextBox(atual.box, correct);
  const card = {
    box,
    dueAt: now + intervalForBox(box) * DIA_MS,
    acertos: atual.acertos + (correct ? 1 : 0),
    erros: atual.erros + (correct ? 0 : 1),
    ultimaVez: now,
  };
  return {
    ...state,
    cards: { ...state.cards, [itemId]: card },
  };
}

export function isMastered(state, itemId) {
  const card = state.cards[itemId];
  return !!card && card.box >= MASTER_BOX;
}

// Fração (0..1) de itens dominados numa lista. Lista vazia → 0.
export function aulaProgress(state, itemIds) {
  if (itemIds.length === 0) return 0;
  const dominados = itemIds.filter((id) => isMastered(state, id)).length;
  return dominados / itemIds.length;
}

// ---- Registro de uso (estatísticas) ----
// Vale para todos; as telas de estatística completas são do Premium.
export const MAX_SESSOES = 1000;
export const TETO_PERGUNTA_S = 90;

// Dia no fuso do aparelho, AAAA-MM-DD.
export function diaLocal(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Segundos de uma sessão a partir do tempo gasto em cada pergunta; cada uma
// conta no máximo TETO_PERGUNTA_S (o aluno que saiu da tela não infla o tempo).
export function segundosSessao(porPergunta) {
  return Math.round(porPergunta.reduce((s, x) => s + Math.min(TETO_PERGUNTA_S, Math.max(0, x)), 0));
}

// Guarda uma sessão { t, parada, segundos, acertos, total, porTipo } e soma o tempo do dia.
export function registrarSessao(state, sessao) {
  const s = { porTipo: {}, ...sessao };
  const dia = diaLocal(s.t);
  const tempo = { ...(state.tempo || {}) };
  tempo[dia] = (tempo[dia] || 0) + (s.segundos || 0);
  const sessoes = [...(state.sessoes || []), s].slice(-MAX_SESSOES);
  return { ...state, sessoes, tempo };
}

// Guarda o resultado de um simulado (últimos 200).
export function registrarSimulado(state, resultado) {
  return { ...state, simulados: [...(state.simulados || []), resultado].slice(-200) };
}
