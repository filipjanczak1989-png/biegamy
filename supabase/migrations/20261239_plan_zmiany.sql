-- 20261239_plan_zmiany.sql — zmiany w planie zawodnika ze śladem, cofnięciem i wiedzą trenera (etap 1 przesuwania, decyzje 1.12.2026).
--
-- PO CO: do tej pory zawodnik przesuwał, edytował i usuwał trening z planu bez śladu; trening od trenera mógł usunąć po cichu, a zmiana
--   kilometrów nadpisywała plan trenera. Od teraz każda taka zmiana idzie przez funkcję: zapisuje wpis w historii (stan przed i po),
--   da się ją cofnąć, a przy treningu od trenera trener dostaje powiadomienie.
-- CO POWSTAJE:
--   public.plan_zmiany            — historia: który trening, czyje konto, kto, rodzaj (przesuniecie | edycja | odpuszczenie | usuniecie),
--                                   skąd (plan | dzis | okienko), stan przed i po, kiedy, kiedy cofnięto. Odczyt: właściciel i jego trener.
--                                   Zapis z przeglądarki żaden; piszą tylko funkcje niżej.
--   plan_akcent(typ)              — mocny trening: długi, tempo, progresja, interwały, start, wyścig (waga wysiłku >= 2,5 we wspólnych regułach;
--                                   zgodność listy pilnuje tests/blizna-448).
--   plan_przesun_podglad(id, na)  — tylko czyta: blokada albo lista ostrzeżeń. Jedna prawda o zasadach dla Planu, Dziś i Okienka.
--   plan_przesun(id, na, skad, potwierdzam) — zmienia dzień. Dzień odpoczynku z dnia docelowego wraca na dzień źródłowy (zamiana).
--   plan_edytuj(id, pola, skad)   — zmienia rodzaj, km, czas, tempo, tętno, opis, rozpiskę; w treningu od trenera zawodnik tylko km, czas, tempo, tętno.
--   plan_odpusc(id, powod, skad)  — „nie zrobię”: status missed, trening zostaje w planie.
--   plan_usun(id, skad)           — usuwa trening BEZ trenera (albo własny trening trenera); cały wiersz zostaje w historii.
--   plan_cofnij(zmiana)           — przywraca stan sprzed zmiany, o ile treningu od tamtej pory nikt nie ruszał.
-- ZASADY PRZESUNIĘCIA: tylko trening zaplanowany, z dziś albo z przyszłości, na dzień od dziś, w tym samym tygodniu (pon.–niedz.), nie na dzień
--   startu. Ostrzeżenia wymagające drugiego potwierdzenia: mocny trening dzień przed albo po innym mocnym; mocny trening 1–2 dni przed startem.
--   Ostrzeżenie zwykłe: w dniu docelowym jest już inny trening.
-- ZMIANY W ISTNIEJĄCYCH ZABEZPIECZENIACH (obie odwraca WYCOFANIE):
--   1) polityka trainings_athlete_delete: zawodnik usuwa wprost tylko trening bez trenera (dotąd: każdy swój zaplanowany, także trenerski);
--   2) strażnik planu trainings_guard_coach_plan przepuszcza zapis wykonywany przez funkcje bazy (current_user inny niż authenticated i anon),
--      tak jak robi to już athletes_coach_id_zamek. Zapis wprost z przeglądarki jest sprawdzany jak dotąd.
-- STANY: pusta baza (brak tabeli treningów) → komunikat, bez zmian. Tabela historii już jest z właściwymi kolumnami → funkcje i zasady od nowa,
--   dane zostają. Wyjątek (nic nie zmienione): inne kolumny historii, strażnik bez znanego początku, asercje nie przechodzą.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/plan-zmiany-test.sh (przed wdrożeniem z PZ_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261239_plan_zmiany.sql"
-- Wycofanie: 20261239_WYCOFANIE_plan_zmiany.sql.

begin;

create temp table if not exists _pz_komunikat (komunikat text) on commit drop;
truncate _pz_komunikat;

do $pz$
declare kol text; def text; kotwica text := E'begin\n  if uid is null then return new; end if;'; nowa text := E'begin\n  if uid is null then return new; end if;\n  if current_user not in (''authenticated'', ''anon'') then return new; end if;   -- 20261239: zapis przez funkcje bazy (plan_przesun i pokrewne)';
begin
  if to_regclass('public.trainings') is null or to_regclass('public.athletes') is null or to_regclass('public.notifications') is null then
    insert into _pz_komunikat values ('plan_zmiany: brak tabel planu (pusta baza): nic nie zmienione'); return;
  end if;
  if to_regclass('public.plan_zmiany') is not null then
    select string_agg(column_name, ',' order by column_name) into kol from information_schema.columns where table_schema = 'public' and table_name = 'plan_zmiany';
    if kol is distinct from 'athlete_id,cofnieto_at,id,kto,po,przed,rodzaj,training_id,trenerski,utworzono,zrodlo' then
      raise exception 'plan_zmiany: istniejąca tabela ma inne kolumny (%): stan częściowy, nic nie zmienione', kol; end if;
    insert into _pz_komunikat values ('plan_zmiany już była: funkcje i zasady ustawione od nowa, historia bez zmian');
  else
    insert into _pz_komunikat values ('utworzono plan_zmiany i funkcje zmian planu');
  end if;

  -- strażnik planu: dopisanie jednej linii do treści z bazy (bez przepisywania funkcji z pamięci)
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'trainings_guard_coach_plan';
  if def is null then raise exception 'plan_zmiany: brak funkcji trainings_guard_coach_plan'; end if;
  if position('current_user not in (''authenticated'', ''anon'')' in def) = 0 then
    if (length(def) - length(replace(def, kotwica, ''))) / length(kotwica) is distinct from 1 then
      raise exception 'plan_zmiany: strażnik planu ma inny początek niż znany (kotwica nie występuje dokładnie raz): nic nie zmienione'; end if;
    execute replace(def, kotwica, nowa);
  end if;

  execute $sql$
    create table if not exists public.plan_zmiany (
      id          uuid primary key default gen_random_uuid(),
      training_id uuid,
      athlete_id  uuid not null references public.athletes(id) on delete cascade,
      kto         uuid not null,
      rodzaj      text not null check (rodzaj in ('przesuniecie', 'edycja', 'odpuszczenie', 'usuniecie')),
      zrodlo      text not null check (zrodlo in ('plan', 'dzis', 'okienko')),
      trenerski   boolean not null,
      przed       jsonb not null,
      po          jsonb,
      utworzono   timestamptz not null default now(),
      cofnieto_at timestamptz
    )$sql$;
  execute 'create index if not exists plan_zmiany_konto_idx on public.plan_zmiany (athlete_id, utworzono desc)';
  execute 'create index if not exists plan_zmiany_trening_idx on public.plan_zmiany (training_id)';
  execute $sql$comment on table public.plan_zmiany is 'Historia zmian planu (20261239): przesunięcia, edycje, odpuszczenia i usunięcia ze stanem przed i po. Odczyt: właściciel i jego trener. Zapis tylko przez funkcje plan_*.'$sql$;
  execute 'alter table public.plan_zmiany enable row level security';
  execute 'revoke all on table public.plan_zmiany from public, anon, authenticated';
  execute 'grant select on table public.plan_zmiany to authenticated';
  execute 'grant select, insert, update, delete on table public.plan_zmiany to service_role';
  execute 'drop policy if exists plan_zmiany_odczyt on public.plan_zmiany';
  execute $sql$create policy plan_zmiany_odczyt on public.plan_zmiany for select to authenticated
    using (athlete_id in (select a.id from public.athletes a where a.user_id = (select auth.uid()) or a.coach_id = (select auth.uid())))$sql$;

  -- zawodnik usuwa wprost tylko trening bez trenera
  execute 'drop policy if exists trainings_athlete_delete on public.trainings';
  execute $sql$create policy trainings_athlete_delete on public.trainings for delete
    using (athlete_id in (select athletes.id from public.athletes where athletes.user_id = auth.uid()) and status = 'planned' and coach_id is null)$sql$;
end $pz$;

-- ── funkcje (tylko gdy są tabele planu) ──
do $pz$
begin
  if to_regclass('public.plan_zmiany') is null then return; end if;

  execute $f$
create or replace function public.plan_akcent(p_typ text) returns boolean
language sql immutable parallel safe set search_path = pg_catalog as $$
  -- Wzorzec tekstowy, celowo NIE lista w nawiasach: tools/sprawdz-run-types.py bierze każdą taką listę z nazwami typów za pełną listę typów
  -- biegu, a to jest tylko jej podzbiór (mocne treningi). Zgodność z wagami wysiłku pilnuje tests/blizna-448.
  select coalesce(lower(btrim(p_typ)) ~ '^(długi|tempo|progresja|interwały|start|wyścig)$', false);
$$ $f$;

  execute $f$
create or replace function public.plan__dzien(p_d date) returns text
language sql immutable parallel safe set search_path = pg_catalog as $$
  select (array['poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę', 'niedzielę'])[extract(isodow from p_d)::int] || ' ' || extract(day from p_d)::int || '.' || lpad(extract(month from p_d)::int::text, 2, '0');
$$ $f$;

  -- kto woła i czy wolno: 'zawodnik' (właściciel konta), 'trener' (autor treningu), null (obcy albo brak treningu)
  execute $f$
create or replace function public.plan__rola(p_athlete uuid, p_coach uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when auth.uid() is null then null
              when exists (select 1 from public.athletes a where a.id = p_athlete and a.user_id = auth.uid()) then 'zawodnik'
              when p_coach is not null and p_coach = auth.uid() then 'trener' end;
$$ $f$;

  -- dni startu konta: treningi „Start”/„Wyścig” w planie i daty z celów startowych (napis JSON; zły napis = brak dat)
  execute $f$
create or replace function public.plan__starty(p_athlete uuid, p_od date, p_do date) returns setof date
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare cele text; e jsonb;
begin
  return query select t.date from public.trainings t where t.athlete_id = p_athlete and t.date between p_od and p_do and lower(btrim(t.type)) in ('start', 'wyścig');
  select a.race_goals into cele from public.athletes a where a.id = p_athlete;
  if cele is null or btrim(cele) = '' then return; end if;
  begin
    for e in select * from jsonb_array_elements(cele::jsonb) loop
      if jsonb_typeof(e) = 'object' and (e->>'date') ~ '^\d{4}-\d{2}-\d{2}$' and (e->>'date')::date between p_od and p_do then return next (e->>'date')::date; end if;
    end loop;
  exception when others then return;
  end;
end $$ $f$;

  execute $f$
create or replace function public.plan_przesun_podglad(p_training uuid, p_na date) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare t public.trainings; rola text; dzis date := (now() at time zone 'Europe/Warsaw')::date; blokada text; ostrz text[] := '{}'; potw boolean := false;
        odpoczynki integer; inne integer;
begin
  select * into t from public.trainings where id = p_training;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null or p_na is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;

  if t.status is distinct from 'planned' then blokada := 'nie_zaplanowany';
  elsif t.date < dzis then blokada := 'przeszly';
  elsif p_na = t.date then blokada := 'ten_sam_dzien';
  elsif p_na < dzis then blokada := 'cel_przeszly';
  elsif date_trunc('week', p_na::timestamp) is distinct from date_trunc('week', t.date::timestamp) then blokada := 'inny_tydzien';
  elsif exists (select 1 from public.plan__starty(t.athlete_id, p_na, p_na)) and lower(btrim(t.type)) not in ('start', 'wyścig') then blokada := 'dzien_startu';
  end if;

  if blokada is null then
    select count(*) filter (where lower(btrim(x.type)) = 'odpoczynek'), count(*) filter (where lower(btrim(x.type)) <> 'odpoczynek')
      into odpoczynki, inne from public.trainings x where x.athlete_id = t.athlete_id and x.date = p_na and x.id <> t.id and x.status = 'planned';
    if inne > 0 then ostrz := array_append(ostrz, 'dwa_treningi'); end if;
    if public.plan_akcent(t.type) then
      if exists (select 1 from public.trainings x where x.athlete_id = t.athlete_id and x.id <> t.id and x.date in (p_na - 1, p_na + 1) and x.status is distinct from 'missed' and public.plan_akcent(x.type) and lower(btrim(x.type)) not in ('start', 'wyścig')) then   -- start ma własne ostrzeżenie
        ostrz := array_append(ostrz, 'akcent_obok'); potw := true; end if;
      if lower(btrim(t.type)) not in ('start', 'wyścig') and exists (select 1 from public.plan__starty(t.athlete_id, p_na + 1, p_na + 2)) then
        ostrz := array_append(ostrz, 'przed_startem'); potw := true; end if;
    end if;
  end if;

  return jsonb_build_object('ok', blokada is null, 'blokada', blokada, 'ostrzezenia', to_jsonb(ostrz), 'potwierdz', potw,
    'zamiana_odpoczynku', blokada is null and coalesce(odpoczynki, 0) > 0 and coalesce(inne, 0) = 0,
    'trening', jsonb_build_object('id', t.id, 'typ', left(t.type, 40), 'km', t.distance_km, 'z', t.date, 'na', p_na, 'trenerski', t.coach_id is not null), 'rola', rola);
end $$ $f$;

  -- powiadomienie trenera o zmianie zrobionej przez zawodnika w treningu trenera (trener bez profilu zawodnika go nie dostanie: nie ma dokąd)
  execute $f$
create or replace function public.plan__powiadom(p_athlete uuid, p_coach uuid, p_tresc text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare odbiorca uuid; imie text;
begin
  if p_coach is null then return; end if;
  select c.id into odbiorca from public.athletes c where c.user_id = p_coach order by c.created_at limit 1;
  if odbiorca is null then return; end if;
  select coalesce(nullif(split_part(btrim(a.full_name), ' ', 1), ''), 'Zawodnik') into imie from public.athletes a where a.id = p_athlete;
  insert into public.notifications (athlete_id, from_athlete_id, type, message, read) values (odbiorca, p_athlete, 'plan_zmiana', left(imie || ': ' || p_tresc, 300), false);
end $$ $f$;

  execute $f$
create or replace function public.plan_przesun(p_training uuid, p_na date, p_zrodlo text default 'plan', p_potwierdzam boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trainings; v jsonb; zm uuid; odp jsonb := '[]'::jsonb; r record;
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  perform 1 from public.trainings where id = p_training for update;
  v := public.plan_przesun_podglad(p_training, p_na);
  if not (v->>'ok')::boolean then return v; end if;
  if (v->>'potwierdz')::boolean and p_potwierdzam is not true then return v || jsonb_build_object('ok', false, 'wymaga_potwierdzenia', true); end if;
  select * into t from public.trainings where id = p_training;

  if (v->>'zamiana_odpoczynku')::boolean then
    for r in select x.id from public.trainings x where x.athlete_id = t.athlete_id and x.date = p_na and x.id <> t.id and x.status = 'planned' and lower(btrim(x.type)) = 'odpoczynek' for update loop
      update public.trainings set date = t.date where id = r.id;
      odp := odp || to_jsonb(r.id);
    end loop;
  end if;
  update public.trainings set date = p_na where id = t.id;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'przesuniecie', p_zrodlo, t.coach_id is not null,
            jsonb_build_object('date', t.date), jsonb_build_object('date', p_na, 'odpoczynki', odp, 'ostrzezenia', v->'ostrzezenia')) returning id into zm;
  if t.coach_id is not null and v->>'rola' = 'zawodnik' then
    perform public.plan__powiadom(t.athlete_id, t.coach_id, 'trening „' || left(t.type, 40) || '” przesunięty z ' || public.plan__dzien(t.date) || ' na ' || public.plan__dzien(p_na) || '.');
  end if;
  return v || jsonb_build_object('ok', true, 'zmiana', zm);
end $$ $f$;

  execute $f$
create or replace function public.plan_edytuj(p_training uuid, p_pola jsonb, p_zrodlo text default 'plan') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trainings; n public.trainings; rola text; dzis date := (now() at time zone 'Europe/Warsaw')::date; k text; przed jsonb := '{}'::jsonb; po jsonb := '{}'::jsonb; zm uuid;
        wolne text[] := array['type', 'distance_km', 'duration_min', 'pace', 'heart_rate', 'description', 'steps', 'steps_version']; stary jsonb; nowy jsonb;
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  select * into t from public.trainings where id = p_training for update;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null or p_pola is null or jsonb_typeof(p_pola) <> 'object' then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  if t.date < dzis then return jsonb_build_object('ok', false, 'blokada', 'przeszly'); end if;
  if rola = 'zawodnik' and t.coach_id is not null then wolne := array['distance_km', 'duration_min', 'pace', 'heart_rate']; end if;
  for k in select jsonb_object_keys(p_pola) loop
    if not (k = any (wolne)) then return jsonb_build_object('ok', false, 'blokada', 'pole', 'pole', left(k, 30)); end if;
  end loop;
  begin
    n := jsonb_populate_record(t, p_pola);
  exception when others then return jsonb_build_object('ok', false, 'blokada', 'wartosc');
  end;
  if n.type is null or btrim(n.type) = '' or char_length(n.type) > 40 or n.distance_km < 0 or n.distance_km > 500 or n.duration_min < 0 or n.duration_min > 3000
     or char_length(n.pace) > 20 or char_length(n.heart_rate) > 20 or char_length(n.description) > 4000 or pg_column_size(n.steps) > 20000 then
    return jsonb_build_object('ok', false, 'blokada', 'wartosc'); end if;
  stary := to_jsonb(t); nowy := to_jsonb(n);
  for k in select jsonb_object_keys(p_pola) loop
    if (stary->k) is distinct from (nowy->k) then przed := przed || jsonb_build_object(k, stary->k); po := po || jsonb_build_object(k, nowy->k); end if;
  end loop;
  if po = '{}'::jsonb then return jsonb_build_object('ok', true, 'bez_zmian', true); end if;
  update public.trainings set type = n.type, distance_km = n.distance_km, duration_min = n.duration_min, pace = n.pace, heart_rate = n.heart_rate,
         description = n.description, steps = n.steps, steps_version = n.steps_version where id = t.id;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'edycja', p_zrodlo, t.coach_id is not null, przed, po) returning id into zm;
  if t.coach_id is not null and rola = 'zawodnik' then
    perform public.plan__powiadom(t.athlete_id, t.coach_id, 'zmiana w treningu „' || left(t.type, 40) || '” na ' || public.plan__dzien(t.date)
      || case when po ? 'distance_km' then ': ' || coalesce(przed->>'distance_km', '—') || ' → ' || coalesce(po->>'distance_km', '—') || ' km' else '' end || '.');
  end if;
  return jsonb_build_object('ok', true, 'zmiana', zm, 'zmienione', (select jsonb_agg(x) from jsonb_object_keys(po) x));
end $$ $f$;

  execute $f$
create or replace function public.plan_odpusc(p_training uuid, p_powod text default null, p_zrodlo text default 'plan') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trainings; rola text; zm uuid; powod text := nullif(left(btrim(coalesce(p_powod, '')), 200), '');
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  select * into t from public.trainings where id = p_training for update;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  update public.trainings set status = 'missed' where id = t.id;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'odpuszczenie', p_zrodlo, t.coach_id is not null, jsonb_build_object('status', t.status), jsonb_build_object('status', 'missed', 'powod', powod)) returning id into zm;
  if t.coach_id is not null and rola = 'zawodnik' then
    perform public.plan__powiadom(t.athlete_id, t.coach_id, 'trening „' || left(t.type, 40) || '” z ' || public.plan__dzien(t.date) || ' odpuszczony' || coalesce(' (' || powod || ')', '') || '.');
  end if;
  return jsonb_build_object('ok', true, 'zmiana', zm);
end $$ $f$;

  execute $f$
create or replace function public.plan_usun(p_training uuid, p_zrodlo text default 'plan') returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare t public.trainings; rola text; zm uuid;
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  select * into t from public.trainings where id = p_training for update;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if rola = 'zawodnik' and t.coach_id is not null then return jsonb_build_object('ok', false, 'blokada', 'trenerski'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'usuniecie', p_zrodlo, t.coach_id is not null, to_jsonb(t), null) returning id into zm;
  delete from public.trainings where id = t.id;
  return jsonb_build_object('ok', true, 'zmiana', zm);
end $$ $f$;

  execute $f$
create or replace function public.plan_cofnij(p_zmiana uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare z public.plan_zmiany; t public.trainings; uid uuid := auth.uid(); wlasciciel boolean; trener boolean; k text; teraz jsonb; r jsonb; s public.trainings;
begin
  if uid is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select * into z from public.plan_zmiany where id = p_zmiana for update;
  if not found then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select exists (select 1 from public.athletes a where a.id = z.athlete_id and a.user_id = uid), exists (select 1 from public.athletes a where a.id = z.athlete_id and a.coach_id = uid) into wlasciciel, trener;
  -- zawodnik cofa tylko własne zmiany; trener cofa zmiany w swoich treningach (także te zrobione przez zawodnika) i własne
  if not ((wlasciciel and z.kto = uid) or (trener and (z.trenerski or z.kto = uid))) then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if z.cofnieto_at is not null then return jsonb_build_object('ok', false, 'blokada', 'juz_cofniete'); end if;

  if z.rodzaj = 'usuniecie' then
    if exists (select 1 from public.trainings where id = z.training_id) then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
    s := jsonb_populate_record(null::public.trainings, z.przed);
    insert into public.trainings select s.*;
  else
    select * into t from public.trainings where id = z.training_id for update;
    if not found then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
    teraz := to_jsonb(t);
    if z.rodzaj = 'przesuniecie' then
      if t.status is distinct from 'planned' or (teraz->>'date') is distinct from (z.po->>'date') then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
      update public.trainings set date = (z.przed->>'date')::date where id = t.id;
      for r in select * from jsonb_array_elements(coalesce(z.po->'odpoczynki', '[]'::jsonb)) loop
        update public.trainings set date = (z.po->>'date')::date where id = (r #>> '{}')::uuid and date = (z.przed->>'date')::date and status = 'planned';
      end loop;
    elsif z.rodzaj = 'odpuszczenie' then
      if t.status is distinct from 'missed' then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
      update public.trainings set status = z.przed->>'status' where id = t.id;
    else
      for k in select jsonb_object_keys(z.po) loop
        if (teraz->k) is distinct from (z.po->k) then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
      end loop;
      s := jsonb_populate_record(t, z.przed);
      update public.trainings set type = s.type, distance_km = s.distance_km, duration_min = s.duration_min, pace = s.pace, heart_rate = s.heart_rate,
             description = s.description, steps = s.steps, steps_version = s.steps_version where id = t.id;
    end if;
  end if;
  update public.plan_zmiany set cofnieto_at = now() where id = z.id;
  if z.trenerski and wlasciciel and not trener then
    perform public.plan__powiadom(z.athlete_id, (select x.coach_id from public.trainings x where x.id = z.training_id),
      'cofnięta zmiana w treningu „' || coalesce((select left(x.type, 40) from public.trainings x where x.id = z.training_id), 'trening') || '”.');
  end if;
  return jsonb_build_object('ok', true, 'rodzaj', z.rodzaj, 'trening', z.training_id);
end $$ $f$;

  -- wykonanie tylko dla zalogowanych; funkcje pomocnicze (plan__*) niedostępne z przeglądarki
  execute 'revoke all on function public.plan_akcent(text), public.plan__dzien(date), public.plan__rola(uuid, uuid), public.plan__starty(uuid, date, date), public.plan__powiadom(uuid, uuid, text), public.plan_przesun_podglad(uuid, date), public.plan_przesun(uuid, date, text, boolean), public.plan_edytuj(uuid, jsonb, text), public.plan_odpusc(uuid, text, text), public.plan_usun(uuid, text), public.plan_cofnij(uuid) from public, anon, authenticated';
  execute 'grant execute on function public.plan_akcent(text), public.plan_przesun_podglad(uuid, date), public.plan_przesun(uuid, date, text, boolean), public.plan_edytuj(uuid, jsonb, text), public.plan_odpusc(uuid, text, text), public.plan_usun(uuid, text), public.plan_cofnij(uuid) to authenticated, service_role';
  execute 'grant execute on function public.plan__dzien(date), public.plan__rola(uuid, uuid), public.plan__starty(uuid, date, date), public.plan__powiadom(uuid, uuid, text) to service_role';
end $pz$;

-- ── asercje: przy błędzie wyjątek i nic nie zmienione ──
do $pz$
declare f text;
begin
  if to_regclass('public.plan_zmiany') is null then return; end if;
  if not (select relrowsecurity from pg_class where oid = 'public.plan_zmiany'::regclass) then raise exception 'plan_zmiany: RLS wyłączone'; end if;
  if has_table_privilege('anon', 'public.plan_zmiany', 'SELECT') then raise exception 'plan_zmiany: anon czyta historię'; end if;
  if has_table_privilege('authenticated', 'public.plan_zmiany', 'INSERT') or has_table_privilege('authenticated', 'public.plan_zmiany', 'UPDATE') or has_table_privilege('authenticated', 'public.plan_zmiany', 'DELETE') then
    raise exception 'plan_zmiany: przeglądarka mogłaby pisać historię'; end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'plan_zmiany') is distinct from 1 then raise exception 'plan_zmiany: inna liczba polityk niż jedna'; end if;
  foreach f in array array['plan_przesun_podglad(uuid,date)', 'plan_przesun(uuid,date,text,boolean)', 'plan_edytuj(uuid,jsonb,text)', 'plan_odpusc(uuid,text,text)', 'plan_usun(uuid,text)', 'plan_cofnij(uuid)'] loop
    if has_function_privilege('anon', 'public.' || f, 'EXECUTE') then raise exception 'plan_zmiany: anon wykonuje %', f; end if;
    if not has_function_privilege('authenticated', 'public.' || f, 'EXECUTE') then raise exception 'plan_zmiany: zalogowany nie wykona %', f; end if;
  end loop;
  foreach f in array array['plan__rola(uuid,uuid)', 'plan__starty(uuid,date,date)', 'plan__powiadom(uuid,uuid,text)', 'plan__dzien(date)'] loop
    if has_function_privilege('authenticated', 'public.' || f, 'EXECUTE') or has_function_privilege('anon', 'public.' || f, 'EXECUTE') then raise exception 'plan_zmiany: funkcja pomocnicza % dostępna z przeglądarki', f; end if;
  end loop;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'trainings' and policyname = 'trainings_athlete_delete' and qual like '%coach_id IS NULL%') then
    raise exception 'plan_zmiany: polityka usuwania nie została zawężona do treningów bez trenera'; end if;
  if position('current_user not in (''authenticated'', ''anon'')' in (select prosrc from pg_proc where pronamespace = 'public'::regnamespace and proname = 'trainings_guard_coach_plan')) = 0 then
    raise exception 'plan_zmiany: strażnik planu bez wyjątku dla funkcji bazy'; end if;
end $pz$;

notify pgrst, 'reload schema';

select komunikat from _pz_komunikat;
commit;
