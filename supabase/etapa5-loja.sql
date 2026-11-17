-- Nihongo RPG — Etapa 5: loja, inventário e sugestões (idempotente).
-- Rodar no SQL Editor do Supabase depois de etapa4-moedas.sql.
--
-- Anti-trapaça: preços ficam no banco; o cliente só LÊ catálogo e inventário.
-- Comprar e equipar passam por funções que validam tudo numa só transação.

-- ---------- Catálogo ----------
create table if not exists public.itens (
  id     text primary key,
  nome   text not null,
  slot   text not null check (slot in ('cabeca', 'roupa', 'acessorio')),
  icone  text not null,
  moeda  text not null check (moeda in ('mon', 'koban')),
  preco  integer not null check (preco > 0),
  ordem  integer not null default 0,
  ativo  boolean not null default true
);

insert into public.itens (id, nome, slot, icone, moeda, preco, ordem) values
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
create table if not exists public.inventario (
  user_id     uuid not null references auth.users (id) on delete cascade,
  item_id     text not null references public.itens (id),
  equipado    boolean not null default false,
  comprado_em timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ---------- Sugestões (só envio; ninguém lê pelo app) ----------
create table if not exists public.sugestoes (
  id        bigserial primary key,
  user_id   uuid references auth.users (id) on delete set null,
  texto     text not null check (char_length(texto) between 3 and 2000),
  criado_em timestamptz not null default now()
);

-- ---------- RLS ----------
alter table public.itens enable row level security;
alter table public.inventario enable row level security;
alter table public.sugestoes enable row level security;

drop policy if exists "itens - ler" on public.itens;
create policy "itens - ler" on public.itens for select using (ativo);
drop policy if exists "inventário próprio - ler" on public.inventario;
create policy "inventário próprio - ler" on public.inventario for select using (auth.uid() = user_id);
drop policy if exists "sugestão - enviar" on public.sugestoes;
create policy "sugestão - enviar" on public.sugestoes for insert to authenticated
  with check (auth.uid() = user_id);

-- ---------- Comprar ----------
create or replace function public.comprar(p_item text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  it  public.itens%rowtype;
  w   public.wallet%rowtype;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  select * into it from public.itens where id = p_item and ativo;
  if not found then raise exception 'item inexistente'; end if;

  insert into public.wallet (user_id) values (uid) on conflict (user_id) do nothing;
  select * into w from public.wallet where user_id = uid for update;   -- trava a carteira

  if exists (select 1 from public.inventario where user_id = uid and item_id = p_item) then
    raise exception 'você já tem este item';
  end if;
  if (it.moeda = 'mon' and w.mon < it.preco) or (it.moeda = 'koban' and w.koban < it.preco) then
    raise exception 'saldo insuficiente';
  end if;

  update public.wallet set
    mon   = mon   - case when it.moeda = 'mon'   then it.preco else 0 end,
    koban = koban - case when it.moeda = 'koban' then it.preco else 0 end,
    atualizado_em = now()
  where user_id = uid returning * into w;
  insert into public.inventario (user_id, item_id) values (uid, p_item);
  insert into public.rewards (user_id, moeda, delta, motivo, ref)
    values (uid, it.moeda, -it.preco, 'compra', p_item);

  return json_build_object('mon', w.mon, 'koban', w.koban, 'item', p_item);
end;
$$;

-- ---------- Equipar / desequipar (um item por slot) ----------
create or replace function public.equipar(p_item text, p_equipar boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid  uuid := auth.uid();
  slot_item text;
begin
  if uid is null then raise exception 'é preciso estar logado'; end if;
  select i.slot into slot_item from public.inventario v join public.itens i on i.id = v.item_id
    where v.user_id = uid and v.item_id = p_item;
  if not found then raise exception 'você não tem este item'; end if;
  if p_equipar then
    update public.inventario v set equipado = false
      from public.itens i where i.id = v.item_id and v.user_id = uid and i.slot = slot_item;
  end if;
  update public.inventario set equipado = p_equipar where user_id = uid and item_id = p_item;
end;
$$;

revoke all on function public.comprar(text) from public, anon;
revoke all on function public.equipar(text, boolean) from public, anon;
grant execute on function public.comprar(text) to authenticated;
grant execute on function public.equipar(text, boolean) to authenticated;
