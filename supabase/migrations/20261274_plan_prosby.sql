-- 20261274_plan_prosby.sql (paczka P1a, blizna 608): zawodnik z trenerem prosi o zmianę w treningu od trenera, trener akceptuje albo odrzuca.
-- PO CO: dotąd zawodnik zmieniał trening trenera sam (km, czas, odpuszczenie), a trener dowiadywał się po fakcie. Od teraz: przesunięcie w obrębie
--   tygodnia zostaje bezpośrednie (trener dostaje informację, jak dotąd); skrócenie, zamiana na spokojny i pominięcie idą WYŁĄCZNIE prośbą do trenera.
-- CO POWSTAJE:
--   public.plan_prosby            — prośba: trening (z migawką stanu), rodzaj (przesun | skroc | spokojny | pomin), parametry, komentarz, status
--                                   (czeka | zaakceptowana | odrzucona | wycofana | wygasla | nieaktualna), odpowiedź trenera, wpis historii zmiany.
--                                   Odczyt: właściciel i jego trener. Zapis z przeglądarki żaden (anon: nic).
--   plan_prosba_zloz              — zawodnik: złożenie prośby (limity: 1 czekająca na trening, 5 czekających na zawodnika, 10 prób na dobę).
--   plan_prosba_wycofaj           — zawodnik: wycofanie własnej czekającej prośby.
--   plan_prosba_rozstrzygnij      — trener: podglad | akceptuj | odrzuc. Akceptacja zmienia plan istniejącymi funkcjami plan_przesun / plan_edytuj
--                                   (te same zasady, ostrzeżenia z drugim potwierdzeniem, historia plan_zmiany, cofnięcie plan_cofnij).
--   plan_prosby_odswiez           — przelicza wygasanie (do dnia treningu, najdłużej 14 dni) dla konta albo wszystkich podopiecznych trenera.
-- NOWY STATUS TRENINGU: 'excused' = odpuszczony za zgodą trenera. Nie jest 'missed': nie liczy się jako niewykonany. Ograniczenie
--   trainings_status_check dostaje czwartą wartość.
-- ZMIANY W ISTNIEJĄCYCH FUNKCJACH (WYCOFANIE je odwraca): plan_edytuj i plan_odpusc odmawiają zawodnikowi na treningu od trenera
--   (blokada trenerski_prosba), plan_cofnij cofa też odpuszczenie za zgodą (status excused), delete_my_account kasuje plan_prosby i plan_zmiany konta.
-- Bez modelu językowego. Bez kontroli koperty (P1b, po wejściu 607 na main).
-- Test po skutku (w transakcji, zawsze wycofanej): tools/plan-prosby-test.sh (przed wdrożeniem z PP_Z_MIGRACJA=1).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-p1/supabase/migrations/20261274_plan_prosby.sql"
-- Wycofanie: 20261274_WYCOFANIE_plan_prosby.sql.
begin;
set local lock_timeout = '5s';

do $pp$
begin
  if to_regclass('public.plan_zmiany') is null or to_regprocedure('public.plan_akcent(text)') is null or to_regprocedure('public.plan_przesun(uuid,date,text,boolean)') is null then
    raise exception '20261274: brak 20261239_plan_zmiany (tabela plan_zmiany albo funkcje planu); nic nie zapisane';
  end if;
end $pp$;

-- 1. status treningu: czwarta wartość
alter table public.trainings drop constraint if exists trainings_status_check;
alter table public.trainings add constraint trainings_status_check check (status is null or status in ('planned', 'done', 'missed', 'excused'));

-- 2. tabela próśb
create table if not exists public.plan_prosby (
  id               uuid primary key default gen_random_uuid(),
  athlete_id       uuid not null references public.athletes(id) on delete cascade,
  training_id      uuid not null,
  trener_user_id   uuid not null,
  rodzaj           text not null check (rodzaj in ('przesun', 'skroc', 'spokojny', 'pomin')),
  parametry        jsonb not null default '{}'::jsonb,
  trening          jsonb not null,
  komentarz        text check (komentarz is null or char_length(komentarz) <= 300),
  status           text not null default 'czeka' check (status in ('czeka', 'zaakceptowana', 'odrzucona', 'wycofana', 'wygasla', 'nieaktualna')),
  odpowiedz        text check (odpowiedz is null or char_length(odpowiedz) <= 300),
  kontrola         jsonb,
  zmiana_id        uuid,
  utworzono        timestamptz not null default now(),
  rozstrzygnieto_at timestamptz
);
create unique index if not exists plan_prosby_jedna_czeka_idx on public.plan_prosby (training_id) where status = 'czeka';
create index if not exists plan_prosby_konto_idx on public.plan_prosby (athlete_id, utworzono desc);
create index if not exists plan_prosby_trener_idx on public.plan_prosby (trener_user_id, status);
comment on table public.plan_prosby is 'Prośby zawodnika o zmianę treningu od trenera (20261274). Odczyt: właściciel i jego trener. Zapis tylko przez funkcje plan_prosba_*.';
alter table public.plan_prosby enable row level security;
revoke all on table public.plan_prosby from public, anon, authenticated;
grant select on table public.plan_prosby to authenticated;
grant select, insert, update, delete on table public.plan_prosby to service_role;
drop policy if exists plan_prosby_odczyt on public.plan_prosby;
create policy plan_prosby_odczyt on public.plan_prosby for select to authenticated
  using (athlete_id in (select a.id from public.athletes a where a.user_id = (select auth.uid()) or a.coach_id = (select auth.uid())));

-- 3. funkcje pomocnicze (niewidoczne z przeglądarki)
create or replace function public.plan__prosby_wygas(p_athlete uuid default null) returns void
language sql security definer set search_path = public, pg_temp as $$
  update public.plan_prosby set status = 'wygasla', rozstrzygnieto_at = now()
   where status = 'czeka' and (p_athlete is null or athlete_id = p_athlete)
     and ((trening->>'date')::date < (now() at time zone 'Europe/Warsaw')::date or utworzono < now() - interval '14 days');
$$;

create or replace function public.plan__skrocenie(p_km numeric, p_min integer, p_procent integer) returns jsonb
language sql immutable parallel safe set search_path = pg_catalog as $$
  select case
    when p_procent is null or p_procent not in (25, 50) then null
    when coalesce(p_km, 0) > 0 then
      case when round(p_km * (100 - p_procent) / 100.0 * 2) / 2 < 3 then null
           else jsonb_build_object('km', (round(p_km * (100 - p_procent) / 100.0 * 2) / 2)::numeric(6,1),
                                   'min', case when coalesce(p_min, 0) > 0 then round(p_min * (100 - p_procent) / 100.0)::int else null end) end
    when coalesce(p_min, 0) > 0 then
      case when round(p_min * (100 - p_procent) / 100.0) < 20 then null
           else jsonb_build_object('km', null, 'min', round(p_min * (100 - p_procent) / 100.0)::int) end
    else null end;
$$;

create or replace function public.plan__prosba_opis(p_rodzaj text, p_typ text, p_data date, p_param jsonb) returns text
language sql immutable parallel safe set search_path = public, pg_temp as $$
  select case p_rodzaj
    when 'przesun' then 'przesunięcie „' || left(p_typ, 40) || '” z ' || public.plan__dzien(p_data) || ' na ' || case when (p_param->>'na') ~ '^\d{4}-\d{2}-\d{2}$' then public.plan__dzien((p_param->>'na')::date) else '?' end
    when 'skroc' then 'skrócenie „' || left(p_typ, 40) || '” z ' || public.plan__dzien(p_data) || ' o ' || coalesce(p_param->>'procent', '?') || '%'
    when 'spokojny' then 'zamiana „' || left(p_typ, 40) || '” z ' || public.plan__dzien(p_data) || ' na spokojny bieg'
    else 'pominięcie „' || left(p_typ, 40) || '” z ' || public.plan__dzien(p_data) end;
$$;

create or replace function public.plan__prosba_powiadom(p_odbiorca_user uuid, p_odbiorca_athlete uuid, p_od uuid, p_typ text, p_tresc text, p_klucz text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare odbiorca uuid := p_odbiorca_athlete;
begin
  if odbiorca is null and p_odbiorca_user is not null then
    select c.id into odbiorca from public.athletes c where c.user_id = p_odbiorca_user order by c.created_at limit 1;
  end if;
  if odbiorca is null then return; end if;
  insert into public.notifications (athlete_id, from_athlete_id, type, message, read, klucz)
  values (odbiorca, coalesce(p_od, odbiorca), p_typ, left(p_tresc, 300), false, p_klucz);
exception when others then
  return;
end $$;

revoke all on function public.plan__prosby_wygas(uuid) from public, anon, authenticated;
revoke all on function public.plan__skrocenie(numeric, integer, integer) from public, anon, authenticated;
revoke all on function public.plan__prosba_opis(text, text, date, jsonb) from public, anon, authenticated;
revoke all on function public.plan__prosba_powiadom(uuid, uuid, uuid, text, text, text) from public, anon, authenticated;

-- 4. złożenie prośby
create or replace function public.plan_prosba_zloz(p_training uuid, p_rodzaj text, p_parametry jsonb default '{}'::jsonb, p_komentarz text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid(); a public.athletes; t public.trainings; dzis date := (now() at time zone 'Europe/Warsaw')::date;
  par jsonb := '{}'::jsonb; kom text := nullif(left(btrim(coalesce(p_komentarz, '')), 300), ''); na date; proc integer; v jsonb; imie text; nid uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select * into a from public.athletes x where x.user_id = uid order by x.created_at limit 1;
  if not found then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if a.coach_id is null then return jsonb_build_object('ok', false, 'blokada', 'bez_trenera'); end if;
  if p_rodzaj is null or p_rodzaj not in ('przesun', 'skroc', 'spokojny', 'pomin') then return jsonb_build_object('ok', false, 'blokada', 'rodzaj'); end if;
  select * into t from public.trainings x where x.id = p_training and x.athlete_id = a.id for update;
  if not found then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if t.coach_id is distinct from a.coach_id then return jsonb_build_object('ok', false, 'blokada', 'nie_trenerski'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  if t.date < dzis then return jsonb_build_object('ok', false, 'blokada', 'przeszly'); end if;
  if lower(btrim(t.type)) = 'odpoczynek' then return jsonb_build_object('ok', false, 'blokada', 'odpoczynek'); end if;
  if lower(btrim(t.type)) ~ '^(start|wyścig)$' then return jsonb_build_object('ok', false, 'blokada', 'start'); end if;

  perform public.plan__prosby_wygas(a.id);
  if exists (select 1 from public.plan_prosby r where r.training_id = t.id and r.status = 'czeka') then return jsonb_build_object('ok', false, 'blokada', 'juz_jest'); end if;
  if (select count(*) from public.plan_prosby r where r.athlete_id = a.id and r.status = 'czeka') >= 5 then return jsonb_build_object('ok', false, 'blokada', 'limit_otwartych'); end if;
  if (select count(*) from public.plan_prosby r where r.athlete_id = a.id and r.utworzono > now() - interval '1 day') >= 10 then return jsonb_build_object('ok', false, 'blokada', 'limit_dobowy'); end if;

  if p_rodzaj = 'przesun' then
    if jsonb_typeof(p_parametry) is distinct from 'object' or (p_parametry->>'na') is null or (p_parametry->>'na') !~ '^\d{4}-\d{2}-\d{2}$' then return jsonb_build_object('ok', false, 'blokada', 'parametry'); end if;
    begin na := (p_parametry->>'na')::date; exception when others then return jsonb_build_object('ok', false, 'blokada', 'parametry'); end;
    v := public.plan_przesun_podglad(t.id, na);
    if not (v->>'ok')::boolean then return v; end if;
    par := jsonb_build_object('na', na);
  elsif p_rodzaj = 'skroc' then
    if jsonb_typeof(p_parametry) is distinct from 'object' or (p_parametry->>'procent') is null or (p_parametry->>'procent') !~ '^\d{1,3}$' then return jsonb_build_object('ok', false, 'blokada', 'parametry'); end if;
    proc := (p_parametry->>'procent')::int;
    if public.plan__skrocenie(t.distance_km, t.duration_min, proc) is null then return jsonb_build_object('ok', false, 'blokada', 'za_krotki'); end if;
    par := jsonb_build_object('procent', proc);
  elsif p_rodzaj = 'spokojny' then
    if not public.plan_akcent(t.type) then return jsonb_build_object('ok', false, 'blokada', 'juz_spokojny'); end if;
  end if;

  insert into public.plan_prosby (athlete_id, training_id, trener_user_id, rodzaj, parametry, trening, komentarz)
  values (a.id, t.id, a.coach_id, p_rodzaj, par,
          jsonb_build_object('date', t.date, 'type', left(t.type, 40), 'distance_km', t.distance_km, 'duration_min', t.duration_min), kom)
  returning plan_prosby.id into nid;

  imie := coalesce(nullif(split_part(btrim(coalesce(a.full_name, '')), ' ', 1), ''), 'Zawodnik');
  perform public.plan__prosba_powiadom(a.coach_id, null, a.id, 'prosba_zmiany', imie || ' prosi o zmianę: ' || public.plan__prosba_opis(p_rodzaj, t.type, t.date, par), 'prosba:' || nid::text);
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

-- 5. wycofanie
create or replace function public.plan_prosba_wycofaj(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.plan_prosby;
begin
  if uid is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select * into r from public.plan_prosby x where x.id = p_id for update;
  if not found or not exists (select 1 from public.athletes a where a.id = r.athlete_id and a.user_id = uid) then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if r.status <> 'czeka' then return jsonb_build_object('ok', false, 'blokada', 'rozstrzygnieta', 'status', r.status); end if;
  update public.plan_prosby set status = 'wycofana', rozstrzygnieto_at = now() where id = r.id;
  return jsonb_build_object('ok', true);
end $$;

-- 6. rozstrzygnięcie przez trenera
create or replace function public.plan_prosba_rozstrzygnij(p_id uuid, p_decyzja text, p_odpowiedz text default null, p_potwierdzam boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid(); r public.plan_prosby; t public.trainings; dzis date := (now() at time zone 'Europe/Warsaw')::date;
  odp text := nullif(left(btrim(coalesce(p_odpowiedz, '')), 300), ''); v jsonb; v2 jsonb; ostrz jsonb := '[]'::jsonb; potw boolean := false;
  na date; sk jsonb; zm uuid; opis text; pola jsonb;
begin
  if uid is null or p_decyzja is null or p_decyzja not in ('podglad', 'akceptuj', 'odrzuc') then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select * into r from public.plan_prosby x where x.id = p_id for update;
  if not found or r.trener_user_id is distinct from uid or not exists (select 1 from public.athletes a where a.id = r.athlete_id and a.coach_id = uid) then
    return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  perform public.plan__prosby_wygas(r.athlete_id);
  select * into r from public.plan_prosby x where x.id = p_id;
  if r.status <> 'czeka' then return jsonb_build_object('ok', false, 'blokada', 'rozstrzygnieta', 'status', r.status); end if;
  opis := public.plan__prosba_opis(r.rodzaj, r.trening->>'type', (r.trening->>'date')::date, r.parametry);

  if p_decyzja = 'odrzuc' then
    update public.plan_prosby set status = 'odrzucona', odpowiedz = odp, rozstrzygnieto_at = now() where id = r.id;
    perform public.plan__prosba_powiadom(null, r.athlete_id, null, 'prosba_odpowiedz', 'Trener odrzucił prośbę: ' || opis || '.', 'prosba-odp:' || r.id::text);
    return jsonb_build_object('ok', true, 'status', 'odrzucona');
  end if;

  select * into t from public.trainings x where x.id = r.training_id for update;
  if not found or t.status is distinct from 'planned' or t.date < dzis
     or t.date is distinct from (r.trening->>'date')::date or left(t.type, 40) is distinct from (r.trening->>'type')
     or t.distance_km is distinct from nullif(r.trening->>'distance_km', '')::numeric or t.duration_min is distinct from nullif(r.trening->>'duration_min', '')::int then
    update public.plan_prosby set status = 'nieaktualna', rozstrzygnieto_at = now() where id = r.id;
    perform public.plan__prosba_powiadom(null, r.athlete_id, null, 'prosba_odpowiedz', 'Prośba jest nieaktualna, trening się zmienił: ' || opis || '.', 'prosba-odp:' || r.id::text);
    return jsonb_build_object('ok', false, 'blokada', 'nieaktualna', 'status', 'nieaktualna');
  end if;

  if r.rodzaj = 'przesun' then
    na := (r.parametry->>'na')::date;
    v := public.plan_przesun_podglad(t.id, na);
    if not (v->>'ok')::boolean then
      update public.plan_prosby set status = 'nieaktualna', rozstrzygnieto_at = now() where id = r.id;
      return v || jsonb_build_object('status', 'nieaktualna');
    end if;
    ostrz := coalesce(v->'ostrzezenia', '[]'::jsonb); potw := coalesce((v->>'potwierdz')::boolean, false);
  elsif r.rodzaj = 'skroc' then
    sk := public.plan__skrocenie(t.distance_km, t.duration_min, (r.parametry->>'procent')::int);
    if sk is null then
      update public.plan_prosby set status = 'nieaktualna', rozstrzygnieto_at = now() where id = r.id;
      return jsonb_build_object('ok', false, 'blokada', 'nieaktualna', 'status', 'nieaktualna');
    end if;
  end if;

  if p_decyzja = 'podglad' then
    return jsonb_build_object('ok', true, 'rodzaj', r.rodzaj, 'opis', opis, 'ostrzezenia', ostrz, 'potwierdz', potw);
  end if;
  if potw and p_potwierdzam is not true then
    return jsonb_build_object('ok', false, 'wymaga_potwierdzenia', true, 'ostrzezenia', ostrz, 'potwierdz', true);
  end if;

  if r.rodzaj = 'przesun' then
    v2 := public.plan_przesun(t.id, na, 'plan', p_potwierdzam);
    if not (v2->>'ok')::boolean then return v2; end if;
    zm := (v2->>'zmiana')::uuid;
  elsif r.rodzaj = 'skroc' then
    pola := jsonb_build_object('distance_km', coalesce((sk->>'km')::numeric, t.distance_km), 'steps', null, 'steps_version', null);
    if (sk->>'min') is not null then pola := pola || jsonb_build_object('duration_min', (sk->>'min')::int); end if;
    v2 := public.plan_edytuj(t.id, pola, 'plan');
    if not (v2->>'ok')::boolean then return v2; end if;
    zm := nullif(v2->>'zmiana', '')::uuid;
  elsif r.rodzaj = 'spokojny' then
    v2 := public.plan_edytuj(t.id, jsonb_build_object('type', 'Bieg spokojny', 'pace', null, 'heart_rate', null, 'steps', null, 'steps_version', null,
            'description', 'Zmienione na spokojny bieg za zgodą trenera (było: ' || left(t.type, 40) || ').'), 'plan');
    if not (v2->>'ok')::boolean then return v2; end if;
    zm := nullif(v2->>'zmiana', '')::uuid;
  else
    update public.trainings set status = 'excused' where id = t.id;
    insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
      values (t.id, t.athlete_id, uid, 'odpuszczenie', 'plan', true, jsonb_build_object('status', t.status), jsonb_build_object('status', 'excused', 'powod', 'za zgodą trenera')) returning id into zm;
  end if;

  update public.plan_prosby set status = 'zaakceptowana', odpowiedz = odp, kontrola = jsonb_build_object('ostrzezenia', ostrz, 'potwierdzono', potw and p_potwierdzam is true),
         zmiana_id = zm, rozstrzygnieto_at = now() where id = r.id;
  perform public.plan__prosba_powiadom(null, r.athlete_id, null, 'prosba_odpowiedz', 'Trener zaakceptował prośbę: ' || opis || '.', 'prosba-odp:' || r.id::text);
  return jsonb_build_object('ok', true, 'status', 'zaakceptowana', 'zmiana', zm);
end $$;

-- 7. odświeżenie wygasania
create or replace function public.plan_prosby_odswiez() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); n integer := 0; a uuid;
begin
  if uid is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  for a in select x.id from public.athletes x where x.user_id = uid or x.coach_id = uid loop
    perform public.plan__prosby_wygas(a);
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'konta', n);
end $$;

revoke all on function public.plan_prosba_zloz(uuid, text, jsonb, text) from public, anon;
revoke all on function public.plan_prosba_wycofaj(uuid) from public, anon;
revoke all on function public.plan_prosba_rozstrzygnij(uuid, text, text, boolean) from public, anon;
revoke all on function public.plan_prosby_odswiez() from public, anon;
grant execute on function public.plan_prosba_zloz(uuid, text, jsonb, text) to authenticated;
grant execute on function public.plan_prosba_wycofaj(uuid) to authenticated;
grant execute on function public.plan_prosba_rozstrzygnij(uuid, text, text, boolean) to authenticated;
grant execute on function public.plan_prosby_odswiez() to authenticated;

-- 8. istniejące funkcje: jedna linia każda, z treści w bazie (bez przepisywania z pamięci); powtórne uruchomienie nic nie zmienia
do $pp$
declare def text; kotwica text; nowa text; ile integer;
begin
  -- plan_edytuj: zawodnik na treningu trenera nie zmienia go wprost
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'plan_edytuj';
  kotwica := E'if rola = ''zawodnik'' and t.coach_id is not null then wolne := array[''distance_km'', ''duration_min'', ''pace'', ''heart_rate'']; end if;';
  nowa := E'if rola = ''zawodnik'' and t.coach_id is not null then return jsonb_build_object(''ok'', false, ''blokada'', ''trenerski_prosba''); end if;';
  if def is null then raise exception '20261274: brak funkcji plan_edytuj'; end if;
  if position(nowa in def) = 0 then
    ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
    if ile <> 1 then raise exception '20261274: plan_edytuj ma inną treść niż znana (kotwica % razy); nic nie zapisane', ile; end if;
    execute replace(def, kotwica, nowa);
  end if;

  -- plan_odpusc: zawodnik na treningu trenera (dziś i później) prosi, nie odpuszcza sam
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'plan_odpusc';
  kotwica := E'if t.status is distinct from ''planned'' then return jsonb_build_object(''ok'', false, ''blokada'', ''nie_zaplanowany''); end if;';
  nowa := kotwica || E'\n  if rola = ''zawodnik'' and t.coach_id is not null and t.date >= (now() at time zone ''Europe/Warsaw'')::date then return jsonb_build_object(''ok'', false, ''blokada'', ''trenerski_prosba''); end if;';
  if def is null then raise exception '20261274: brak funkcji plan_odpusc'; end if;
  if position('trenerski_prosba' in def) = 0 then
    ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
    if ile <> 1 then raise exception '20261274: plan_odpusc ma inną treść niż znana (kotwica % razy); nic nie zapisane', ile; end if;
    execute replace(def, kotwica, nowa);
  end if;

  -- plan_cofnij: odpuszczenie za zgodą trenera (status excused) cofa się tak jak zwykłe
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'plan_cofnij';
  kotwica := E'if t.status is distinct from ''missed'' then return jsonb_build_object(''ok'', false, ''blokada'', ''zmieniony''); end if;';
  nowa := E'if t.status is distinct from coalesce(z.po->>''status'', ''missed'') then return jsonb_build_object(''ok'', false, ''blokada'', ''zmieniony''); end if;';
  if def is null then raise exception '20261274: brak funkcji plan_cofnij'; end if;
  if position('coalesce(z.po->>''status'', ''missed'')' in def) = 0 then
    ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
    if ile <> 1 then raise exception '20261274: plan_cofnij ma inną treść niż znana (kotwica % razy); nic nie zapisane', ile; end if;
    execute replace(def, kotwica, nowa);
  end if;

  -- delete_my_account: prośby i historia zmian planu konta znikają razem z kontem
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'delete_my_account';
  kotwica := E'DELETE FROM public.trainings           WHERE athlete_id = v_athlete_id;';
  nowa := E'DELETE FROM public.plan_prosby           WHERE athlete_id = v_athlete_id;\n  DELETE FROM public.plan_zmiany            WHERE athlete_id = v_athlete_id;\n  ' || kotwica;
  if def is null then raise exception '20261274: brak funkcji delete_my_account'; end if;
  if position('public.plan_prosby' in def) = 0 then
    ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
    if ile <> 1 then raise exception '20261274: delete_my_account ma inną treść niż znana (kotwica % razy); nic nie zapisane', ile; end if;
    execute replace(def, kotwica, nowa);
  end if;
end $pp$;

do $pp$
begin
  if to_regclass('public.plan_prosby') is null or to_regprocedure('public.plan_prosba_rozstrzygnij(uuid,text,text,boolean)') is null then
    raise exception '20261274: brak tabeli albo funkcji prosb; nic nie zapisane';
  end if;
  if (select position('trenerski_prosba' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_edytuj') = 0
     or (select position('trenerski_prosba' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'plan_odpusc') = 0
     or (select position('plan_prosby' in prosrc) from pg_proc where pronamespace = 'public'::regnamespace and proname = 'delete_my_account') = 0 then
    raise exception '20261274: zmiany w istniejących funkcjach nie weszły; nic nie zapisane';
  end if;
end $pp$;

notify pgrst, 'reload schema';
commit;
