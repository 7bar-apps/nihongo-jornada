-- Nihongo RPG — Etapa 8: doações pelo Mercado Pago (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa7-pagamentos.sql.
-- Uma doação é um pedido sem item (tipo 'doacao'), de qualquer pessoa — logada
-- ou não. O webhook aprova igual; só não há item a entregar.

alter table public.pedidos alter column item_id drop not null;
alter table public.pedidos alter column user_id drop not null;
alter table public.pedidos add column if not exists tipo text not null default 'item';
alter table public.pedidos drop constraint if exists pedidos_tipo_check;
alter table public.pedidos add constraint pedidos_tipo_check check (tipo in ('item', 'doacao'));
alter table public.pedidos drop constraint if exists pedidos_doacao_check;
alter table public.pedidos add constraint pedidos_doacao_check check (
  (tipo = 'item' and item_id is not null and user_id is not null)
  or (tipo = 'doacao' and item_id is null and valor_centavos between 200 and 50000)
);

create or replace function public.liberar_pedido(p_pedido uuid, p_pagamento text, p_valor_centavos integer)
returns text language plpgsql security definer set search_path = public as $$
declare ped public.pedidos%rowtype;
begin
  select * into ped from public.pedidos where id = p_pedido for update;
  if not found then return 'pedido inexistente'; end if;
  if ped.status = 'aprovado' then return 'já liberado'; end if;
  if p_valor_centavos <> ped.valor_centavos then return 'valor divergente'; end if;
  update public.pedidos set status = 'aprovado', mp_pagamento = p_pagamento, atualizado_em = now()
    where id = p_pedido;
  if ped.tipo = 'item' then
    insert into public.inventario (user_id, item_id) values (ped.user_id, ped.item_id)
      on conflict (user_id, item_id) do nothing;
    return 'liberado';
  end if;
  return 'doação recebida';
end; $$;

revoke all on function public.liberar_pedido(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.liberar_pedido(uuid, text, integer) to service_role;
