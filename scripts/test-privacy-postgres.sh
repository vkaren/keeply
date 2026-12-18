#!/usr/bin/env bash
set -euo pipefail

# Exercise real PostgreSQL RLS with a minimal auth schema when the Supabase
# container stack is unavailable. Full Supabase validation remains a release step.
postgres_bin="${POSTGRES_BIN:-/usr/lib/postgresql/16/bin}"
qa_dir="$(mktemp -d /tmp/keeply-privacy.XXXXXX)"
cleanup() {
  "$postgres_bin/pg_ctl" -D "$qa_dir/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$qa_dir"
}
trap cleanup EXIT
"$postgres_bin/initdb" -D "$qa_dir/data" -A trust --no-instructions >/dev/null
"$postgres_bin/pg_ctl" -D "$qa_dir/data" -l "$qa_dir/server.log" -o "-F -k $qa_dir -h '' -p 55439" -w start >/dev/null
export PGHOST="$qa_dir" PGPORT=55439 PGDATABASE=postgres
psql -X -v ON_ERROR_STOP=1 <<'SQL'
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
SQL
for migration in supabase/migrations/*.sql; do
  psql -X -v ON_ERROR_STOP=1 -f "$migration" >/dev/null
done
psql -X -v ON_ERROR_STOP=1 <<'SQL'
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- Assertion helpers for the pgTAP-shaped fixture, raising on any failure.
create function public.plan(integer) returns text language sql as $$ select 'PostgreSQL policy smoke tests'::text $$;
create function public.is(actual integer, expected integer, label text) returns text language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception '% (expected %, received %)', label, expected, actual;
  end if;
  return 'ok - ' || label;
end;
$$;
create function public.finish() returns setof text language sql as $$ select 'Policy assertions passed'::text $$;
SQL
sed '/create extension if not exists pgtap/d' supabase/tests/privacy.test.sql | psql -X -v ON_ERROR_STOP=1
