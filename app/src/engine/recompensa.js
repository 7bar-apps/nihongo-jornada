// Recompensas em moedas — lógica pura, sem DOM nem rede.
// O cliente só PEDE; quem decide quanto paga é a função `recompensar` no banco
// (supabase/etapa4-moedas.sql). Aqui ficam o que pedir e como mostrar o ganho.
import { PASS_PCT } from '../progress.js';

// O que pedir ao servidor no fim de uma sessão (ou null se nada).
// - concluiu a parada agora pela primeira vez → 'conclusao'
// - refez uma parada já concluída com nota de aprovação → 'revisao'
export function pedidoRecompensa({ stop, pct, jaConcluida, concluida }) {
  // Treino dos erros: cada treino aprovado vale como revisão (limite diário no servidor).
  if (stop.id === 'treino') return pct >= PASS_PCT ? { tipo: 'revisao', ref: 'treino', pct } : null;
  if (!concluida) return null;
  if (!jaConcluida) return { tipo: 'conclusao', ref: stop.id, pct };
  if (pct >= PASS_PCT) return { tipo: 'revisao', ref: stop.id, pct };
  return null;
}

// "+15 Mon · +1 Koban" a partir da resposta do servidor ('' se não ganhou nada).
export function textoGanho(res) {
  if (!res) return '';
  const partes = [];
  if (res.ganhoMon > 0) partes.push(`+${res.ganhoMon} Mon${res.premium ? ' (×2 Premium)' : ''}`);
  if (res.ganhoKoban > 0) partes.push(`+${res.ganhoKoban} Koban`);
  return partes.join(' · ');
}

// Catálogo de paradas que o servidor aceita: só paradas que existem de verdade
// ganham moedas. Gerado a partir do currículo por scripts/gen-catalogo-sql.mjs.
export function catalogoParadas(stops) {
  return stops.map((s) => ({
    id: s.id,
    modulo: s.moduloId,
    tipo: s.tipo === 'desafio' ? 'desafio' : s.lateral ? 'lateral' : 'licao',
  }));
}
