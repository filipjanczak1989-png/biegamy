-- 20261274_WYCOFANIE_plan_prosby.sql: cofa 20261274_plan_prosby.sql.
-- Co robi: przywraca plan_edytuj, plan_odpusc, plan_cofnij i delete_my_account do treści sprzed migracji, usuwa funkcje i tabelę próśb,
--   przywraca trainings_status_check do trzech wartości.
-- UWAGA: treningi ze statusem 'excused' (odpuszczone za zgodą trenera) wracają jako 'missed', bo stare ograniczenie nie zna czwartej wartości.
--   Tabela plan_prosby jest kasowana razem z prośbami; wpisy w plan_zmiany zostają.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-p1/supabase/migrations/20261274_WYCOFANIE_plan_prosby.sql"
begin;
set local lock_timeout = '5s';

do $pp$
declare def text; kotwica text; nowa text;
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'plan_edytuj';
  nowa := E'if rola = ''zawodnik'' and t.coach_id is not null then return jsonb_build_object(''ok'', false, ''blokada'', ''trenerski_prosba''); end if;';
  kotwica := E'if rola = ''zawodnik'' and t.coach_id is not null then wolne := array[''distance_km'', ''duration_min'', ''pace'', ''heart_rate'']; end if;';
  if def is not null and position(nowa in def) > 0 then execute replace(def, nowa, kotwica); end if;

  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'plan_odpusc';
  nowa := E'\n  if rola = ''zawodnik'' and t.coach_id is not null and t.date >= (now() at time zone ''Europe/Warsaw'')::date then return jsonb_build_object(''ok'', false, ''blokada'', ''trenerski_prosba''); end if;';
  if def is not null and position(nowa in def) > 0 then execute replace(def, nowa, ''); end if;

  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'plan_cofnij';
  nowa := E'if t.status is distinct from coalesce(z.po->>''status'', ''missed'') then return jsonb_build_object(''ok'', false, ''blokada'', ''zmieniony''); end if;';
  kotwica := E'if t.status is distinct from ''missed'' then return jsonb_build_object(''ok'', false, ''blokada'', ''zmieniony''); end if;';
  if def is not null and position(nowa in def) > 0 then execute replace(def, nowa, kotwica); end if;

  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'delete_my_account';
  nowa := E'DELETE FROM public.plan_prosby           WHERE athlete_id = v_athlete_id;\n  DELETE FROM public.plan_zmiany            WHERE athlete_id = v_athlete_id;\n  ';
  if def is not null and position(nowa in def) > 0 then execute replace(def, nowa, ''); end if;
end $pp$;

drop function if exists public.plan_prosba_zloz(uuid, text, jsonb, text);
drop function if exists public.plan_prosba_wycofaj(uuid);
drop function if exists public.plan_prosba_rozstrzygnij(uuid, text, text, boolean);
drop function if exists public.plan_prosby_odswiez();
drop function if exists public.plan__prosba_powiadom(uuid, uuid, uuid, text, text, text);
drop function if exists public.plan__prosba_opis(text, text, date, jsonb);
drop function if exists public.plan__skrocenie(numeric, integer, integer);
drop function if exists public.plan__prosby_wygas(uuid);
drop table if exists public.plan_prosby;

update public.trainings set status = 'missed' where status = 'excused';
alter table public.trainings drop constraint if exists trainings_status_check;
alter table public.trainings add constraint trainings_status_check check (status is null or status in ('planned', 'done', 'missed'));

do $pp$
begin
  if to_regclass('public.plan_prosby') is not null or to_regprocedure('public.plan_prosba_zloz(uuid,text,jsonb,text)') is not null then
    raise exception '20261274 WYCOFANIE: prośby wciąż są; nic nie zapisane';
  end if;
  if (select position('trenerski_prosba' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_edytuj') > 0
     or (select position('trenerski_prosba' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_odpusc') > 0
     or (select position('plan_prosby' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'delete_my_account') > 0 then
    raise exception '20261274 WYCOFANIE: funkcje nie wróciły do stanu sprzed; nic nie zapisane';
  end if;
end $pp$;

notify pgrst, 'reload schema';
commit;
