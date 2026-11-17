-- Nihongo no tabi — Etapa 9: Premium (passe mensal/anual) e Mon em dobro (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa8-doacoes.sql.
--
-- O premium é um PASSE: pagar soma dias à validade (premium.ate). Sem renovação
-- automática. Preços ficam aqui no banco (planos_premium); o app só diz o plano.
-- Quem decide se a pessoa é premium e quanto ela ganha é sempre o banco.

-- ---------- Planos ----------
create table if not exists public.planos_premium (
  id       text primary key,
  nome     text not null,
  dias     integer not null check (dias > 0),
  centavos integer not null check (centavos > 0)
);
insert into public.planos_premium (id, nome, dias, centavos) values
  ('mensal', 'Premium mensal', 30, 990),
  ('anual',  'Premium anual', 365, 7990)
on conflict (id) do update set nome = excluded.nome, dias = excluded.dias, centavos = excluded.centavos;

alter table public.planos_premium enable row level security;
drop policy if exists "planos - ler" on public.planos_premium;
create policy "planos - ler" on public.planos_premium for select using (true);

-- ---------- Validade do premium ----------
create table if not exists public.premium (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  ate           timestamptz not null,
  atualizado_em timestamptz not null default now()
);
alter table public.premium enable row level security;
drop policy if exists "premium próprio - ler" on public.premium;
create policy "premium próprio - ler" on public.premium for select using (auth.uid() = user_id);
-- (sem insert/update para clientes: só liberar_pedido grava)

create or replace function public.premium_ativo(p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.premium where user_id = p_uid and ate > now());
$$;
revoke all on function public.premium_ativo(uuid) from public, anon;
grant execute on function public.premium_ativo(uuid) to authenticated, service_role;

-- ---------- Pedidos do tipo premium ----------
alter table public.pedidos add column if not exists plano text references public.planos_premium (id);
alter table public.pedidos drop constraint if exists pedidos_tipo_check;
alter table public.pedidos add constraint pedidos_tipo_check check (tipo in ('item', 'doacao', 'premium'));
alter table public.pedidos drop constraint if exists pedidos_doacao_check;
alter table public.pedidos add constraint pedidos_doacao_check check (
  (tipo = 'item' and item_id is not null and user_id is not null)
  or (tipo = 'doacao' and item_id is null and valor_centavos between 200 and 50000)
  or (tipo = 'premium' and item_id is null and user_id is not null and plano is not null)
);

-- Libera um pedido pago (o webhook chama). Premium: soma os dias do plano à validade.
create or replace function public.liberar_pedido(p_pedido uuid, p_pagamento text, p_valor_centavos integer)
returns text language plpgsql security definer set search_path = public as $$
declare
  ped public.pedidos%rowtype;
  pl  public.planos_premium%rowtype;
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
  elsif ped.tipo = 'premium' then
    select * into pl from public.planos_premium where id = ped.plano;
    insert into public.premium (user_id, ate) values (ped.user_id, now() + make_interval(days => pl.dias))
      on conflict (user_id) do update
        set ate = greatest(public.premium.ate, now()) + make_interval(days => pl.dias),
            atualizado_em = now();
    return 'premium liberado';
  end if;
  return 'doação recebida';
end; $$;
revoke all on function public.liberar_pedido(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.liberar_pedido(uuid, text, integer) to service_role;

-- ---------- Recompensas: Mon em dobro para premium ----------
-- Igual à etapa 4, com dois acréscimos: (1) todo ganho de Mon vezes `mult`
-- (2 com premium ativo; Koban não muda); (2) 'revisao' com ref 'treino' (treino
-- dos erros) vale sem estar no catálogo de paradas.
create or replace function public.recompensar(p_tipo text, p_ref text, p_pct integer)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  uid   uuid := auth.uid();
  par   public.catalogo_paradas%rowtype;
  hoje  date := (now() at time zone 'America/Sao_Paulo')::date;
  desde timestamptz := (hoje::timestamp at time zone 'America/Sao_Paulo');
  pct   integer := greatest(0, least(100, coalesce(p_pct, 0)));
  mult  integer;
  prem  boolean;
  g_mon integer := 0;
  g_kob integer := 0;
  base  integer;
  n     integer;
  w     public.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  if pct < 80 then raise exception 'nota abaixo do mínimo'; end if;
  prem := public.premium_ativo(uid);
  mult := case when prem then 2 else 1 end;

  if not (p_tipo = 'revisao' and p_ref = 'treino') then
    select * into par from public.catalogo_paradas where id = p_ref;
    if not found then raise exception 'parada desconhecida: %', p_ref; end if;
  end if;

  insert into public.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  perform 1 from public.wallet where user_id = uid for update;

  if p_tipo = 'conclusao' then
    select count(*) into n from public.rewards
      where user_id = uid and motivo = 'conclusao' and criado_em >= desde;
    if n < 40 and not exists (select 1 from public.rewards
        where user_id = uid and motivo = 'conclusao' and ref = p_ref) then
      base := (case par.tipo when 'desafio' then 20 when 'licao' then 10 else 5 end) * mult;
      insert into public.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', base, 'conclusao', p_ref);
      g_mon := g_mon + base;

      if par.tipo = 'desafio'
         and not exists (select 1 from public.rewards
           where user_id = uid and motivo = 'modulo' and ref = par.modulo)
         and not exists (select 1 from public.catalogo_paradas c
           where c.modulo = par.modulo and c.tipo = 'licao'
             and not exists (select 1 from public.rewards r
               where r.user_id = uid and r.motivo = 'conclusao' and r.ref = c.id)) then
        insert into public.rewards (user_id, moeda, delta, motivo, ref)
          values (uid, 'koban', 1, 'modulo', par.modulo);
        g_kob := g_kob + 1;
      end if;
    end if;

  elsif p_tipo = 'revisao' then
    select count(*) into n from public.rewards
      where user_id = uid and motivo = 'revisao' and criado_em >= desde;
    if n < 20 then
      insert into public.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', 2 * mult, 'revisao', p_ref);
      g_mon := g_mon + 2 * mult;
    end if;

  else
    raise exception 'tipo inválido: %', p_tipo;
  end if;

  if p_ref <> 'treino' and pct = 100 and exists (select 1 from public.rewards
      where user_id = uid and motivo = 'conclusao' and ref = p_ref)
     and not exists (select 1 from public.rewards
      where user_id = uid and motivo = 'perfeita' and ref = p_ref) then
    insert into public.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5 * mult, 'perfeita', p_ref);
    g_mon := g_mon + 5 * mult;
  end if;

  if g_mon + g_kob > 0 and not exists (select 1 from public.rewards
      where user_id = uid and motivo = 'diario' and ref = hoje::text) then
    insert into public.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5 * mult, 'diario', hoje::text);
    g_mon := g_mon + 5 * mult;
  end if;

  update public.wallet
    set mon = mon + g_mon, koban = koban + g_kob, atualizado_em = now()
    where user_id = uid
    returning * into w;

  return json_build_object('mon', w.mon, 'koban', w.koban,
                           'ganhoMon', g_mon, 'ganhoKoban', g_kob, 'premium', prem);
end;
$$;

revoke all on function public.recompensar(text, text, integer) from public, anon;
grant execute on function public.recompensar(text, text, integer) to authenticated;
