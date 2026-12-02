// Estatísticas do aluno — lógica pura, sem DOM. Base da tela de Progresso
// (Premium) e do treino dos erros. Usa progress.cards (acertos/erros/box/dueAt
// por item), progress.sessoes e progress.tempo.

// Tipo de exercício de um desafio (para o acerto por tipo).
export const TIPOS_EXERCICIO = {
  traducao: 'Tradução', kana: 'Kana', leitura: 'Leitura de kanji', lacuna: 'Frases (lacuna)',
  escrita: 'Escrita', pares: 'Ligar pares', cartao: 'Cartões',
  montar: 'Montar frase', compreensao: 'Leitura de texto', digitacao: 'Digitar em japonês',
};
export function tipoExercicio(d) {
  if (!d) return 'outro';
  if (d.kind === 'digitar') return 'digitacao';
  if (d.kind === 'fill') return 'lacuna';
  if (d.kind === 'montar') return 'montar';
  if (d.kind === 'leitura') return 'compreensao';
  if (d.kind === 'escrever' || d.kind === 'escrever-palavra') return 'escrita';
  if (d.kind === 'pares') return 'pares';
  if (d.kind === 'flash') return 'cartao';
  if (d.lado === 'reading') return 'leitura';
  if (d.lado === 'kana-romaji' || d.lado === 'romaji-kana') return 'kana';
  return 'traducao';
}

const DIA = 86400000;
const MASTER_BOX = 4;
const diaDe = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Cada caractere/palavra com acertos, erros, % de acerto (null se nunca visto) e situação.
export function statsCaracteres(itens, cards = {}) {
  return itens.map((it) => {
    const c = cards[it.id];
    const acertos = (c && c.acertos) || 0, erros = (c && c.erros) || 0;
    const n = acertos + erros;
    return {
      id: it.id,
      glifo: it.char || it.kanji || it.kana,
      leitura: it.char ? it.romaji : it.kana,
      pt: it.pt || '',
      acertos, erros,
      pct: n ? Math.round((acertos / n) * 100) : null,
      situacao: !c ? 'novo' : (c.box || 0) >= MASTER_BOX ? 'dominado' : 'aprendendo',
    };
  });
}

export function contagemSituacao(lista) {
  const r = { dominado: 0, aprendendo: 0, novo: 0 };
  for (const x of lista) r[x.situacao] += 1;
  return r;
}

// Itens que você mais erra: só os que já erraram, por taxa de erro e depois por nº de erros.
export function piores(cards = {}, itens, n = 10) {
  return itens
    .map((it) => ({ it, c: cards[it.id] }))
    .filter(({ c }) => c && c.erros > 0)
    .map(({ it, c }) => ({ ...it, taxa: c.erros / (c.erros + (c.acertos || 0)), erros: c.erros }))
    .sort((a, b) => b.taxa - a.taxa || b.erros - a.erros)
    .slice(0, n);
}

// Revisões vencendo até o fim de hoje e nos 7 dias seguintes.
export function revisoesPrevistas(cards = {}, agora = Date.now()) {
  const fimHoje = new Date(agora); fimHoje.setHours(23, 59, 59, 999);
  const fim = fimHoje.getTime();
  let hoje = 0, semana = 0;
  for (const c of Object.values(cards)) {
    if (!c || typeof c.dueAt !== 'number') continue;
    if (c.dueAt <= fim) hoje += 1;
    else if (c.dueAt <= fim + 7 * DIA) semana += 1;
  }
  return { hoje, semana };
}

// Tempo de estudo: total, últimos 7 e 30 dias, média nos dias estudados,
// minutos por dia (30 dias), sequência de dias (atual e recorde) e hora de pico.
export function statsTempo(state = {}, agora = Date.now()) {
  const tempo = state.tempo || {};
  const de = (n) => tempo[diaDe(agora - n * DIA)] || 0;
  const porDia = Array.from({ length: 30 }, (_, i) => ({ dia: diaDe(agora - (29 - i) * DIA), s: de(29 - i) }));
  const totalS = Object.values(tempo).reduce((a, b) => a + b, 0);
  const semanaS = porDia.slice(-7).reduce((a, d) => a + d.s, 0);
  const mesS = porDia.reduce((a, d) => a + d.s, 0);
  const ativos = porDia.filter((d) => d.s > 0).length;

  // Sequência atual: dias seguidos com estudo até hoje (ou até ontem, se hoje ainda não).
  let sequencia = 0;
  for (let n = de(0) > 0 ? 0 : 1; de(n) > 0; n++) sequencia += 1;
  // Recorde: maior sequência entre todos os dias registrados.
  const dias = Object.keys(tempo).filter((k) => tempo[k] > 0).sort();
  let recorde = 0, corrida = 0, ant = null;
  for (const k of dias) {
    const t = Date.parse(`${k}T12:00:00`);
    corrida = ant !== null && Math.round((t - ant) / DIA) === 1 ? corrida + 1 : 1;
    recorde = Math.max(recorde, corrida);
    ant = t;
  }

  const horas = new Array(24).fill(0);
  for (const s of state.sessoes || []) if (s && s.t) horas[new Date(s.t).getHours()] += 1;
  const maxH = Math.max(...horas);
  return {
    totalS, semanaS, mesS, mediaDiaS: ativos ? Math.round(mesS / ativos) : 0,
    porDia, sequencia, recorde: Math.max(recorde, sequencia), horaPico: maxH > 0 ? horas.indexOf(maxH) : null,
  };
}

// Acerto geral e por tipo de exercício, a partir das sessões registradas.
export function statsDesempenho(state = {}) {
  const sessoes = state.sessoes || [];
  let acertos = 0, total = 0;
  const porTipo = {};
  for (const s of sessoes) {
    acertos += s.acertos || 0;
    total += s.total || 0;
    for (const [t, [a, n]] of Object.entries(s.porTipo || {})) {
      const p = porTipo[t] || (porTipo[t] = [0, 0]);
      p[0] += a; p[1] += n;
    }
  }
  return { sessoes: sessoes.length, acertos, total, pct: total ? Math.round((acertos / total) * 100) : 0, porTipo };
}
