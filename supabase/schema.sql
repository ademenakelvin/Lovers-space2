create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id),
  full_name text,
  avatar_url text,
  created_at timestamp not null default now()
);

create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  relationship_start date,
  created_by uuid references auth.users(id),
  created_at timestamp not null default now()
);

create table if not exists public.space_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  created_at timestamp not null default now(),
  unique (space_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  message text not null,
  created_at timestamp not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id),
  image_url text not null,
  caption text,
  created_at timestamp not null default now()
);

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.messages enable row level security;
alter table public.memories enable row level security;

create index if not exists profiles_id_idx on public.profiles(id);
create index if not exists spaces_created_by_idx on public.spaces(created_by);
create index if not exists space_members_user_id_idx on public.space_members(user_id);
create index if not exists messages_space_created_idx on public.messages(space_id, created_at desc);
create index if not exists memories_space_created_idx on public.memories(space_id, created_at desc);

create or replace function public.is_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.space_members
    where space_id = p_space_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.shares_space_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.space_members a
    join public.space_members b using (space_id)
    where a.user_id = auth.uid()
      and b.user_id = p_user_id
  );
$$;

create or replace function public.create_space(p_invite_code text, p_relationship_start date)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_space_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.spaces (id, invite_code, relationship_start, created_by)
  values (v_space_id, p_invite_code, p_relationship_start, auth.uid());

  insert into public.space_members (space_id, user_id)
  values (v_space_id, auth.uid());

  return v_space_id;
end;
$$;

create or replace function public.join_space(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_space_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select id into v_space_id
  from public.spaces
  where invite_code = p_invite_code;

  if v_space_id is null then
    raise exception 'invalid invite code';
  end if;

  if exists (
    select 1
    from public.space_members
    where space_id = v_space_id
      and user_id = auth.uid()
  ) then
    raise exception 'already joined';
  end if;

  insert into public.space_members (space_id, user_id)
  values (v_space_id, auth.uid());

  return v_space_id;
end;
$$;

revoke all on function public.is_space_member(uuid) from public;
revoke all on function public.shares_space_with(uuid) from public;
revoke all on function public.create_space(text, date) from public;
revoke all on function public.join_space(text) from public;

grant execute on function public.is_space_member(uuid) to authenticated;
grant execute on function public.shares_space_with(uuid) to authenticated;
grant execute on function public.create_space(text, date) to authenticated;
grant execute on function public.join_space(text) to authenticated;

grant select, insert, update, delete on public.profiles, public.spaces, public.space_members, public.messages, public.memories to authenticated;

create policy "profiles_select" on public.profiles
for select to authenticated
using (id = auth.uid() or public.shares_space_with(id));

create policy "profiles_insert" on public.profiles
for insert to authenticated
with check (id = auth.uid());

create policy "profiles_update" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "profiles_delete" on public.profiles
for delete to authenticated
using (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', new.email),
    null
  )
  on conflict (id) do update
  set full_name = excluded.full_name;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, avatar_url)
select
  id,
  coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', email),
  null
from auth.users
on conflict (id) do update
set full_name = excluded.full_name;

create policy "spaces_select" on public.spaces
for select to authenticated
using (public.is_space_member(id));

create policy "messages_select" on public.messages
for select to authenticated
using (public.is_space_member(space_id));

create policy "messages_insert" on public.messages
for insert to authenticated
with check (sender_id = auth.uid() and public.is_space_member(space_id));

create policy "memories_select" on public.memories
for select to authenticated
using (public.is_space_member(space_id));

create policy "memories_insert" on public.memories
for insert to authenticated
with check (uploaded_by = auth.uid() and public.is_space_member(space_id));

create policy "space_members_select" on public.space_members
for select to authenticated
using (public.is_space_member(space_id));
