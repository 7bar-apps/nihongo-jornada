// Motor da jornada — deriva paradas e estados a partir do currículo e do
// progresso. Lógica pura, sem DOM.
import { stopInfo } from '../progress.js';

export const desafioId = (moduloId) => `${moduloId}-desafio`;

// Grupos de combinações (きゃ etc.) — não têm caractere único para escrever.
const COMBOS = new Set(['ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'by', 'py']);

// Todas as paradas, na ordem do currículo: as lições de cada módulo e o Desafio.
// Nas lições de kana, cada lição ganha duas paradas LATERAIS (opcionais):
// "escrita" (desenhar os kana da linha) e "palavras" (o vocabulário da lição).
export function listStops(curriculo, modulos) {
  const stops = [];
  for (const m of curriculo.modulos) {
    const mod = modulos[m.id] || {};
    const licoes = mod.licoes || [];
    const ehKana = mod.fonte === 'kana';
    licoes.forEach((l, i) => {
      stops.push({ id: l.id, moduloId: m.id, tipo: 'licao', indice: i, titulo: l.titulo });
      if (ehKana) {
        const grupos = l.grupos || [];
        const soCombos = grupos.length > 0 && grupos.every((g) => COMBOS.has(g));
        if (!soCombos) {
          stops.push({ id: `${l.id}-escrita`, moduloId: m.id, tipo: 'escrita', indice: i, titulo: 'Escrita', parent: l.id, lateral: true });
        }
        if ((l.palavras || []).length) {
          stops.push({ id: `${l.id}-palavras`, moduloId: m.id, tipo: 'palavras', indice: i, titulo: 'Palavras', parent: l.id, lateral: true });
        }
      } else if (mod.nivel) {
        // Lição da trilha: lateral para escrever as palavras novas da aula.
        stops.push({ id: `${l.id}-escrita`, moduloId: m.id, tipo: 'escrita', indice: i, titulo: 'Escrita', parent: l.id, lateral: true });
      }
    });
    stops.push({ id: desafioId(m.id), moduloId: m.id, tipo: 'desafio', indice: licoes.length, titulo: 'Desafio' });
  }
  return stops;
}

// Um módulo está concluído quando o seu Desafio foi concluído.
export function isModuleDone(moduloId, state) {
  return stopInfo(state, desafioId(moduloId)).concluida;
}

// Estado de cada parada: bloqueada | disponivel | em-andamento | concluida.
export function stopStatus(curriculo, stops, state) {
  const modPorId = Object.fromEntries(curriculo.modulos.map((m) => [m.id, m]));
  const status = {};
  let anterior = null; // última parada PRINCIPAL (não-lateral) do mesmo módulo

  for (const stop of stops) {
    const info = stopInfo(state, stop.id);
    let liberada;
    if (stop.lateral) {
      // Bolinha lateral (escrita/palavras): abre ao concluir a lição-mãe.
      liberada = status[stop.parent] === 'concluida';
    } else if (stop.indice === 0) {
      const requer = modPorId[stop.moduloId].requer;
      liberada = !requer || isModuleDone(requer, state);
    } else {
      liberada = status[anterior.id] === 'concluida';
    }

    if (info.concluida) status[stop.id] = 'concluida';
    else if (!liberada) status[stop.id] = 'bloqueada';
    else status[stop.id] = info.tentada ? 'em-andamento' : 'disponivel';

    if (!stop.lateral) anterior = stop;
  }
  return status;
}

const tipoDoModulo = (curriculo) => Object.fromEntries(curriculo.modulos.map((m) => [m.id, m.tipo]));

// Próxima parada sugerida: a primeira não concluída do tronco; com o tronco
// todo concluído, a primeira não concluída (e liberada) de um ramo; senão null.
export function nextStop(curriculo, stops, statusMap) {
  const tipo = tipoDoModulo(curriculo);
  const pendente = (s) => !s.lateral && statusMap[s.id] !== 'concluida' && statusMap[s.id] !== 'bloqueada';
  const tronco = stops.find((s) => tipo[s.moduloId] === 'tronco' && pendente(s));
  if (tronco) return tronco.id;
  const ramo = stops.find((s) => tipo[s.moduloId] === 'ramo' && pendente(s));
  return ramo ? ramo.id : null;
}

// Onde o samurai está: a última parada concluída do tronco, ou a primeira parada.
export function samuraiStop(curriculo, stops, statusMap) {
  const tipo = tipoDoModulo(curriculo);
  const feitas = stops.filter((s) => tipo[s.moduloId] === 'tronco' && !s.lateral && statusMap[s.id] === 'concluida');
  return feitas.length ? feitas[feitas.length - 1].id : stops[0].id;
}

// Parada logo depois de `id` no caminho dela (tronco no tronco; dentro do ramo
// no ramo), sem as bolinhas laterais. Bloqueada ou inexistente → null.
// Usada para o personagem caminhar à próxima lição ao concluir uma.
export function paradaSeguinte(curriculo, stops, statusMap, id) {
  const tipo = tipoDoModulo(curriculo);
  const atual = stops.find((s) => s.id === id);
  if (!atual) return null;
  const base = atual.lateral ? stops.find((s) => s.id === atual.parent) || atual : atual;
  const noTronco = tipo[base.moduloId] === 'tronco';
  const seq = stops.filter((s) => !s.lateral && (noTronco ? tipo[s.moduloId] === 'tronco' : s.moduloId === base.moduloId));
  const prox = seq[seq.indexOf(base) + 1];
  return prox && statusMap[prox.id] !== 'bloqueada' ? prox.id : null;
}
