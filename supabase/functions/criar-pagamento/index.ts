// Edge Function: cria o pedido e a preferência de pagamento no Mercado Pago.
// Chamada pelo app (usuário logado). NÃO libera item: isso só acontece no
// webhook, depois que o Mercado Pago confirma o pagamento.
//
// Segredos (Supabase → Edge Functions → Secrets):
//   MP_ACCESS_TOKEN  — Access Token do Mercado Pago (teste ou produção)
//   SITE_URL         — opcional; padrão https://nihongo-jornada.vercel.app
import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const SITE = Deno.env.get('SITE_URL') ?? 'https://nihongo-jornada.vercel.app';
// Para onde o Mercado Pago pode devolver a pessoa (evita redirecionar para fora).
const ORIGENS = [SITE, 'http://localhost:8080'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return resposta({ erro: 'método inválido' }, 405);
  try {
    const token = Deno.env.get('MP_ACCESS_TOKEN');
    if (!token) return resposta({ erro: 'pagamentos ainda não configurados' }, 503);
    const base = Deno.env.get('SUPABASE_URL')!;
    const sb = createClient(base, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { db: { schema: 'nihongo' } }); // projeto compartilhado 7bar.apps: tabelas no esquema nihongo

    // Quem está comprando (pelo token de login enviado pelo app; visitante = null).
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
    const { data: { user } } = await sb.auth.getUser(jwt).catch(() => ({ data: { user: null } }));

    const { item, origem, doacao, premium } = await req.json();
    const voltar = ORIGENS.includes(origem) ? origem : SITE;

    // Doação: qualquer pessoa, valor livre entre R$ 2 e R$ 500; sem item a entregar.
    if (doacao !== undefined) {
      const centavos = Math.round(Number(doacao));
      if (!Number.isInteger(centavos) || centavos < 200 || centavos > 50000) return resposta({ erro: 'valor inválido' }, 400);
      const { data: ped, error: e1 } = await sb.from('pedidos')
        .insert({ user_id: user?.id ?? null, tipo: 'doacao', item_id: null, valor_centavos: centavos }).select('id').single();
      if (e1) throw e1;
      const rd = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ id: 'doacao', title: 'Doação — Nihongo no tabi', quantity: 1, unit_price: centavos / 100, currency_id: 'BRL' }],
          external_reference: ped.id,
          notification_url: `${base}/functions/v1/webhook-mercadopago`,
          back_urls: { success: `${voltar}/#/obrigado`, pending: `${voltar}/#/obrigado`, failure: `${voltar}/#/` },
          ...(voltar.startsWith('https://') ? { auto_return: 'approved' } : {}),
          ...(user?.email ? { payer: { email: user.email } } : {}),
          statement_descriptor: 'NIHONGO NO TABI',
        }),
      });
      const prefD = await rd.json();
      if (!rd.ok) throw new Error(prefD.message ?? 'erro no Mercado Pago');
      await sb.from('pedidos').update({ mp_preferencia: prefD.id }).eq('id', ped.id);
      return resposta({ url: token.startsWith('TEST-') ? prefD.sandbox_init_point : prefD.init_point, pedido: ped.id });
    }

    if (!user) return resposta({ erro: 'é preciso estar logado' }, 401);

    // Premium: passe mensal/anual. O preço vem do banco (planos_premium), nunca do app.
    if (premium !== undefined) {
      const { data: pl } = await sb.from('planos_premium').select('id, nome, centavos').eq('id', String(premium)).maybeSingle();
      if (!pl) return resposta({ erro: 'plano inválido' }, 400);
      const { data: ped, error: e2 } = await sb.from('pedidos')
        .insert({ user_id: user.id, tipo: 'premium', item_id: null, plano: pl.id, valor_centavos: pl.centavos }).select('id').single();
      if (e2) throw e2;
      const rp = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ id: `premium-${pl.id}`, title: `${pl.nome} — Nihongo no tabi`, quantity: 1, unit_price: pl.centavos / 100, currency_id: 'BRL' }],
          external_reference: ped.id,
          notification_url: `${base}/functions/v1/webhook-mercadopago`,
          back_urls: { success: `${voltar}/#/premium`, pending: `${voltar}/#/premium`, failure: `${voltar}/#/premium` },
          ...(voltar.startsWith('https://') ? { auto_return: 'approved' } : {}),
          payer: { email: user.email },
          statement_descriptor: 'NIHONGO NO TABI',
        }),
      });
      const prefP = await rp.json();
      if (!rp.ok) throw new Error(prefP.message ?? 'erro no Mercado Pago');
      await sb.from('pedidos').update({ mp_preferencia: prefP.id }).eq('id', ped.id);
      return resposta({ url: token.startsWith('TEST-') ? prefP.sandbox_init_point : prefP.init_point, pedido: ped.id });
    }

    const { data: it } = await sb.from('itens').select('id, nome, moeda, preco, ativo').eq('id', item).maybeSingle();
    if (!it || !it.ativo || it.moeda !== 'brl') return resposta({ erro: 'item inválido' }, 400);
    const { data: jaTem } = await sb.from('inventario').select('item_id').eq('user_id', user.id).eq('item_id', item).maybeSingle();
    if (jaTem) return resposta({ erro: 'você já tem este item' }, 409);

    const { data: pedido, error } = await sb.from('pedidos')
      .insert({ user_id: user.id, item_id: it.id, valor_centavos: it.preco }).select('id').single();
    if (error) throw error;

    const r = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ id: it.id, title: `Nihongo no tabi — ${it.nome}`, quantity: 1, unit_price: it.preco / 100, currency_id: 'BRL' }],
        external_reference: pedido.id,
        notification_url: `${base}/functions/v1/webhook-mercadopago`,
        back_urls: { success: `${voltar}/#/inventario`, pending: `${voltar}/#/inventario`, failure: `${voltar}/#/loja` },
        // O Mercado Pago só aceita retorno automático para https (no localhost
        // o checkout mostra o botão "voltar ao site").
        ...(voltar.startsWith('https://') ? { auto_return: 'approved' } : {}),
        payer: { email: user.email },
        statement_descriptor: 'NIHONGO NO TABI',
      }),
    });
    const pref = await r.json();
    if (!r.ok) throw new Error(pref.message ?? 'erro no Mercado Pago');
    await sb.from('pedidos').update({ mp_preferencia: pref.id }).eq('id', pedido.id);

    // Credenciais de teste antigas começam com TEST-: usam o checkout de sandbox.
    const url = token.startsWith('TEST-') ? pref.sandbox_init_point : pref.init_point;
    return resposta({ url, pedido: pedido.id });
  } catch (e) {
    console.error('criar-pagamento:', e);
    return resposta({ erro: 'não foi possível iniciar o pagamento' }, 500);
  }
});
