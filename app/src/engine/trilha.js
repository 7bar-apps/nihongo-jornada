// Modelo puro da trilha vertical: transforma as paradas + status num roteiro de
// linhas para a renderização (map.js). Sem DOM. O `offset` cicla entre 5 posições
// para o zig-zag; `ehDesafio` marca o nó maior que fecha a unidade; `atual` é a
// parada em foco. `estado` ∈ concluida | disponivel | em-andamento | bloqueada.
const CICLO = 5;

export function trilhaModel(stops, statusMap = {}, atualId = null) {
  return stops.map((s, i) => ({
    stopId: s.id,
    estado: statusMap[s.id] || 'bloqueada',
    ehDesafio: s.tipo === 'desafio',
    offset: i % CICLO,
    atual: s.id === atualId,
  }));
}
