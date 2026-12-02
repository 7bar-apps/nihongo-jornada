-- Jornada Nihongo no projeto compartilhado 7bar.apps — esquema "nihongo".
-- Gerado a partir de supabase/*.sql: public. -> nihongo., sem gatilho em auth.users
-- (o login é compartilhado entre apps); o perfil nasce por nihongo.garantir_perfil().
create schema if not exists nihongo;
grant usage on schema nihongo to anon, authenticated, service_role;

-- ===================== schema.sql =====================
-- Nihongo RPG — Etapa 2: perfis e progresso, com Row Level Security.
-- Rodar no SQL Editor do Supabase (idempotente).

-- ---------- Tabelas ----------
create table if not exists nihongo.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text,
  personagem  text check (personagem in ('samurai', 'geisha')),
  criado_em   timestamptz not null default now()
);

create table if not exists nihongo.progress (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  estado       jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table nihongo.profiles enable row level security;
alter table nihongo.progress enable row level security;

-- profiles: cada usuário só vê/edita o seu
drop policy if exists "perfil próprio - ler"    on nihongo.profiles;
drop policy if exists "perfil próprio - inserir" on nihongo.profiles;
drop policy if exists "perfil próprio - editar"  on nihongo.profiles;
create policy "perfil próprio - ler"    on nihongo.profiles for select using (auth.uid() = id);
create policy "perfil próprio - inserir" on nihongo.profiles for insert with check (auth.uid() = id);
create policy "perfil próprio - editar"  on nihongo.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- progress: cada usuário só vê/edita o seu
drop policy if exists "progresso próprio - ler"    on nihongo.progress;
drop policy if exists "progresso próprio - inserir" on nihongo.progress;
drop policy if exists "progresso próprio - editar"  on nihongo.progress;
create policy "progresso próprio - ler"    on nihongo.progress for select using (auth.uid() = user_id);
create policy "progresso próprio - inserir" on nihongo.progress for insert with check (auth.uid() = user_id);
create policy "progresso próprio - editar"  on nihongo.progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Criar perfil + progresso ao surgir um usuário ----------


-- ===================== etapa4-moedas.sql =====================
-- Nihongo RPG — Etapa 4: moedas (Mon e Koban) com regras no servidor.
-- Rodar no SQL Editor do Supabase DEPOIS de schema.sql (idempotente).
-- Em seguida rodar catalogo-paradas.sql (gerado por scripts/gen-catalogo-sql.mjs).
--
-- Anti-trapaça: o navegador só LÊ carteira e histórico. Moedas só entram pela
-- função recompensar(), que valida a parada, paga uma vez por parada, limita
-- revisões por dia e grava cada ganho no histórico.

-- ---------- Tabelas ----------
create table if not exists nihongo.wallet (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  mon           integer not null default 0 check (mon >= 0),
  koban         integer not null default 0 check (koban >= 0),
  atualizado_em timestamptz not null default now()
);

create table if not exists nihongo.rewards (
  id        bigserial primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  moeda     text not null check (moeda in ('mon', 'koban')),
  delta     integer not null,
  motivo    text not null,          -- conclusao | perfeita | revisao | modulo | diario
  ref       text,                   -- id da parada, do módulo ou a data (diario)
  criado_em timestamptz not null default now()
);
create index if not exists rewards_user_idx on nihongo.rewards (user_id, criado_em desc);
-- Recompensas únicas: impossível ganhar duas vezes, mesmo com chamadas simultâneas.
create unique index if not exists rewards_unicas
  on nihongo.rewards (user_id, motivo, ref)
  where motivo in ('conclusao', 'perfeita', 'modulo', 'diario');

-- Paradas que existem no currículo (só elas pagam). tipo: licao | lateral | desafio
create table if not exists nihongo.catalogo_paradas (
  id     text primary key,
  modulo text not null,
  tipo   text not null check (tipo in ('licao', 'lateral', 'desafio'))
);

-- ---------- Row Level Security ----------
alter table nihongo.wallet enable row level security;
alter table nihongo.rewards enable row level security;
alter table nihongo.catalogo_paradas enable row level security;

-- Só leitura do que é seu. Sem políticas de insert/update: o cliente não escreve.
drop policy if exists "carteira própria - ler" on nihongo.wallet;
create policy "carteira própria - ler" on nihongo.wallet for select using (auth.uid() = user_id);
drop policy if exists "histórico próprio - ler" on nihongo.rewards;
create policy "histórico próprio - ler" on nihongo.rewards for select using (auth.uid() = user_id);
drop policy if exists "catálogo - ler" on nihongo.catalogo_paradas;
create policy "catálogo - ler" on nihongo.catalogo_paradas for select using (true);

-- ---------- Carteira para usuários novos e existentes ----------


-- ---------- Função de recompensa ----------
-- p_tipo: 'conclusao' (concluiu a parada) ou 'revisao' (refez parada concluída).
-- Valores: lição 10 Mon, lateral 5, desafio 20 (+1 Koban se todas as lições do
-- módulo foram pagas); 100% numa parada +5 (uma vez); revisão +2 (até 20/dia);
-- primeiro ganho do dia +5. Até 40 conclusões pagas por dia.
create or replace function nihongo.recompensar(p_tipo text, p_ref text, p_pct integer)
returns json
language plpgsql
security definer
set search_path = nihongo
as $$
declare
  uid   uuid := auth.uid();
  par   nihongo.catalogo_paradas%rowtype;
  hoje  date := (now() at time zone 'America/Sao_Paulo')::date;
  desde timestamptz := (hoje::timestamp at time zone 'America/Sao_Paulo');
  pct   integer := greatest(0, least(100, coalesce(p_pct, 0)));
  g_mon integer := 0;
  g_kob integer := 0;
  base  integer;
  n     integer;
  w     nihongo.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  if pct < 80 then raise exception 'nota abaixo do mínimo'; end if;

  select * into par from nihongo.catalogo_paradas where id = p_ref;
  if not found then raise exception 'parada desconhecida: %', p_ref; end if;

  -- Trava a carteira do usuário: chamadas simultâneas esperam a vez.
  insert into nihongo.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  perform 1 from nihongo.wallet where user_id = uid for update;

  if p_tipo = 'conclusao' then
    select count(*) into n from nihongo.rewards
      where user_id = uid and motivo = 'conclusao' and criado_em >= desde;
    if n < 40 and not exists (select 1 from nihongo.rewards
        where user_id = uid and motivo = 'conclusao' and ref = p_ref) then
      base := case par.tipo when 'desafio' then 20 when 'licao' then 10 else 5 end;
      insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', base, 'conclusao', p_ref);
      g_mon := g_mon + base;

      -- Koban por módulo: só se todas as lições principais do módulo foram pagas.
      if par.tipo = 'desafio'
         and not exists (select 1 from nihongo.rewards
           where user_id = uid and motivo = 'modulo' and ref = par.modulo)
         and not exists (select 1 from nihongo.catalogo_paradas c
           where c.modulo = par.modulo and c.tipo = 'licao'
             and not exists (select 1 from nihongo.rewards r
               where r.user_id = uid and r.motivo = 'conclusao' and r.ref = c.id)) then
        insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
          values (uid, 'koban', 1, 'modulo', par.modulo);
        g_kob := g_kob + 1;
      end if;
    end if;

  elsif p_tipo = 'revisao' then
    select count(*) into n from nihongo.rewards
      where user_id = uid and motivo = 'revisao' and criado_em >= desde;
    if n < 20 then
      insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', 2, 'revisao', p_ref);
      g_mon := g_mon + 2;
    end if;

  else
    raise exception 'tipo inválido: %', p_tipo;
  end if;

  -- 100% numa parada já paga: +5 uma única vez por parada (na 1ª vez ou ao refazer).
  if pct = 100 and exists (select 1 from nihongo.rewards
      where user_id = uid and motivo = 'conclusao' and ref = p_ref)
     and not exists (select 1 from nihongo.rewards
      where user_id = uid and motivo = 'perfeita' and ref = p_ref) then
    insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5, 'perfeita', p_ref);
    g_mon := g_mon + 5;
  end if;

  -- Bônus do dia: no primeiro ganho de cada dia.
  if g_mon + g_kob > 0 and not exists (select 1 from nihongo.rewards
      where user_id = uid and motivo = 'diario' and ref = hoje::text) then
    insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5, 'diario', hoje::text);
    g_mon := g_mon + 5;
  end if;

  update nihongo.wallet
    set mon = mon + g_mon, koban = koban + g_kob, atualizado_em = now()
    where user_id = uid
    returning * into w;

  return json_build_object('mon', w.mon, 'koban', w.koban,
                           'ganhoMon', g_mon, 'ganhoKoban', g_kob);
end;
$$;

revoke all on function nihongo.recompensar(text, text, integer) from public, anon;
grant execute on function nihongo.recompensar(text, text, integer) to authenticated;

-- ===================== catalogo-paradas.sql =====================
-- (dados: copiados do projeto antigo no passo 3)

-- ===================== etapa5-loja.sql =====================
-- Nihongo RPG — Etapa 5: loja, inventário e sugestões (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa4-moedas.sql.
--
-- Anti-trapaça: preços ficam no banco; o cliente só LÊ catálogo e inventário.
-- Comprar e equipar passam por funções que validam tudo numa só transação.

-- ---------- Catálogo ----------
create table if not exists nihongo.itens (
  id     text primary key,
  nome   text not null,
  slot   text not null check (slot in ('cabeca', 'roupa', 'acessorio')),
  icone  text not null,
  moeda  text not null check (moeda in ('mon', 'koban')),
  preco  integer not null check (preco > 0),
  ordem  integer not null default 0,
  ativo  boolean not null default true
);

insert into nihongo.itens (id, nome, slot, icone, moeda, preco, ordem) values
  ('hachimaki',      'Faixa hachimaki',        'cabeca',    '🎌', 'mon',    40, 10),
  ('kasa',           'Chapéu de palha',        'cabeca',    '👒', 'mon',    60, 11),
  ('kanzashi',       'Enfeite kanzashi',       'cabeca',    '🌸', 'mon',    80, 12),
  ('kabuto',         'Capacete kabuto',        'cabeca',    '⛑️', 'mon',   150, 13),
  ('kabuto-ouro',    'Kabuto dourado',         'cabeca',    '👑', 'koban',   3, 14),
  ('yukata',         'Yukata de festival',     'roupa',     '🎏', 'mon',   100, 20),
  ('kimono-azul',    'Quimono azul',           'roupa',     '👘', 'mon',   120, 21),
  ('kimono-vermelho','Quimono vermelho',       'roupa',     '🥻', 'mon',   120, 22),
  ('haori',          'Haori preto',            'roupa',     '🥋', 'mon',   200, 23),
  ('kimono-seda',    'Quimono de seda dourada','roupa',     '✨', 'koban',   5, 24),
  ('lanterna',       'Lanterna de papel',      'acessorio', '🏮', 'mon',    50, 30),
  ('leque',          'Leque',                  'acessorio', '🎐', 'mon',    70, 31),
  ('wagasa',         'Guarda-chuva wagasa',    'acessorio', '⛱️', 'mon',    90, 32),
  ('katana',         'Katana',                 'acessorio', '⚔️', 'mon',   250, 33),
  ('dragao',         'Companheiro dragão',     'acessorio', '🐉', 'koban',   4, 34)
on conflict (id) do update set nome = excluded.nome, slot = excluded.slot, icone = excluded.icone,
  moeda = excluded.moeda, preco = excluded.preco, ordem = excluded.ordem;

-- ---------- Inventário ----------
create table if not exists nihongo.inventario (
  user_id     uuid not null references auth.users (id) on delete cascade,
  item_id     text not null references nihongo.itens (id),
  equipado    boolean not null default false,
  comprado_em timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ---------- Sugestões (só envio; ninguém lê pelo app) ----------
create table if not exists nihongo.sugestoes (
  id        bigserial primary key,
  user_id   uuid references auth.users (id) on delete set null,
  texto     text not null check (char_length(texto) between 3 and 2000),
  criado_em timestamptz not null default now()
);

-- ---------- RLS ----------
alter table nihongo.itens enable row level security;
alter table nihongo.inventario enable row level security;
alter table nihongo.sugestoes enable row level security;

drop policy if exists "itens - ler" on nihongo.itens;
create policy "itens - ler" on nihongo.itens for select using (ativo);
drop policy if exists "inventário próprio - ler" on nihongo.inventario;
create policy "inventário próprio - ler" on nihongo.inventario for select using (auth.uid() = user_id);
drop policy if exists "sugestão - enviar" on nihongo.sugestoes;
create policy "sugestão - enviar" on nihongo.sugestoes for insert to authenticated
  with check (auth.uid() = user_id);

-- ---------- Comprar ----------
create or replace function nihongo.comprar(p_item text)
returns json
language plpgsql
security definer
set search_path = nihongo
as $$
declare
  uid uuid := auth.uid();
  it  nihongo.itens%rowtype;
  w   nihongo.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  select * into it from nihongo.itens where id = p_item and ativo;
  if not found then raise exception 'item inexistente'; end if;

  insert into nihongo.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  select * into w from nihongo.wallet where user_id = uid for update;   -- trava a carteira

  if exists (select 1 from nihongo.inventario where user_id = uid and item_id = p_item) then
    raise exception 'você já tem este item';
  end if;
  if (it.moeda = 'mon' and w.mon < it.preco) or (it.moeda = 'koban' and w.koban < it.preco) then
    raise exception 'saldo insuficiente';
  end if;

  update nihongo.wallet set
    mon   = mon   - case when it.moeda = 'mon'   then it.preco else 0 end,
    koban = koban - case when it.moeda = 'koban' then it.preco else 0 end,
    atualizado_em = now()
  where user_id = uid returning * into w;
  insert into nihongo.inventario (user_id, item_id) values (uid, p_item);
  insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
    values (uid, it.moeda, -it.preco, 'compra', p_item);

  return json_build_object('mon', w.mon, 'koban', w.koban, 'item', p_item);
end;
$$;

-- ---------- Equipar / desequipar (um item por slot) ----------
create or replace function nihongo.equipar(p_item text, p_equipar boolean)
returns void
language plpgsql
security definer
set search_path = nihongo
as $$
declare
  uid  uuid := auth.uid();
  slot_item text;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  select i.slot into slot_item from nihongo.inventario v join nihongo.itens i on i.id = v.item_id
    where v.user_id = uid and v.item_id = p_item;
  if not found then raise exception 'você não tem este item'; end if;
  if p_equipar then
    update nihongo.inventario v set equipado = false
      from nihongo.itens i where i.id = v.item_id and v.user_id = uid and i.slot = slot_item;
  end if;
  update nihongo.inventario set equipado = p_equipar where user_id = uid and item_id = p_item;
end;
$$;

revoke all on function nihongo.comprar(text) from public, anon;
revoke all on function nihongo.equipar(text, boolean) from public, anon;
grant execute on function nihongo.comprar(text) to authenticated;
grant execute on function nihongo.equipar(text, boolean) to authenticated;

-- ===================== etapa6-equipamentos.sql =====================
-- Nihongo RPG — Etapa 6: equipamentos por parte do corpo (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa5-loja.sql.
-- Espaços: cabeca, tronco, pernas, pes, ataque, defesa, companheiro.

alter table nihongo.itens drop constraint if exists itens_slot_check;
-- "not valid" primeiro: os itens antigos ainda têm roupa/acessorio; validamos no fim.
alter table nihongo.itens add constraint itens_slot_check
  check (slot in ('cabeca', 'tronco', 'pernas', 'pes', 'ataque', 'defesa', 'companheiro')) not valid;

-- Itens que mudaram de espaço: tira de "equipado" para não sobrar dois por espaço.
update nihongo.inventario set equipado = false
  where item_id in ('yukata', 'kimono-azul', 'kimono-vermelho', 'haori', 'kimono-seda',
                    'leque', 'wagasa', 'lanterna', 'katana', 'dragao');

insert into nihongo.itens (id, nome, slot, icone, moeda, preco, ordem) values
  -- cabeça
  ('hachimaki',       'Faixa hachimaki',         'cabeca',      '🎌', 'mon',    40, 10),
  ('kasa',            'Chapéu de palha',         'cabeca',      '👒', 'mon',    60, 11),
  ('kanzashi',        'Enfeite kanzashi',        'cabeca',      '🌸', 'mon',    80, 12),
  ('kabuto',          'Capacete kabuto',         'cabeca',      '⛑️', 'mon',   150, 13),
  ('kabuto-ouro',     'Kabuto dourado',          'cabeca',      '👑', 'koban',   3, 14),
  -- tronco
  ('yukata',          'Yukata de festival',      'tronco',      '🎏', 'mon',   100, 20),
  ('kimono-azul',     'Quimono azul',            'tronco',      '👘', 'mon',   120, 21),
  ('kimono-vermelho', 'Quimono vermelho',        'tronco',      '🥻', 'mon',   120, 22),
  ('haori',           'Haori preto',             'tronco',      '🥋', 'mon',   200, 23),
  ('kimono-seda',     'Quimono de seda dourada', 'tronco',      '✨', 'koban',   5, 24),
  -- pernas
  ('momohiki',        'Calça momohiki',          'pernas',      '👖', 'mon',    60, 30),
  ('hakama-cinza',    'Hakama cinza',            'pernas',      '⚪', 'mon',   110, 31),
  ('hakama-preta',    'Hakama preta',            'pernas',      '🖤', 'mon',   160, 32),
  -- pés
  ('tabi',            'Meias tabi',              'pes',         '🧦', 'mon',    30, 40),
  ('waraji',          'Sandálias waraji',        'pes',         '👡', 'mon',    45, 41),
  ('geta',            'Tamancos geta',           'pes',         '🥿', 'mon',    70, 42),
  ('suneate',         'Caneleiras suneate',      'pes',         '🥾', 'mon',   180, 43),
  -- ataque
  ('bokken',          'Espada de madeira bokken','ataque',      '🏏', 'mon',    80, 50),
  ('katana',          'Katana',                  'ataque',      '⚔️', 'mon',   250, 51),
  ('yari',            'Lança yari',              'ataque',      '🔱', 'mon',   200, 52),
  ('naginata',        'Naginata',                'ataque',      '🗡️', 'mon',   300, 53),
  -- defesa
  ('lanterna',        'Lanterna de papel',       'defesa',      '🏮', 'mon',    50, 60),
  ('leque',           'Leque de guerra',         'defesa',      '🎐', 'mon',    70, 61),
  ('wagasa',          'Guarda-chuva wagasa',     'defesa',      '⛱️', 'mon',    90, 62),
  ('tate',            'Escudo tate',             'defesa',      '🛡️', 'mon',   140, 63),
  -- companheiro
  ('maneki',          'Gato da sorte maneki',    'companheiro', '🐱', 'mon',   150, 70),
  ('shiba',           'Cão shiba',               'companheiro', '🐕', 'mon',   220, 71),
  ('dragao',          'Companheiro dragão',      'companheiro', '🐉', 'koban',   4, 72)
on conflict (id) do update set nome = excluded.nome, slot = excluded.slot, icone = excluded.icone,
  moeda = excluded.moeda, preco = excluded.preco, ordem = excluded.ordem;

alter table nihongo.itens validate constraint itens_slot_check;

-- ===================== etapa7-pagamentos.sql =====================
-- Nihongo RPG — Etapa 7: itens com dinheiro de verdade (Mercado Pago). Idempotente.
-- Rodar no SQL Editor do Supabase depois de etapa6-equipamentos.sql.
--
-- Segurança: o navegador nunca cria pedido nem libera item. O pedido é criado
-- pela função criar-pagamento (servidor) e o item só é liberado por
-- liberar_pedido(), chamada pelo webhook DEPOIS de consultar o pagamento no
-- Mercado Pago (status aprovado, valor e moeda conferidos). Idempotente: o mesmo
-- pagamento nunca libera duas vezes.

-- Itens em reais: moeda 'brl' e preco em CENTAVOS (1490 = R$ 14,90).
alter table nihongo.itens drop constraint if exists itens_moeda_check;
alter table nihongo.itens add constraint itens_moeda_check check (moeda in ('mon', 'koban', 'brl'));

insert into nihongo.itens (id, nome, slot, icone, moeda, preco, ordem) values
  ('kitsune',         'Kitsune de nove caudas', 'companheiro', '🦊', 'brl', 1490, 80),
  ('tanuki',          'Tanuki',                 'companheiro', '🦝', 'brl',  990, 81),
  ('tengu',           'Tengu da montanha',      'companheiro', '👺', 'brl', 1290, 82),
  ('kirin',           'Kirin celestial',        'companheiro', '🦄', 'brl', 1490, 83),
  ('daisho-musashi',  'Daishō de Musashi',      'ataque',      '⚔️', 'brl', 1290, 84),
  ('armadura-daimyo', 'Armadura de daimyō',     'tronco',      '🏯', 'brl', 1990, 85)
on conflict (id) do update set nome = excluded.nome, slot = excluded.slot, icone = excluded.icone,
  moeda = excluded.moeda, preco = excluded.preco, ordem = excluded.ordem;

-- A compra com Mon/Koban não pode pegar item em reais.
create or replace function nihongo.comprar(p_item text)
returns json language plpgsql security definer set search_path = nihongo as $$
declare uid uuid := auth.uid(); it nihongo.itens%rowtype; w nihongo.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  select * into it from nihongo.itens where id = p_item and ativo;
  if not found then raise exception 'item inexistente'; end if;
  if it.moeda = 'brl' then raise exception 'item vendido em reais'; end if;
  insert into nihongo.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  select * into w from nihongo.wallet where user_id = uid for update;
  if exists (select 1 from nihongo.inventario where user_id = uid and item_id = p_item) then raise exception 'você já tem este item'; end if;
  if (it.moeda = 'mon' and w.mon < it.preco) or (it.moeda = 'koban' and w.koban < it.preco) then raise exception 'saldo insuficiente'; end if;
  update nihongo.wallet set mon = mon - case when it.moeda = 'mon' then it.preco else 0 end,
    koban = koban - case when it.moeda = 'koban' then it.preco else 0 end, atualizado_em = now()
  where user_id = uid returning * into w;
  insert into nihongo.inventario (user_id, item_id) values (uid, p_item);
  insert into nihongo.rewards (user_id, moeda, delta, motivo, ref) values (uid, it.moeda, -it.preco, 'compra', p_item);
  return json_build_object('mon', w.mon, 'koban', w.koban, 'item', p_item);
end; $$;

-- Pedidos de compra em reais.
create table if not exists nihongo.pedidos (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  item_id        text not null references nihongo.itens (id),
  valor_centavos integer not null check (valor_centavos > 0),
  status         text not null default 'pendente' check (status in ('pendente', 'aprovado', 'recusado')),
  mp_preferencia text,
  mp_pagamento   text unique,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists pedidos_user_idx on nihongo.pedidos (user_id, criado_em desc);

alter table nihongo.pedidos enable row level security;
drop policy if exists "pedido próprio - ler" on nihongo.pedidos;
create policy "pedido próprio - ler" on nihongo.pedidos for select using (auth.uid() = user_id);
-- (sem insert/update para clientes: só as funções do servidor escrevem)

-- Libera o item de um pedido pago. Só o servidor (service_role) chama.
create or replace function nihongo.liberar_pedido(p_pedido uuid, p_pagamento text, p_valor_centavos integer)
returns text language plpgsql security definer set search_path = nihongo as $$
declare ped nihongo.pedidos%rowtype;
begin
  select * into ped from nihongo.pedidos where id = p_pedido for update;
  if not found then return 'pedido inexistente'; end if;
  if ped.status = 'aprovado' then return 'já liberado'; end if;
  if p_valor_centavos <> ped.valor_centavos then return 'valor divergente'; end if;
  update nihongo.pedidos set status = 'aprovado', mp_pagamento = p_pagamento, atualizado_em = now()
    where id = p_pedido;
  insert into nihongo.inventario (user_id, item_id) values (ped.user_id, ped.item_id)
    on conflict (user_id, item_id) do nothing;
  return 'liberado';
end; $$;

revoke all on function nihongo.liberar_pedido(uuid, text, integer) from public, anon, authenticated;
grant execute on function nihongo.liberar_pedido(uuid, text, integer) to service_role;

-- ===================== etapa8-doacoes.sql =====================
-- Nihongo RPG — Etapa 8: doações pelo Mercado Pago (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa7-pagamentos.sql.
-- Uma doação é um pedido sem item (tipo 'doacao'), de qualquer pessoa — logada
-- ou não. O webhook aprova igual; só não há item a entregar.

alter table nihongo.pedidos alter column item_id drop not null;
alter table nihongo.pedidos alter column user_id drop not null;
alter table nihongo.pedidos add column if not exists tipo text not null default 'item';
alter table nihongo.pedidos drop constraint if exists pedidos_tipo_check;
alter table nihongo.pedidos add constraint pedidos_tipo_check check (tipo in ('item', 'doacao'));
alter table nihongo.pedidos drop constraint if exists pedidos_doacao_check;
alter table nihongo.pedidos add constraint pedidos_doacao_check check (
  (tipo = 'item' and item_id is not null and user_id is not null)
  or (tipo = 'doacao' and item_id is null and valor_centavos between 200 and 50000)
);

create or replace function nihongo.liberar_pedido(p_pedido uuid, p_pagamento text, p_valor_centavos integer)
returns text language plpgsql security definer set search_path = nihongo as $$
declare ped nihongo.pedidos%rowtype;
begin
  select * into ped from nihongo.pedidos where id = p_pedido for update;
  if not found then return 'pedido inexistente'; end if;
  if ped.status = 'aprovado' then return 'já liberado'; end if;
  if p_valor_centavos <> ped.valor_centavos then return 'valor divergente'; end if;
  update nihongo.pedidos set status = 'aprovado', mp_pagamento = p_pagamento, atualizado_em = now()
    where id = p_pedido;
  if ped.tipo = 'item' then
    insert into nihongo.inventario (user_id, item_id) values (ped.user_id, ped.item_id)
      on conflict (user_id, item_id) do nothing;
    return 'liberado';
  end if;
  return 'doação recebida';
end; $$;

revoke all on function nihongo.liberar_pedido(uuid, text, integer) from public, anon, authenticated;
grant execute on function nihongo.liberar_pedido(uuid, text, integer) to service_role;

-- ===================== etapa9-premium.sql =====================
-- Nihongo no tabi — Etapa 9: Premium (passe mensal/anual) e Mon em dobro (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa8-doacoes.sql.
--
-- O premium é um PASSE: pagar soma dias à validade (premium.ate). Sem renovação
-- automática. Preços ficam aqui no banco (planos_premium); o app só diz o plano.
-- Quem decide se a pessoa é premium e quanto ela ganha é sempre o banco.

-- ---------- Planos ----------
create table if not exists nihongo.planos_premium (
  id       text primary key,
  nome     text not null,
  dias     integer not null check (dias > 0),
  centavos integer not null check (centavos > 0)
);
insert into nihongo.planos_premium (id, nome, dias, centavos) values
  ('mensal', 'Premium mensal', 30, 990),
  ('anual',  'Premium anual', 365, 7990)
on conflict (id) do update set nome = excluded.nome, dias = excluded.dias, centavos = excluded.centavos;

alter table nihongo.planos_premium enable row level security;
drop policy if exists "planos - ler" on nihongo.planos_premium;
create policy "planos - ler" on nihongo.planos_premium for select using (true);

-- ---------- Validade do premium ----------
create table if not exists nihongo.premium (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  ate           timestamptz not null,
  atualizado_em timestamptz not null default now()
);
alter table nihongo.premium enable row level security;
drop policy if exists "premium próprio - ler" on nihongo.premium;
create policy "premium próprio - ler" on nihongo.premium for select using (auth.uid() = user_id);
-- (sem insert/update para clientes: só liberar_pedido grava)

create or replace function nihongo.premium_ativo(p_uid uuid)
returns boolean language sql stable security definer set search_path = nihongo as $$
  select exists (select 1 from nihongo.premium where user_id = p_uid and ate > now());
$$;
revoke all on function nihongo.premium_ativo(uuid) from public, anon;
grant execute on function nihongo.premium_ativo(uuid) to authenticated, service_role;

-- ---------- Pedidos do tipo premium ----------
alter table nihongo.pedidos add column if not exists plano text references nihongo.planos_premium (id);
alter table nihongo.pedidos drop constraint if exists pedidos_tipo_check;
alter table nihongo.pedidos add constraint pedidos_tipo_check check (tipo in ('item', 'doacao', 'premium'));
alter table nihongo.pedidos drop constraint if exists pedidos_doacao_check;
alter table nihongo.pedidos add constraint pedidos_doacao_check check (
  (tipo = 'item' and item_id is not null and user_id is not null)
  or (tipo = 'doacao' and item_id is null and valor_centavos between 200 and 50000)
  or (tipo = 'premium' and item_id is null and user_id is not null and plano is not null)
);

-- Libera um pedido pago (o webhook chama). Premium: soma os dias do plano à validade.
create or replace function nihongo.liberar_pedido(p_pedido uuid, p_pagamento text, p_valor_centavos integer)
returns text language plpgsql security definer set search_path = nihongo as $$
declare
  ped nihongo.pedidos%rowtype;
  pl  nihongo.planos_premium%rowtype;
begin
  select * into ped from nihongo.pedidos where id = p_pedido for update;
  if not found then return 'pedido inexistente'; end if;
  if ped.status = 'aprovado' then return 'já liberado'; end if;
  if p_valor_centavos <> ped.valor_centavos then return 'valor divergente'; end if;
  update nihongo.pedidos set status = 'aprovado', mp_pagamento = p_pagamento, atualizado_em = now()
    where id = p_pedido;
  if ped.tipo = 'item' then
    insert into nihongo.inventario (user_id, item_id) values (ped.user_id, ped.item_id)
      on conflict (user_id, item_id) do nothing;
    return 'liberado';
  elsif ped.tipo = 'premium' then
    select * into pl from nihongo.planos_premium where id = ped.plano;
    insert into nihongo.premium (user_id, ate) values (ped.user_id, now() + make_interval(days => pl.dias))
      on conflict (user_id) do update
        set ate = greatest(nihongo.premium.ate, now()) + make_interval(days => pl.dias),
            atualizado_em = now();
    return 'premium liberado';
  end if;
  return 'doação recebida';
end; $$;
revoke all on function nihongo.liberar_pedido(uuid, text, integer) from public, anon, authenticated;
grant execute on function nihongo.liberar_pedido(uuid, text, integer) to service_role;

-- ---------- Recompensas: Mon em dobro para premium ----------
-- Igual à etapa 4, com dois acréscimos: (1) todo ganho de Mon vezes `mult`
-- (2 com premium ativo; Koban não muda); (2) 'revisao' com ref 'treino' (treino
-- dos erros) vale sem estar no catálogo de paradas.
create or replace function nihongo.recompensar(p_tipo text, p_ref text, p_pct integer)
returns json
language plpgsql
security definer
set search_path = nihongo
as $$
declare
  uid   uuid := auth.uid();
  par   nihongo.catalogo_paradas%rowtype;
  hoje  date := (now() at time zone 'America/Sao_Paulo')::date;
  desde timestamptz := (hoje::timestamp at time zone 'America/Sao_Paulo');
  pct   integer := greatest(0, least(100, coalesce(p_pct, 0)));
  mult  integer;
  prem  boolean;
  g_mon integer := 0;
  g_kob integer := 0;
  base  integer;
  n     integer;
  w     nihongo.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  if pct < 80 then raise exception 'nota abaixo do mínimo'; end if;
  prem := nihongo.premium_ativo(uid);
  mult := case when prem then 2 else 1 end;

  if not (p_tipo = 'revisao' and p_ref = 'treino') then
    select * into par from nihongo.catalogo_paradas where id = p_ref;
    if not found then raise exception 'parada desconhecida: %', p_ref; end if;
  end if;

  insert into nihongo.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  perform 1 from nihongo.wallet where user_id = uid for update;

  if p_tipo = 'conclusao' then
    select count(*) into n from nihongo.rewards
      where user_id = uid and motivo = 'conclusao' and criado_em >= desde;
    if n < 40 and not exists (select 1 from nihongo.rewards
        where user_id = uid and motivo = 'conclusao' and ref = p_ref) then
      base := (case par.tipo when 'desafio' then 20 when 'licao' then 10 else 5 end) * mult;
      insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', base, 'conclusao', p_ref);
      g_mon := g_mon + base;

      if par.tipo = 'desafio'
         and not exists (select 1 from nihongo.rewards
           where user_id = uid and motivo = 'modulo' and ref = par.modulo)
         and not exists (select 1 from nihongo.catalogo_paradas c
           where c.modulo = par.modulo and c.tipo = 'licao'
             and not exists (select 1 from nihongo.rewards r
               where r.user_id = uid and r.motivo = 'conclusao' and r.ref = c.id)) then
        insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
          values (uid, 'koban', 1, 'modulo', par.modulo);
        g_kob := g_kob + 1;
      end if;
    end if;

  elsif p_tipo = 'revisao' then
    select count(*) into n from nihongo.rewards
      where user_id = uid and motivo = 'revisao' and criado_em >= desde;
    if n < 20 then
      insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
        values (uid, 'mon', 2 * mult, 'revisao', p_ref);
      g_mon := g_mon + 2 * mult;
    end if;

  else
    raise exception 'tipo inválido: %', p_tipo;
  end if;

  if p_ref <> 'treino' and pct = 100 and exists (select 1 from nihongo.rewards
      where user_id = uid and motivo = 'conclusao' and ref = p_ref)
     and not exists (select 1 from nihongo.rewards
      where user_id = uid and motivo = 'perfeita' and ref = p_ref) then
    insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5 * mult, 'perfeita', p_ref);
    g_mon := g_mon + 5 * mult;
  end if;

  if g_mon + g_kob > 0 and not exists (select 1 from nihongo.rewards
      where user_id = uid and motivo = 'diario' and ref = hoje::text) then
    insert into nihongo.rewards (user_id, moeda, delta, motivo, ref)
      values (uid, 'mon', 5 * mult, 'diario', hoje::text);
    g_mon := g_mon + 5 * mult;
  end if;

  update nihongo.wallet
    set mon = mon + g_mon, koban = koban + g_kob, atualizado_em = now()
    where user_id = uid
    returning * into w;

  return json_build_object('mon', w.mon, 'koban', w.koban,
                           'ganhoMon', g_mon, 'ganhoKoban', g_kob, 'premium', prem);
end;
$$;

revoke all on function nihongo.recompensar(text, text, integer) from public, anon;
grant execute on function nihongo.recompensar(text, text, integer) to authenticated;

-- ===================== Perfil no primeiro login =====================
create or replace function nihongo.garantir_perfil()
returns void language plpgsql security definer set search_path = nihongo as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  insert into nihongo.profiles (id)      values (uid) on conflict (id) do nothing;
  insert into nihongo.progress (user_id) values (uid) on conflict (user_id) do nothing;
  insert into nihongo.wallet (user_id)   values (uid) on conflict (user_id) do nothing;
end;
$$;
revoke all on function nihongo.garantir_perfil() from public, anon;
grant execute on function nihongo.garantir_perfil() to authenticated;

-- ===================== Permissões (como o padrão do esquema public) =====================
-- O acesso real é limitado pelo RLS de cada tabela.
grant select, insert, update, delete on all tables in schema nihongo to anon, authenticated;
grant all on all tables    in schema nihongo to service_role;
grant all on all sequences in schema nihongo to anon, authenticated, service_role;
grant all on all routines  in schema nihongo to service_role;
alter default privileges in schema nihongo grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema nihongo grant all on tables to service_role;
alter default privileges in schema nihongo grant all on sequences to anon, authenticated, service_role;
