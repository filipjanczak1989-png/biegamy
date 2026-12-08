-- 20261258_WYCOFANIE_forma_statystyki.sql — cofa 20261258: znika forma_statystyki, suma_biegowa wraca do ciała z własnym parserem czasu
-- (stan produkcji sprzed 20261258, przepisany z pg_get_functiondef 8.12), dopiero potem znika forma_czas_s. Kolejność ważna: odwrotna
-- zostawiłaby suma_biegowa wołającą nieistniejącą funkcję (karta miesiąca w share-card i miesiac-cron padłyby przy pierwszym wywołaniu).
-- Uprawnienia suma_biegowa bez zmian (create or replace je zachowuje: tylko service_role).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-forma-baza/supabase/migrations/20261258_WYCOFANIE_forma_statystyki.sql" ; echo "kod: $?"

begin;

drop function if exists public.forma_statystyki(uuid);

create or replace function public.suma_biegowa(p_athlete_id uuid, p_od timestamptz, p_do timestamptz)
returns table(suma numeric, ile integer, najdluzszy numeric, sekundy bigint)
language sql
stable
security definer
set search_path = 'public', 'pg_temp'
as $function$
  select
    coalesce(sum(t.distance_km), 0)::numeric                       as suma,
    count(*)::integer                                              as ile,
    coalesce(max(t.distance_km), 0)::numeric                       as najdluzszy,
    coalesce(sum(
      case when t.duration ~ '^[0-9]+:[0-9]{2}(:[0-9]{2})?$' then
        case when length(t.duration) - length(replace(t.duration, ':', '')) = 2
             then split_part(t.duration, ':', 1)::bigint * 3600
                + split_part(t.duration, ':', 2)::bigint * 60
                + split_part(t.duration, ':', 3)::bigint
             else split_part(t.duration, ':', 1)::bigint * 60
                + split_part(t.duration, ':', 2)::bigint
        end
      else 0 end
    ), 0)::bigint                                                  as sekundy
  from public.training_logs t
  where t.athlete_id = p_athlete_id
    and t.logged_at >= p_od
    and t.logged_at <  p_do
    and t.distance_km > 0
    and coalesce(t.training_type, '') not like '\_\_badge\_\_%'
    and public.is_run_type(t.training_type);
$function$;

drop function if exists public.forma_czas_s(text);

notify pgrst, 'reload schema';

do $$
begin
  if to_regprocedure('public.forma_statystyki(uuid)') is not null or to_regprocedure('public.forma_czas_s(text)') is not null
     or to_regprocedure('public.suma_biegowa(uuid,timestamptz,timestamptz)') is null
     or (select p.prosrc from pg_proc p where p.oid = 'public.suma_biegowa(uuid,timestamptz,timestamptz)'::regprocedure) ~ 'forma_czas_s'
     or has_function_privilege('authenticated', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.suma_biegowa(uuid,timestamptz,timestamptz)', 'EXECUTE') then
    raise exception 'wycofanie 20261258: stan niezgodny z oczekiwanym';
  end if;
end $$;

select 'wycofanie 20261258: gotowe' as komunikat;
commit;
