// Premium: lógica pura (sem rede). A validade vem do banco (tabela premium);
// aqui só se interpreta para mostrar. Quem decide o que vale é o servidor.

const DIA = 86400000;

// Planos à venda. O preço cobrado é o do banco (planos_premium); este é só o rótulo.
export const PLANOS = [
  { id: 'mensal', nome: 'Mensal', preco: 'R$ 9,90', detalhe: '30 dias de Premium' },
  { id: 'anual', nome: 'Anual', preco: 'R$ 79,90', detalhe: '365 dias · sai por R$ 6,66/mês (33% off)' },
];

// { ativo, ate, dias (restantes, arredondado para cima), acabando (≤ 3 dias) }.
export function estadoPremium(ate, agora = Date.now()) {
  const fim = ate ? Date.parse(ate) : NaN;
  if (!Number.isFinite(fim) || fim <= agora) return { ativo: false, ate: null, dias: 0, acabando: false };
  const dias = Math.ceil((fim - agora) / DIA);
  return { ativo: true, ate, dias, acabando: dias <= 3 };
}

export const dataBR = (iso) => new Date(iso).toLocaleDateString('pt-BR');
