// Edge Function: recebe o aviso (webhook) do Mercado Pago e libera o item.
// Publicar SEM verificação de JWT (o Mercado Pago não tem login no Supabase).
//
// Segurança: o aviso em si não é confiável — qualquer um poderia chamá-lo.
// Por isso o item só sai depois de CONSULTAR o pagamento na API do Mercado
// Pago com o nosso Access Token e conferir: aprovado, em BRL, e com o mesmo
// valor do pedido (conferido no banco por liberar_pedido). O mesmo pagamento
// nunca libera duas vezes.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const ok = (texto: string) => new Response(texto, { status: 200 });

Deno.serve(async (req) => {
  const url = new URL(req.url);
  let id = url.searchParams.get('data.id') ?? url.searchParams.get('id');
  let tipo = url.searchParams.get('type') ?? url.searchParams.get('topic');
  if (req.method === 'POST') {
    try {
      const corpo = await req.json();
      id = String(corpo?.data?.id ?? id ?? '');
      tipo = corpo?.type ?? corpo?.topic ?? tipo;
    } catch { /* corpo vazio: usa a query string */ }
  }
  if (tipo !== 'payment' || !id || !/^\d+$/.test(id)) return ok('ignorado');

  const token = Deno.env.get('MP_ACCESS_TOKEN');
  if (!token) return new Response('não configurado', { status: 503 });

  const r = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return ok('pagamento não encontrado');
  const p = await r.json();
  if (p.status !== 'approved' || p.currency_id !== 'BRL' || !p.external_reference) return ok(`status ${p.status}`);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { db: { schema: 'nihongo' } }); // projeto compartilhado 7bar.apps: tabelas no esquema nihongo
  const { data, error } = await sb.rpc('liberar_pedido', {
    p_pedido: p.external_reference,
    p_pagamento: String(p.id),
    p_valor_centavos: Math.round(Number(p.transaction_amount) * 100),
  });
  if (error) {
    console.error('liberar_pedido:', error.message);
    return new Response('erro', { status: 500 }); // o Mercado Pago tenta de novo
  }
  return ok(String(data));
});
