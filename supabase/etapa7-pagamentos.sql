-- Nihongo RPG — Etapa 7: itens com dinheiro de verdade (Mercado Pago). Idempotente.
-- Rodar no SQL Editor do Supabase depois de etapa6-equipamentos.sql.
--
-- Segurança: o navegador nunca cria pedido nem libera item. O pedido é criado
-- pela função criar-pagamento (servidor) e o item só é liberado por
-- liberar_pedido(), chamada pelo webhook DEPOIS de consultar o pagamento no
-- Mercado Pago (status aprovado, valor e moeda conferidos). Idempotente: o mesmo
-- pagamento nunca libera duas vezes.

-- Itens em reais: moeda 'brl' e preco em CENTAVOS (1490 = R$ 14,90).
alter table public.itens drop constraint if exists itens_moeda_check;
alter table public.itens add constraint itens_moeda_check check (moeda in ('mon', 'koban', 'brl'));

insert into public.itens (id, nome, slot, icone, moeda, preco, ordem) values
  ('kitsune',         'Kitsune de nove caudas', 'companheiro', '🦊', 'brl', 1490, 80),
  ('tanuki',          'Tanuki',                 'companheiro', '🦝', 'brl',  990, 81),
  ('tengu',           'Tengu da montanha',      'companheiro', '👺', 'brl', 1290, 82),
  ('kirin',           'Kirin celestial',        'companheiro', '🦄', 'brl', 1490, 83),
  ('daisho-musashi',  'Daishō de Musashi',      'ataque',      '⚔️', 'brl', 1290, 84),
  ('armadura-daimyo', 'Armadura de daimyō',     'tronco',      '🏯', 'brl', 1990, 85)
on conflict (id) do update set nome = excluded.nome, slot = excluded.slot, icone = excluded.icone,
  moeda = excluded.moeda, preco = excluded.preco, ordem = excluded.ordem;

-- A compra com Mon/Koban não pode pegar item em reais.
create or replace function public.comprar(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it public.itens%rowtype; w public.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  select * into it from public.itens where id = p_item and ativo;
  if not found then raise exception 'item inexistente'; end if;
  if it.moeda = 'brl' then raise exception 'item vendido em reais'; end if;
  insert into public.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  select * into w from public.wallet where user_id = uid for update;
  if exists (select 1 from public.inventario where user_id = uid and item_id = p_item) then raise exception 'você já tem este item'; end if;
  if (it.moeda = 'mon' and w.mon < it.preco) or (it.moeda = 'koban' and w.koban < it.preco) then raise exception 'saldo insuficiente'; end if;
  update public.wallet set mon = mon - case when it.moeda = 'mon' then it.preco else 0 end,
    koban = koban - case when it.moeda = 'koban' then it.preco else 0 end, atualizado_em = now()
  where user_id = uid returning * into w;
  insert into public.inventario (user_id, item_id) values (uid, p_item);
  insert into public.rewards (user_id, moeda, delta, motivo, ref) values (uid, it.moeda, -it.preco, 'compra', p_item);
  return json_build_object('mon', w.mon, 'koban', w.koban, 'item', p_item);
end; $$;

-- Pedidos de compra em reais.
create table if not exists public.pedidos (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  item_id        text not null references public.itens (id),
  valor_centavos integer not null check (valor_centavos > 0),
  status         text not null default 'pendente' check (status in ('pendente', 'aprovado', 'recusado')),
  mp_preferencia text,
  mp_pagamento   text unique,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists pedidos_user_idx on public.pedidos (user_id, criado_em desc);

alter table public.pedidos enable row level security;
drop policy if exists "pedido próprio - ler" on public.pedidos;
create policy "pedido próprio - ler" on public.pedidos for select using (auth.uid() = user_id);
-- (sem insert/update para clientes: só as funções do servidor escrevem)

-- Libera o item de um pedido pago. Só o servidor (service_role) chama.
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
  insert into public.inventario (user_id, item_id) values (ped.user_id, ped.item_id)
    on conflict (user_id, item_id) do nothing;
  return 'liberado';
end; $$;

revoke all on function public.liberar_pedido(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.liberar_pedido(uuid, text, integer) to service_role;
