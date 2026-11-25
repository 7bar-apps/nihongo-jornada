// Mostra o convite discreto de apoio no fim da lição apenas quando o aluno
// acaba de concluir uma UNIDADE (o "Desafio do Dojo") pela primeira vez — nunca
// numa lição comum nem ao refazer uma unidade já concluída.
export function mostrarDoacaoFim({ stop, concluida, jaConcluida }) {
  return !!stop && stop.tipo === 'desafio' && concluida && !jaConcluida;
}
