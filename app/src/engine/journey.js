// Motor da jornada — deriva paradas e estados a partir do currículo e do
// progresso. Lógica pura, sem DOM.
import { stopInfo } from '../progress.js';

export const desafioId = (moduloId) => `${moduloId}-desafio`;

// Todas as paradas, na ordem do currículo: as lições de cada módulo e o Desafio.
// A prática de escrita e de palavras vive DENTRO de cada lição (sem paradas
// laterais): o construtor de sessão garante esses exercícios na própria lição.
export function listStops(curriculo, modulos) {
  const stops = [];
  for (const m of curriculo.modulos) {
    const mod = modulos[m.id] || {};
    const licoes = mod.licoes || [];
    licoes.forEach((l, i) => {
      stops.push({ id: l.id, moduloId: m.id, tipo: 'licao', indice: i, titulo: l.titulo });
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
  let anterior = null; // parada anterior do mesmo caminho

  for (const stop of stops) {
    const info = stopInfo(state, stop.id);
    let liberada;
    if (stop.indice === 0) {
      const requer = modPorId[stop.moduloId].requer;
      liberada = !requer || isModuleDone(requer, state);
    } else {
      liberada = status[anterior.id] === 'concluida';
    }

    if (info.concluida) status[stop.id] = 'concluida';
    else if (!liberada) status[stop.id] = 'bloqueada';
    else status[stop.id] = info.tentada ? 'em-andamento' : 'disponivel';

    anterior = stop;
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
