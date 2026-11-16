-- Nihongo RPG — Etapa 4: moedas (Mon e Koban) com regras no servidor.
-- Rodar no SQL Editor do Supabase DEPOIS de schema.sql (idempotente).
-- Em seguida rodar catalogo-paradas.sql (gerado por scripts/gen-catalogo-sql.mjs).
--
-- Anti-trapaça: o navegador só LÊ carteira e histórico. Moedas só entram pela
-- função recompensar(), que valida a parada, paga uma vez por parada, limita
-- revisões por dia e grava cada ganho no histórico.

-- ---------- Tabelas ----------
create table if not exists public.wallet (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  mon           integer not null default 0 check (mon >= 0),
  koban         integer not null default 0 check (koban >= 0),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.rewards (
  id        bigserial primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  moeda     text not null check (moeda in ('mon', 'koban')),
  delta     integer not null,
  motivo    text not null,          -- conclusao | perfeita | revisao | modulo | diario
  ref       text,                   -- id da parada, do módulo ou a data (diario)
  criado_em timestamptz not null default now()
);
create index if not exists rewards_user_idx on public.rewards (user_id, criado_em desc);
-- Recompensas únicas: impossível ganhar duas vezes, mesmo com chamadas simultâneas.
create unique index if not exists rewards_unicas
  on public.rewards (user_id, motivo, ref)
  where motivo in ('conclusao', 'perfeita', 'modulo', 'diario');

-- Paradas que existem no currículo (só elas pagam). tipo: licao | lateral | desafio
create table if not exists public.catalogo_paradas (
  id     text primary key,
  modulo text not null,
  tipo   text not null check (tipo in ('licao', 'lateral', 'desafio'))
);

-- ---------- Row Level Security ----------
alter table public.wallet enable row level security;
alter table public.rewards enable row level security;
alter table public.catalogo_paradas enable row level security;

-- Só leitura do que é seu. Sem políticas de insert/update: o cliente não escreve.
drop policy if exists "carteira própria - ler" on public.wallet;
create policy "carteira própria - ler" on public.wallet for select using (auth.uid() = user_id);
drop policy if exists "histórico próprio - ler" on public.rewards;
create policy "histórico próprio - ler" on public.rewards for select using (auth.uid() = user_id);
drop policy if exists "catálogo - ler" on public.catalogo_paradas;
create policy "catálogo - ler" on public.catalogo_paradas for select using (true);

-- ---------- Carteira para usuários novos e existentes ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)      values (new.id) on conflict (id) do nothing;
  insert into public.progress (user_id) values (new.id) on conflict (user_id) do nothing;
  insert into public.wallet (user_id)   values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

insert into public.wallet (user_id)
  select id from auth.users on conflict (user_id) do nothing;

-- ---------- Função de recompensa ----------
-- p_tipo: 'conclusao' (concluiu a parada) ou 'revisao' (refez parada concluída).
-- Valores: lição 10 Mon, lateral 5, desafio 20 (+1 Koban se todas as lições do
-- módulo foram pagas); 100% numa parada +5 (uma vez); revisão +2 (até 20/dia);
-- primeiro ganho do dia +5. Até 40 conclusões pagas por dia.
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
  g_mon integer := 0;
  g_kob integer := 0;
  base  integer;
  n     integer;
  w     public.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  if pct < 80 then raise exception 'nota abaixo do mínimo'; end if;

  select * into par from public.catalogo_paradas where id = p_ref;
  if not found then raise exception 'parada desconhecida: %', p_ref; end if;

  -- Trava a carteira do usuário: chamadas simultâneas esperam a vez.
  insert into public.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  perform 1 from public.wallet where user_id = uid for update;

  if p_tipo = 'conclusao' then
    select count(*) into n from public.rewards
      where user_id = uid and motivo = 'conclusao' and criado_em >= desde;
    if n < 40 and not exists (select 1 from public.rewards
        where user_id = uid and motivo = 'conclusao' and ref = p_ref) then
      base := case par.tipo when 'desafio' then 20 when 'licao' then 10 else 5 end;
      insert into public.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', base, 'conclusao', p_ref);
      g_mon := g_mon + base;

      -- Koban por módulo: só se todas as lições principais do módulo foram pagas.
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
        values (uid, 'mon', 2, 'revisao', p_ref);
      g_mon := g_mon + 2;
    end if;

  else
    raise exception 'tipo inválido: %', p_tipo;
  end if;

  -- 100% numa parada já paga: +5 uma única vez por parada (na 1ª vez ou ao refazer).
  if pct = 100 and exists (select 1 from public.rewards
      where user_id = uid and motivo = 'conclusao' and ref = p_ref)
     and not exists (select 1 from public.rewards
      where user_id = uid and motivo = 'perfeita' and ref = p_ref) then
    insert into public.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5, 'perfeita', p_ref);
    g_mon := g_mon + 5;
  end if;

  -- Bônus do dia: no primeiro ganho de cada dia.
  if g_mon + g_kob > 0 and not exists (select 1 from public.rewards
      where user_id = uid and motivo = 'diario' and ref = hoje::text) then
    insert into public.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5, 'diario', hoje::text);
    g_mon := g_mon + 5;
  end if;

  update public.wallet
    set mon = mon + g_mon, koban = koban + g_kob, atualizado_em = now()
    where user_id = uid
    returning * into w;

  return json_build_object('mon', w.mon, 'koban', w.koban,
                           'ganhoMon', g_mon, 'ganhoKoban', g_kob);
end;
$$;

revoke all on function public.recompensar(text, text, integer) from public, anon;
grant execute on function public.recompensar(text, text, integer) to authenticated;
