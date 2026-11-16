-- Nihongo RPG — Etapa 2: perfis e progresso, com Row Level Security.
-- Rodar no SQL Editor do Supabase (idempotente).

-- ---------- Tabelas ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text,
  personagem  text check (personagem in ('samurai', 'geisha')),
  criado_em   timestamptz not null default now()
);

create table if not exists public.progress (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  estado       jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.progress enable row level security;

-- profiles: cada usuário só vê/edita o seu
drop policy if exists "perfil próprio - ler"    on public.profiles;
drop policy if exists "perfil próprio - inserir" on public.profiles;
drop policy if exists "perfil próprio - editar"  on public.profiles;
create policy "perfil próprio - ler"    on public.profiles for select using (auth.uid() = id);
create policy "perfil próprio - inserir" on public.profiles for insert with check (auth.uid() = id);
create policy "perfil próprio - editar"  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- progress: cada usuário só vê/edita o seu
drop policy if exists "progresso próprio - ler"    on public.progress;
drop policy if exists "progresso próprio - inserir" on public.progress;
drop policy if exists "progresso próprio - editar"  on public.progress;
create policy "progresso próprio - ler"    on public.progress for select using (auth.uid() = user_id);
create policy "progresso próprio - inserir" on public.progress for insert with check (auth.uid() = user_id);
create policy "progresso próprio - editar"  on public.progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Criar perfil + progresso ao surgir um usuário ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)   values (new.id) on conflict (id) do nothing;
  insert into public.progress (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
