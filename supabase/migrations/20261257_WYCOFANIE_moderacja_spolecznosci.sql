-- 20261257_WYCOFANIE_moderacja_spolecznosci.sql — cofa 20261257: wpis_usun(uuid) i wpis_komentarz_usun(uuid) w wersjach sprzed moderacji
-- (z 20261251 i 20261253, uprawnienia jak wtedy: authenticated i service_role), wpisy_uprawnienia_dla bez pola moderator, bez wpisy_moderator_dla.
-- Tabela moderatorzy znika. moderacja_dziennik znika tylko pusta; z wierszami zostaje (to zapis decyzji moderatora) i komunikat to mówi.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-moderacja-spol/supabase/migrations/20261257_WYCOFANIE_moderacja_spolecznosci.sql" ; echo "kod: $?"

begin;

drop function if exists public.wpis_usun(uuid, text);
create or replace function public.wpis_usun(p_wpis_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_zdj text; v_jest boolean;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'WPIS_USUN_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select w.zdjecie_sciezka, true into v_zdj, v_jest from public.wpisy w where w.id = p_wpis_id and w.athlete_id = v_ja;
  if v_jest is not true then
    raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';
  end if;
  delete from public.spolecznosc_brawa b where b.klucz = 'p:' || p_wpis_id::text;
  delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || p_wpis_id::text;
  delete from public.wpisy w where w.id = p_wpis_id and w.athlete_id = v_ja;
  return jsonb_build_object('ok', true, 'zdjecie_sciezka', v_zdj);
end $$;
revoke all on function public.wpis_usun(uuid) from public, anon;
grant execute on function public.wpis_usun(uuid) to authenticated, service_role;

drop function if exists public.wpis_komentarz_usun(uuid, text);
create or replace function public.wpis_komentarz_usun(p_komentarz_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_jest boolean;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then raise exception 'KOMENTARZ_USUN_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  select true into v_jest from public.wpisy_komentarze c join public.wpisy w on w.id = c.wpis_id
   where c.id = p_komentarz_id and (c.athlete_id = v_ja or w.athlete_id = v_ja);
  if v_jest is not true then raise exception 'KOMENTARZ_USUN_BRAK: nie ma takiego komentarza albo nie możesz go usunąć'; end if;
  delete from public.wpisy_komentarze c where c.id = p_komentarz_id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.wpis_komentarz_usun(uuid) from public, anon;
grant execute on function public.wpis_komentarz_usun(uuid) to authenticated, service_role;

create or replace function public.wpisy_uprawnienia_dla(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ath uuid; v_utw timestamptz; v_dni integer := 0; v_wiek integer := 0;
begin
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id, a.created_at into v_ath, v_utw from public.athletes a where a.user_id = p_uid limit 1;
  if v_ath is not null then
    select count(distinct (t.logged_at at time zone 'Europe/Warsaw')::date) into v_dni
      from public.training_logs t
     where t.athlete_id = v_ath
       and t.logged_at is not null
       and t.distance_km >= 1
       and coalesce(btrim(t.training_type), '') <> 'odpoczynek'
       and coalesce(t.training_type, '') not like '\_\_badge\_\_%';
    v_wiek := greatest(0, floor(extract(epoch from (now() - v_utw)) / 86400))::integer;
  end if;
  return jsonb_build_object('dni_treningowe', v_dni, 'wiek_konta_dni', v_wiek, 'moze_tekst', v_dni >= 1, 'moze_zdjecie', v_dni >= 3 and v_wiek >= 3);
end $$;

drop function if exists public.wpisy_moderator_dla(uuid);
drop table if exists public.moderatorzy;
do $$
begin
  if to_regclass('public.moderacja_dziennik') is not null and not exists (select 1 from public.moderacja_dziennik) then
    execute 'drop table public.moderacja_dziennik';
  end if;
end $$;

notify pgrst, 'reload schema';

do $$
begin
  if to_regprocedure('public.wpis_usun(uuid)') is null or to_regprocedure('public.wpis_komentarz_usun(uuid)') is null
     or to_regprocedure('public.wpis_usun(uuid,text)') is not null or to_regprocedure('public.wpis_komentarz_usun(uuid,text)') is not null
     or to_regprocedure('public.wpisy_moderator_dla(uuid)') is not null or to_regclass('public.moderatorzy') is not null
     or has_function_privilege('anon', 'public.wpis_usun(uuid)', 'EXECUTE') or not has_function_privilege('authenticated', 'public.wpis_komentarz_usun(uuid)', 'EXECUTE') then
    raise exception 'wycofanie 20261257: stan niezgodny z oczekiwanym';
  end if;
end $$;

select case when to_regclass('public.moderacja_dziennik') is null then 'wycofanie 20261257: gotowe'
            else 'wycofanie 20261257: gotowe; moderacja_dziennik ZOSTAŁ (ma wiersze), usuń ręcznie po decyzji' end as komunikat;
commit;
