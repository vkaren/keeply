begin;
create extension if not exists pgtap with schema extensions;
select plan(10);
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'owner@example.test'),
  ('22222222-2222-4222-8222-222222222222', 'viewer@example.test');
insert into public.profiles (id, username, avatar_seed, is_public) values
  ('11111111-1111-4111-8111-111111111111', 'test_owner', 'Owner', true),
  ('22222222-2222-4222-8222-222222222222', 'test_viewer', 'Viewer', true);
insert into public.follows (follower_id, followed_id) values
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111');
insert into public.library_items (id, owner_id, title, type, status, is_public) values
  ('privacy-item', '11111111-1111-4111-8111-111111111111', 'Public book', 'book', 'completed', true);
insert into public.private_library_notes values ('privacy-item', 'Secret');
set local role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select is((select count(*)::int from public.activity_events), 1, 'Follower sees public item activity');
select is((select count(*)::int from public.private_library_notes), 0, 'Private notes are hidden');
with changed as (update public.library_items set title = 'Changed' where id = 'privacy-item' returning id)
select is((select count(*)::int from changed), 0, 'Other account cannot edit item');
reset role;
insert into public.consumption_events (id, library_item_id, owner_id, consumed_on) values
  ('privacy-consumption', 'privacy-item', '11111111-1111-4111-8111-111111111111', '2026-12-18');
insert into public.private_consumption_context values ('privacy-consumption', 'Secret context');
set local role authenticated;
select is((select count(*)::int from public.private_consumption_context), 0, 'Private consumption context is hidden');
reset role;
do $$
begin
  begin
    insert into public.consumption_events (id, library_item_id, owner_id, consumed_on) values
      ('wrong-owner', 'privacy-item', '22222222-2222-4222-8222-222222222222', '2026-12-18');
    raise exception 'Mismatched consumption owner was accepted';
  exception when check_violation then
    null;
  end;
end;
$$;
select is((select count(*)::int from public.consumption_events where id = 'wrong-owner'), 0, 'Consumption must belong to item owner');
update public.library_items set is_public = false where id = 'privacy-item';
set local role authenticated;
select is((select count(*)::int from public.activity_events), 0, 'Making item private withdraws activity');
reset role;
update public.library_items set is_public = true where id = 'privacy-item';
update public.profiles set is_public = false where username = 'test_owner';
set local role authenticated;
select is((select count(*)::int from public.activity_events), 0, 'Making profile private withdraws activity');
reset role;
update public.profiles set is_public = true where username = 'test_owner';
insert into public.blocks (blocker_id, blocked_id) values
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111');
set local role authenticated;
select is((select count(*)::int from public.activity_events), 0, 'Blocking withdraws activity');
reset role;
delete from public.blocks;
insert into public.blocks (blocker_id, blocked_id) values
  ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');
set local role authenticated;
select is((select count(*)::int from public.activity_events), 0, 'Owner blocking viewer withdraws activity');
reset role;
delete from public.blocks;
delete from public.library_items where id = 'privacy-item';
set local role authenticated;
select is((select count(*)::int from public.activity_events), 0, 'Deleted item activity is hidden');
select * from finish();
rollback;
