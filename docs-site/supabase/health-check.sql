begin;

create or replace function public.learn_health_check(challenge integer)
returns integer
language sql
stable
security invoker
set search_path = ''
as $$ select challenge $$;

revoke all on function public.learn_health_check(integer) from public;
grant execute on function public.learn_health_check(integer) to anon;

commit;
