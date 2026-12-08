create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  bio text not null default '',
  avatar_seed text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_bio_length check (char_length(bio) <= 500)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint follows_not_self check (follower_id <> followed_id)
);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lists_title_length check (char_length(title) between 1 and 120)
);

create table if not exists public.list_items (
  list_id uuid not null references public.lists(id) on delete cascade,
  library_item_id text not null,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  primary key (list_id, library_item_id)
);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (activity_type in ('library_added', 'status_changed', 'consumed', 'list_published')),
  title text not null,
  related_id text,
  occurred_at timestamptz not null default now()
);

create table if not exists public.library_items (
  id text primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  type text not null,
  status text not null,
  rating integer,
  is_public boolean not null default false,
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.consumption_events (
  id text primary key,
  library_item_id text not null references public.library_items(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  consumed_on date not null,
  comment text not null default '',
  rating integer,
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'list_items_library_item_id_fkey'
  ) then
    alter table public.list_items
      add constraint list_items_library_item_id_fkey
      foreign key (library_item_id) references public.library_items(id) on delete cascade;
  end if;
end;
$$;

create table if not exists public.private_library_notes (
  library_item_id text primary key references public.library_items(id) on delete cascade,
  notes_private text not null default ''
);

create table if not exists public.private_consumption_context (
  consumption_event_id text primary key references public.consumption_events(id) on delete cascade,
  context_private text not null default ''
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'list', 'activity')),
  target_id text not null,
  reason text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists follows_followed_idx on public.follows(followed_id);
create index if not exists lists_owner_idx on public.lists(owner_id, updated_at desc);
create index if not exists activity_actor_idx on public.activity_events(actor_id, occurred_at desc);
create index if not exists reports_created_idx on public.reports(created_at desc);

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.blocks enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.activity_events enable row level security;
alter table public.reports enable row level security;
alter table public.library_items enable row level security;
alter table public.consumption_events enable row level security;
alter table public.private_library_notes enable row level security;
alter table public.private_consumption_context enable row level security;

create policy "Public profiles can be searched"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (
      is_public
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = (select auth.uid()) and b.blocked_id = id)
           or (b.blocker_id = id and b.blocked_id = (select auth.uid()))
      )
    )
  );

create policy "Users create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Users manage their follows"
  on public.follows for all to authenticated
  using (follower_id = (select auth.uid()))
  with check (follower_id = (select auth.uid()));

create policy "Users manage their blocks"
  on public.blocks for all to authenticated
  using (blocker_id = (select auth.uid()))
  with check (blocker_id = (select auth.uid()));

create policy "Users view their own lists or public lists"
  on public.lists for select to authenticated
  using (owner_id = (select auth.uid()) or (visibility = 'public' and exists (
    select 1 from public.profiles p where p.id = owner_id and p.is_public
  )));

create policy "Users manage their lists"
  on public.lists for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Users view items from visible lists"
  on public.list_items for select to authenticated
  using (exists (
    select 1 from public.lists l
    where l.id = list_id and (l.owner_id = (select auth.uid()) or l.visibility = 'public')
  ));

create policy "Users manage items from their lists"
  on public.list_items for all to authenticated
  using (exists (select 1 from public.lists l where l.id = list_id and l.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.lists l where l.id = list_id and l.owner_id = (select auth.uid())));

create policy "Users view followed public activity"
  on public.activity_events for select to authenticated
  using (exists (
    select 1 from public.follows f
    join public.profiles p on p.id = actor_id
    where f.follower_id = (select auth.uid())
      and f.followed_id = actor_id
      and p.is_public
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = (select auth.uid()) and b.blocked_id = actor_id)
           or (b.blocker_id = actor_id and b.blocked_id = (select auth.uid()))
      )
  ));

create policy "Users create their own activity"
  on public.activity_events for insert to authenticated
  with check (actor_id = (select auth.uid()));

create policy "Users manage their own library"
  on public.library_items for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Users view public library items"
  on public.library_items for select to authenticated
  using (is_public and exists (
    select 1 from public.profiles p where p.id = owner_id and p.is_public
  ));

create policy "Users manage their own consumption"
  on public.consumption_events for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Users view public consumption dates"
  on public.consumption_events for select to authenticated
  using (exists (
    select 1 from public.library_items li
    join public.profiles p on p.id = li.owner_id
    where li.id = library_item_id and li.is_public and p.is_public
  ));

create policy "Users manage private library notes"
  on public.private_library_notes for all to authenticated
  using (exists (
    select 1 from public.library_items li
    where li.id = library_item_id and li.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.library_items li
    where li.id = library_item_id and li.owner_id = (select auth.uid())
  ));

create policy "Users manage private consumption context"
  on public.private_consumption_context for all to authenticated
  using (exists (
    select 1 from public.consumption_events ce
    where ce.id = consumption_event_id and ce.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.consumption_events ce
    where ce.id = consumption_event_id and ce.owner_id = (select auth.uid())
  ));

create policy "Users submit reports"
  on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "Users view their submitted reports"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));

create or replace function public.record_library_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activity_events (actor_id, activity_type, title, related_id)
  values (new.owner_id, 'library_added', new.title, new.id);
  return new;
end;
$$;

create or replace function public.record_consumption_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare item_title text;
begin
  select title into item_title from public.library_items where id = new.library_item_id;
  insert into public.activity_events (actor_id, activity_type, title, related_id)
  values (new.owner_id, 'consumed', item_title, new.id);
  return new;
end;
$$;

create or replace function public.record_list_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.visibility = 'public' then
    insert into public.activity_events (actor_id, activity_type, title, related_id)
    values (new.owner_id, 'list_published', new.title, new.id::text);
  end if;
  return new;
end;
$$;

drop trigger if exists library_activity_trigger on public.library_items;
create trigger library_activity_trigger
  after insert on public.library_items
  for each row execute function public.record_library_activity();

drop trigger if exists consumption_activity_trigger on public.consumption_events;
create trigger consumption_activity_trigger
  after insert on public.consumption_events
  for each row execute function public.record_consumption_activity();

drop trigger if exists list_activity_trigger on public.lists;
create trigger list_activity_trigger
  after insert or update of visibility on public.lists
  for each row execute function public.record_list_activity();

create or replace function public.delete_current_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_current_account() from public;
grant execute on function public.delete_current_account() to authenticated;
