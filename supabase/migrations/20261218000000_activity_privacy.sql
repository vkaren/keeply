-- Activity must remain readable only while its source is public and exists.
-- A security-definer check can see blocks in both directions, including blocks
-- created by the other account that are intentionally hidden by blocks RLS.
create or replace function public.is_profile_blocked(profile_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = profile_id)
       or (b.blocker_id = profile_id and b.blocked_id = (select auth.uid()))
  );
$$;
revoke all on function public.is_profile_blocked(uuid) from public;
grant execute on function public.is_profile_blocked(uuid) to authenticated;

drop policy "Public profiles can be searched" on public.profiles;
create policy "Public profiles can be searched" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (is_public and not public.is_profile_blocked(id)));

drop policy "Users view followed public activity" on public.activity_events;
create policy "Users view followed public activity"
  on public.activity_events for select to authenticated
  using (
    exists (
      select 1 from public.follows f
      join public.profiles p on p.id = actor_id
      where f.follower_id = (select auth.uid()) and f.followed_id = actor_id
        and p.is_public
        and not exists (
          select 1 from public.blocks b
          where (b.blocker_id = (select auth.uid()) and b.blocked_id = actor_id)
             or (b.blocker_id = actor_id and b.blocked_id = (select auth.uid()))
        )
    )
    and (
      (activity_type in ('library_added', 'status_changed') and exists (
        select 1 from public.library_items li
        where li.id = related_id and li.owner_id = actor_id and li.is_public
      ))
      or (activity_type = 'consumed' and exists (
        select 1 from public.consumption_events ce
        join public.library_items li on li.id = ce.library_item_id
        where ce.id = related_id and ce.owner_id = actor_id
          and li.owner_id = actor_id and li.is_public
      ))
      or (activity_type = 'list_published' and exists (
        select 1 from public.lists l
        where l.id::text = related_id and l.owner_id = actor_id and l.visibility = 'public'
      ))
    )
  );

-- Prevent writing an event owned by one user against another user's item.
create or replace function public.check_consumption_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.library_items li
    where li.id = new.library_item_id and li.owner_id = new.owner_id
  ) then
    raise exception 'Consumption owner must own its library item' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.check_consumption_owner() from public;
create trigger consumption_owner_check
  before insert or update on public.consumption_events
  for each row execute function public.check_consumption_owner();
