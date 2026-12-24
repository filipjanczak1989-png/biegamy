-- 20261285_powtorki_treningow.sql (blizna 641): ten sam bieg policzony dwa razy. Pytanie do zawodnika zamiast zgadywania.
--
-- Import z zegarka dopisuje bieg do wpisu człowieka tylko wtedy, gdy pasuje dokładnie jeden wpis (supabase/functions/_shared/kolizja-importu.mjs).
-- Przy każdej wątpliwości wstawia osobny wiersz i dzień może mieć o jeden trening za dużo. Ta migracja daje zawodnikowi pytanie „czy to ten sam trening”.
-- Nic nie dzieje się samo: dopóki zawodnik nie odpowie, zostają oba wiersze. Odpowiada tylko on, trener nie. Odpowiedź da się cofnąć przez 14 dni.
--
-- 1) powtorki_ustawienia: jeden wiersz z datą, od której importów dotyczą pytania. Domyślnie chwila zastosowania migracji, więc historii nie rusza.
-- 2) powtorki_decyzje: jedna odpowiedź na wiersz z zegarka. Przy połączeniu trzyma kopię tego wiersza i pól wpisu sprzed połączenia, żeby dało się cofnąć.
--    Kopia (jest w niej tętno) znika po 14 dniach: sprząta zadanie pg_cron powtorki-kopie-14d co godzinę, bez udziału strony. Znika też razem z wpisem albo kontem (kaskada).
--    Linia mapy znika z kopii od razu, gdy zawodnik cofnie zgodę na mapę albo ukryje profil. Tabel nie widać z przeglądarki: RLS bez polityk, zero uprawnień.
-- 3) powtorki__pary(konto): wiersze z zegarka i wpisy sprzed importu, które mogą je opisywać: ta sama klasa (bieg / nie-bieg), dzień startu albo mety w Warszawie.
--    Pytanie nic samo nie zmienia, więc łapie szerzej niż import. Wpis zapisany po biegu: dystans różny najwyżej o 0,3 km albo 5 %, czas o 5 minut albo 20 %, albo nieznany.
--    Wpis zapisany przed końcem biegu (ktoś odhaczył trening z góry albo to inny bieg): dystans i czas zgodne tak jak w imporcie.
--    Wpis zapisany po imporcie nie pyta, bo formularz zapytał przy zapisie.
--    Tylko treningi z ostatnich 14 dni, więc pierwsze wczytanie dawnej historii nie zasypuje pytaniami. Bez biegów, które są wynikiem w biegu akcji: tam obowiązuje osobna zasada wyniku.
-- 4) powtorki_moje(): pytania zalogowanego (najwyżej 5, od najnowszego) i jego odpowiedzi z ostatniej doby, które może cofnąć.
--    powtorki_sporne(): wszystkie wiersze z zegarka, o które jeszcze pytamy (numer, kilometry). Odznaki liczą bez nich, bo przyznana odznaka już nie znika.
-- 5) powtorka_odpowiedz(zegarek, wpis): z wpisem = ten sam trening (wpis zostaje i dostaje dane z zegarka, osobny wiersz znika), bez wpisu = osobny trening.
--    Zwraca 'polaczony' | 'osobny' | 'nieaktualne' | 'odmowa' | 'zle-dane'.
-- 6) powtorka_cofnij(zegarek): przywraca stan sprzed odpowiedzi. Zmian, które zawodnik zrobił we wpisie później, nie cofa. 'cofniety' | 'nieaktualne' | 'odmowa' | 'zle-dane'.
--    Komentarze, reakcje i brawa wracają tam, gdzie były. Dodane po połączeniu zostają przy wpisie, a wycofane przez ich autorów nie wracają (blizna 644).
--    Trasa i linia mapy: co wpis miał własnego, zostaje jego, reszta (przeniesiona albo dociągnięta po numerze z zegarka) wraca do wiersza z zegarka.
--
-- Dystans, czas, typ, data i samopoczucie wpisu nie zmieniają się nigdy. Po ponownym zastosowaniu dane i data zostają.
-- Test po skutku (wycofana transakcja): tools/powtorki-test.sh (przed wdrożeniem z POWTORKI_Z_MIGRACJA=1).
-- Uruchomienie ręcznie, ścieżka bezwzględna: supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261285_powtorki_treningow.sql"
-- Wycofanie: 20261285_WYCOFANIE_powtorki_treningow.sql (wyłącza pytania; kopii do cofnięcia nie kasuje).
begin;

do $$
declare k text;
begin
  foreach k in array array['athletes.user_id', 'athletes.created_at', 'training_logs.source', 'training_logs.external_source', 'training_logs.external_id', 'training_logs.created_at',
    'training_logs.logged_at', 'training_logs.distance_km', 'training_logs.duration', 'training_logs.training_type', 'training_logs.heart_rate', 'training_logs.pace', 'training_logs.gap_pace',
    'training_logs.cadence', 'training_logs.icu_load', 'training_logs.icu_intensity', 'training_logs.elevation_gain', 'training_logs.calories', 'training_logs.icu_stream_types',
    'training_logs.icu_trainer', 'training_logs.icu_zrodlo', 'training_logs.icu_urzadzenie', 'training_logs.comment', 'training_logs.feel', 'training_logs.attachment_url',
    'training_logs.coach_comment', 'training_logs.coach_gif', 'training_logs.planned_training_id', 'training_logs.strava_link', 'training_logs.card_bg_url',
    'training_logs.casual_effort', 'training_logs.athlete_reaction', 'log_comments.id', 'log_comments.log_id', 'log_reactions.id', 'log_reactions.log_id', 'log_reactions.athlete_id',
    'log_reactions.reaction_type', 'spolecznosc_brawa.id', 'spolecznosc_brawa.kto', 'spolecznosc_brawa.klucz', 'notifications.id', 'notifications.klucz', 'trasy.log_id',
    'trasy_mapa.log_id', 'athletes.is_public', 'athletes.trasy_publiczne', 'intervals_activities.linked_training_log_id', 'intervals_activities.intervals_activity_id',
    'akcja_bieg_uczestnicy.wynik_log_id', 'akcja_bieg_treningi_po_koncu.log_id', 'akcja_bieg_treningi_po_koncu.bieg_id', 'akcja_biegi.id'] loop
    if not exists (select 1 from pg_attribute a where a.attrelid = to_regclass('public.' || split_part(k, '.', 1)) and a.attname = split_part(k, '.', 2) and not a.attisdropped) then
      raise exception '20261285: brak kolumny %; nic nie zapisane', k;
    end if;
  end loop;
  if to_regprocedure('public.is_run_type(text)') is null or to_regprocedure('public.forma_czas_s(text)') is null
     or to_regprocedure('public.spolecznosc_zdarzenie(text)') is null or to_regprocedure('public.spolecznosc_brawa_powiadom(uuid, text, boolean)') is null then
    raise exception '20261285: brak funkcji is_run_type, forma_czas_s, spolecznosc_zdarzenie albo spolecznosc_brawa_powiadom; nic nie zapisane';
  end if;
  if to_regprocedure('cron.schedule(text, text, text)') is null or to_regclass('cron.job') is null then
    raise exception '20261285: brak pg_cron, więc kopie z tętnem nie znikałyby same; nic nie zapisane';
  end if;
  select string_agg(distinct a.attrelid::regclass::text, ', ') into k from pg_attribute a
   where a.attrelid in ('public.training_logs'::regclass, 'public.log_reactions'::regclass, 'public.trasy'::regclass, 'public.trasy_mapa'::regclass, 'public.akcja_bieg_treningi_po_koncu'::regclass)
     and a.attnum > 0 and not a.attisdropped and (a.attgenerated <> '' or a.attidentity <> '');
  if k is not null then raise exception '20261285: % ma kolumnę liczoną przez bazę, cofnięcie nie odtworzy wiersza; nic nie zapisane', k; end if;
end $$;

create table if not exists public.powtorki_ustawienia (
  jeden boolean primary key default true check (jeden),
  od    timestamptz not null default now()
);
insert into public.powtorki_ustawienia (jeden) values (true) on conflict (jeden) do nothing;

create table if not exists public.powtorki_decyzje (
  zegarek_id uuid primary key,
  log_id     uuid not null references public.training_logs(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  decyzja    text not null check (decyzja in ('ten_sam', 'osobny')),
  kopia      jsonb,
  kiedy      timestamptz not null default now(),
  constraint powtorki_kopia_przy_polaczeniu check ((decyzja = 'ten_sam') = (kopia is not null))
);
create index if not exists powtorki_decyzje_log on public.powtorki_decyzje (log_id);
create index if not exists powtorki_decyzje_konto on public.powtorki_decyzje (athlete_id, kiedy);
create index if not exists powtorki_decyzje_kiedy on public.powtorki_decyzje (kiedy);
comment on table public.powtorki_decyzje is '20261285: odpowiedzi zawodnika „ten sam trening / osobny”. Kopia do cofnięcia żyje 14 dni. Dostęp tylko przez powtorki_moje, powtorka_odpowiedz i powtorka_cofnij.';

alter table public.powtorki_ustawienia enable row level security;
alter table public.powtorki_decyzje enable row level security;
revoke all on table public.powtorki_ustawienia, public.powtorki_decyzje from public, anon, authenticated, service_role;

do $$ begin
  perform cron.schedule('powtorki-kopie-14d', '23 * * * *', $job$ delete from public.powtorki_decyzje where kiedy < now() - interval '14 days' $job$);
end $$;

create or replace function public.powtorki__mapa_bez_zgody()
returns trigger
language plpgsql
security definer
set search_path = ''
as $f$
begin
  update public.powtorki_decyzje d set kopia = d.kopia - 'trasy_mapa' where d.athlete_id = new.id and d.kopia ? 'trasy_mapa';
  return null;
end;
$f$;
drop trigger if exists powtorki_mapa_bez_zgody on public.athletes;
create trigger powtorki_mapa_bez_zgody after update of trasy_publiczne, is_public on public.athletes
  for each row when (new.trasy_publiczne is not true or new.is_public is not true) execute function public.powtorki__mapa_bez_zgody();

create or replace function public.powtorki__pary(p_konto uuid)
returns table (zegarek_id uuid, wpis_id uuid)
language sql
stable
security definer
set search_path = ''
as $f$
  select z.id, w.id
    from public.powtorki_ustawienia u
    join public.training_logs z
      on z.athlete_id = p_konto and z.source = 'intervals' and z.external_source = 'intervals' and z.external_id is not null and z.distance_km > 0
     and z.created_at >= u.od and z.logged_at >= now() - interval '14 days'
   cross join lateral (select nullif(public.forma_czas_s(z.duration), 0) as sek) zc
    join public.training_logs w
      on w.athlete_id = p_konto and w.source is distinct from 'intervals' and w.external_source is distinct from 'intervals'
     and w.logged_at between z.logged_at - interval '36 hours' and z.logged_at + interval '36 hours'
     and (w.logged_at at time zone 'Europe/Warsaw')::date in ((z.logged_at at time zone 'Europe/Warsaw')::date,
                                                               ((z.logged_at + coalesce(zc.sek, 0) * interval '1 second') at time zone 'Europe/Warsaw')::date)
     and coalesce(public.is_run_type(w.training_type), false) = coalesce(public.is_run_type(z.training_type), false)
     and coalesce(w.training_type, '') not like '\_\_badge\_\_%'
     and w.created_at < z.created_at
   cross join lateral (select nullif(public.forma_czas_s(w.duration), 0) as sek, w.created_at < z.logged_at + coalesce(zc.sek - 120, 0) * interval '1 second' as przed) wc
   where case when wc.przed then round(w.distance_km::numeric, 1) = round(z.distance_km::numeric, 1)
              else abs(w.distance_km::numeric - z.distance_km::numeric) <= greatest(0.3, 0.05 * z.distance_km::numeric) end
     and coalesce(abs(wc.sek - zc.sek) <= case when wc.przed then greatest(120, 0.1 * greatest(wc.sek, zc.sek)) else greatest(300, 0.2 * greatest(wc.sek, zc.sek)) end, true)
     and not exists (select 1 from public.powtorki_decyzje d where d.zegarek_id = z.id)
     and not exists (select 1 from public.akcja_bieg_uczestnicy b where b.wynik_log_id = z.id);
$f$;

-- Pola wpisu, których dotyka połączenie: dane z zegarka (te same co POLA_WZBOGACENIA w imporcie), numer w intervals i dopiski człowieka.
create or replace function public.powtorki__pola(p_wiersz jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $f$
  select jsonb_object_agg(k.pole, coalesce(p_wiersz -> k.pole, 'null'::jsonb))
    from unnest(array['heart_rate', 'pace', 'gap_pace', 'cadence', 'icu_load', 'icu_intensity', 'elevation_gain', 'calories', 'icu_stream_types', 'icu_trainer', 'icu_zrodlo',
                      'icu_urzadzenie', 'external_source', 'external_id', 'comment', 'feel', 'attachment_url', 'coach_comment', 'coach_gif', 'planned_training_id', 'strava_link', 'card_bg_url',
                      'casual_effort', 'athlete_reaction']) as k(pole);
$f$;

create or replace function public.powtorki__zapisz(p_log uuid, p_pola jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $f$
begin
  update public.training_logs l
     set (heart_rate, pace, gap_pace, cadence, icu_load, icu_intensity, elevation_gain, calories, icu_stream_types, icu_trainer, icu_zrodlo,
          icu_urzadzenie, external_source, external_id, comment, feel, attachment_url, coach_comment, coach_gif, planned_training_id, strava_link, card_bg_url, casual_effort,
          athlete_reaction)
       = (select r.heart_rate, r.pace, r.gap_pace, r.cadence, r.icu_load, r.icu_intensity, r.elevation_gain, r.calories, r.icu_stream_types, r.icu_trainer, r.icu_zrodlo,
                 r.icu_urzadzenie, r.external_source, r.external_id, r.comment, r.feel, r.attachment_url, r.coach_comment, r.coach_gif, r.planned_training_id, r.strava_link, r.card_bg_url,
                 r.casual_effort, r.athlete_reaction
            from jsonb_populate_record(null::public.training_logs, p_pola) r)
   where l.id = p_log;
end;
$f$;

create or replace function public.powtorki_moje()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_konto uuid;
  v_pytania jsonb;
  v_cofnij jsonb;
begin
  select a.id into v_konto from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  delete from public.powtorki_decyzje d where d.kiedy < now() - interval '14 days';
  with pary as materialized (select p.zegarek_id, p.wpis_id from public.powtorki__pary(v_konto) p),
  pytania as (
    select z.logged_at, z.id, jsonb_build_object('id', z.id, 'bieg', coalesce(public.is_run_type(z.training_type), false), 'km', z.distance_km, 'czas', z.duration, 'start', z.logged_at,
             'wpisy', (select jsonb_agg(jsonb_build_object('id', w.id, 'typ', left(w.training_type, 40), 'km', w.distance_km, 'czas', w.duration, 'zapisany', w.created_at,
                                                          'opis', nullif(left(btrim(w.comment), 80), '')) order by w.created_at, w.id)
                         from pary p join public.training_logs w on w.id = p.wpis_id where p.zegarek_id = z.id)) as pytanie
      from public.training_logs z
     where z.id in (select p.zegarek_id from pary p)
     order by z.logged_at desc, z.id
     limit 5)
  select jsonb_agg(p.pytanie order by p.logged_at desc, p.id) into v_pytania from pytania p;
  select jsonb_agg(jsonb_build_object('id', d.zegarek_id, 'decyzja', d.decyzja, 'bieg', coalesce(public.is_run_type(coalesce(d.kopia -> 'zegarek' ->> 'training_type', l.training_type)), false),
                                      'km', coalesce((d.kopia -> 'zegarek' ->> 'distance_km')::numeric, l.distance_km::numeric),
                                      'start', coalesce((d.kopia -> 'zegarek' ->> 'logged_at')::timestamptz, l.logged_at)) order by d.kiedy desc, d.zegarek_id)
    into v_cofnij
    from public.powtorki_decyzje d join public.training_logs l on l.id = d.log_id
   where d.athlete_id = v_konto and d.kiedy > now() - interval '24 hours';
  return jsonb_build_object('pytania', coalesce(v_pytania, '[]'::jsonb), 'cofnij', coalesce(v_cofnij, '[]'::jsonb));
end;
$f$;

create or replace function public.powtorki_sporne()
returns table (id uuid, km numeric)
language sql
stable
security definer
set search_path = ''
as $f$
  select z.id, z.distance_km::numeric
    from public.training_logs z
   where z.id in (select p.zegarek_id from public.powtorki__pary((select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1)) p);
$f$;

create or replace function public.powtorka_odpowiedz(p_zegarek uuid, p_wpis uuid default null)
returns text
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_konto uuid;
  d public.powtorki_decyzje;
  z public.training_logs;   -- wiersz z zegarka
  w public.training_logs;   -- wpis człowieka
  n public.training_logs;   -- wpis po połączeniu
  v_kopia jsonb;
  v_slad jsonb;
  v_powiadomienie text;
  t text;
begin
  select a.id into v_konto from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_konto is null then return 'odmowa'; end if;
  if p_zegarek is null then return 'zle-dane'; end if;
  perform pg_advisory_xact_lock(hashtextextended('powtorki:' || v_konto::text, 0));

  -- ta sama odpowiedź drugi raz (podwójne dotknięcie, druga karta) nie jest błędem
  select * into d from public.powtorki_decyzje x where x.zegarek_id = p_zegarek and x.athlete_id = v_konto;
  if found then
    return case when d.decyzja = 'osobny' and p_wpis is null then 'osobny' when d.decyzja = 'ten_sam' and d.log_id = p_wpis then 'polaczony' else 'nieaktualne' end;
  end if;

  perform 1 from public.training_logs l where l.athlete_id = v_konto and l.id in (p_zegarek, p_wpis) order by l.id for update;
  if not exists (select 1 from public.powtorki__pary(v_konto) p where p.zegarek_id = p_zegarek and (p_wpis is null or p.wpis_id = p_wpis)) then
    return 'nieaktualne';
  end if;

  if p_wpis is null then
    insert into public.powtorki_decyzje (zegarek_id, log_id, athlete_id, decyzja) values (p_zegarek, p_zegarek, v_konto, 'osobny');
    return 'osobny';
  end if;

  select * into z from public.training_logs l where l.id = p_zegarek;
  select * into w from public.training_logs l where l.id = p_wpis;
  n := w;
  n.heart_rate := coalesce(z.heart_rate, w.heart_rate);
  n.pace := coalesce(z.pace, w.pace);
  n.gap_pace := coalesce(z.gap_pace, w.gap_pace);
  n.cadence := coalesce(z.cadence, w.cadence);
  n.icu_load := coalesce(z.icu_load, w.icu_load);
  n.icu_intensity := coalesce(z.icu_intensity, w.icu_intensity);
  n.elevation_gain := coalesce(z.elevation_gain, w.elevation_gain);
  n.calories := coalesce(z.calories, w.calories);
  n.icu_stream_types := coalesce(z.icu_stream_types, w.icu_stream_types);
  n.icu_trainer := coalesce(z.icu_trainer, w.icu_trainer);
  n.icu_zrodlo := coalesce(z.icu_zrodlo, w.icu_zrodlo);
  n.icu_urzadzenie := coalesce(z.icu_urzadzenie, w.icu_urzadzenie);
  n.external_source := z.external_source;
  n.external_id := z.external_id;
  -- To, co człowiek albo trener dopisał do wiersza z zegarka, przechodzi do wpisu. Pierwsza linia komentarza to nazwa aktywności, notatka stoi pod nią.
  n.comment := case when nullif(btrim(w.comment), '') is null then z.comment
                    when strpos(z.comment, E'\n') > 0 then concat_ws(E'\n', w.comment, nullif(btrim(substr(z.comment, strpos(z.comment, E'\n') + 1)), ''))
                    else w.comment end;
  n.feel := coalesce(w.feel, z.feel);
  n.attachment_url := nullif(concat_ws(',', nullif(w.attachment_url, ''), nullif(z.attachment_url, '')), '');
  n.coach_comment := nullif(concat_ws(E'\n', nullif(w.coach_comment, ''), nullif(z.coach_comment, '')), '');
  n.coach_gif := coalesce(w.coach_gif, z.coach_gif);
  n.planned_training_id := coalesce(w.planned_training_id, z.planned_training_id);
  n.strava_link := coalesce(nullif(w.strava_link, ''), z.strava_link);
  n.card_bg_url := coalesce(w.card_bg_url, z.card_bg_url);
  n.casual_effort := case when z.casual_effort then true else w.casual_effort end;   -- „start treningowy” zaznaczony przy którymkolwiek
  n.athlete_reaction := coalesce(w.athlete_reaction, z.athlete_reaction);

  -- Kopia do cofnięcia. „wpis” przy reakcji i brawie = ta sama osoba dała to samo przy obu treningach: przy połączonym zostaje jedno, a drugie czeka na cofnięcie.
  v_kopia := jsonb_build_object('zegarek', to_jsonb(z), 'wpis', public.powtorki__pola(to_jsonb(w)), 'po', public.powtorki__pola(to_jsonb(n)),
    'komentarze', (select coalesce(jsonb_agg(c.id), '[]') from public.log_comments c where c.log_id = z.id),
    'reakcje', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'wpis', x.id, 'wiersz', case when x.id is not null then to_jsonb(r) - 'athlete_id' end)), '[]')
                  from public.log_reactions r left join public.log_reactions x on x.log_id = w.id and x.athlete_id = r.athlete_id and x.reaction_type = r.reaction_type where r.log_id = z.id),
    'brawa', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'wpis', x.id)), '[]')
                from public.spolecznosc_brawa b left join public.spolecznosc_brawa x on x.kto = b.kto and x.klucz = 't:' || w.id::text where b.klucz = 't:' || z.id::text),
    'po_koncu', (select coalesce(jsonb_agg(to_jsonb(k)), '[]') from public.akcja_bieg_treningi_po_koncu k where k.log_id = z.id));
  foreach t in array array['trasy', 'trasy_mapa'] loop
    execute format('select jsonb_build_object(''zegarek'', (select to_jsonb(x) from public.%1$I x where x.log_id = $1), ''wpis'', (select to_jsonb(x) from public.%1$I x where x.log_id = $2))', t)
      into v_slad using z.id, w.id;
    if v_slad ->> 'wpis' is null then execute format('update public.%I x set log_id = $2 where x.log_id = $1', t) using z.id, w.id;
    else v_kopia := v_kopia || jsonb_build_object(t, v_slad); end if;   -- wpis ma własną: zostaje, a trasa z zegarka czeka w kopii
  end loop;
  update public.log_comments c set log_id = w.id where c.log_id = z.id;
  update public.log_reactions r set log_id = w.id where r.log_id = z.id
     and not exists (select 1 from public.log_reactions x where x.log_id = w.id and x.athlete_id = r.athlete_id and x.reaction_type = r.reaction_type);
  delete from public.log_reactions r where r.log_id = z.id;
  update public.spolecznosc_brawa b set klucz = 't:' || w.id::text where b.klucz = 't:' || z.id::text
     and not exists (select 1 from public.spolecznosc_brawa x where x.kto = b.kto and x.klucz = 't:' || w.id::text);
  update public.notifications p set klucz = 't:' || w.id::text where p.athlete_id = v_konto and p.type = 'brawa' and p.klucz = 't:' || z.id::text
     and not exists (select 1 from public.notifications x where x.athlete_id = v_konto and x.type = 'brawa' and x.klucz = 't:' || w.id::text)
  returning p.id::text into v_powiadomienie;
  update public.intervals_activities a set linked_training_log_id = w.id where a.linked_training_log_id = z.id;

  insert into public.powtorki_decyzje (zegarek_id, log_id, athlete_id, decyzja, kopia) values (z.id, w.id, v_konto, 'ten_sam', v_kopia || jsonb_build_object('powiadomienie', v_powiadomienie));
  delete from public.training_logs l where l.id = z.id;   -- najpierw znika osobny wiersz: numer z intervals jest niepowtarzalny
  perform public.powtorki__zapisz(w.id, to_jsonb(n));
  return 'polaczony';
end;
$f$;

create or replace function public.powtorka_cofnij(p_zegarek uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_konto uuid;
  d public.powtorki_decyzje;
  v_teraz jsonb;
  v_klucz text;
  t text;
begin
  select a.id into v_konto from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_konto is null then return 'odmowa'; end if;
  if p_zegarek is null then return 'zle-dane'; end if;
  perform pg_advisory_xact_lock(hashtextextended('powtorki:' || v_konto::text, 0));
  select * into d from public.powtorki_decyzje x where x.zegarek_id = p_zegarek and x.athlete_id = v_konto and x.kiedy >= now() - interval '14 days';
  if not found then return 'nieaktualne'; end if;

  if d.decyzja = 'ten_sam' then
    select to_jsonb(l) into v_teraz from public.training_logs l where l.id = d.log_id for update;
    -- wraca tylko to, czego zawodnik nie zmienił po połączeniu
    perform public.powtorki__zapisz(d.log_id, v_teraz || coalesce((select jsonb_object_agg(p.key, p.value) from jsonb_each(d.kopia -> 'wpis') p
                                                                   where v_teraz -> p.key is not distinct from d.kopia -> 'po' -> p.key), '{}'::jsonb));
    insert into public.training_logs select r.* from jsonb_populate_record(null::public.training_logs, d.kopia -> 'zegarek') r;

    foreach t in array array['trasy', 'trasy_mapa'] loop
      if d.kopia ? t then
        execute format('delete from public.%I x where x.log_id in ($1, $2)', t) using p_zegarek, d.log_id;
        execute format('insert into public.%1$I select r.* from jsonb_each($1) k, jsonb_populate_record(null::public.%1$I, k.value) r where jsonb_typeof(k.value) = ''object''', t) using d.kopia -> t;
      else
        execute format('update public.%I x set log_id = $1 where x.log_id = $2', t) using p_zegarek, d.log_id;
      end if;
    end loop;

    update public.log_comments c set log_id = p_zegarek where c.log_id = d.log_id and c.id::text in (select jsonb_array_elements_text(d.kopia -> 'komentarze'));
    insert into public.log_reactions select n.* from jsonb_to_recordset(d.kopia -> 'reakcje') k(wpis text, wiersz jsonb) join public.log_reactions r on r.log_id = d.log_id and r.id::text = k.wpis,
      jsonb_populate_record(null::public.log_reactions, k.wiersz || jsonb_build_object('athlete_id', r.athlete_id)) n;
    update public.log_reactions r set log_id = p_zegarek from jsonb_to_recordset(d.kopia -> 'reakcje') k(id text) where r.log_id = d.log_id and r.id::text = k.id;
    delete from public.spolecznosc_brawa b using jsonb_to_recordset(d.kopia -> 'brawa') k(id text, wpis text) where b.id::text = k.id and k.wpis is not null
       and not exists (select 1 from public.spolecznosc_brawa x where x.id::text = k.wpis);
    update public.spolecznosc_brawa b set klucz = 't:' || p_zegarek::text from jsonb_to_recordset(d.kopia -> 'brawa') k(id text) where b.klucz = 't:' || d.log_id::text and b.id::text = k.id;
    update public.notifications p set klucz = 't:' || p_zegarek::text where p.athlete_id = v_konto and p.type = 'brawa' and p.klucz = 't:' || d.log_id::text and p.id::text = d.kopia ->> 'powiadomienie';
    foreach v_klucz in array array['t:' || p_zegarek::text, 't:' || d.log_id::text] loop   -- treść „Ola i 2 inne osoby” bez nowego dzwonka; treningu spoza tablicy (ponad 7 dni, profil prywatny) nie przepisujemy
      begin
        if exists (select 1 from public.spolecznosc_zdarzenie(v_klucz)) then perform public.spolecznosc_brawa_powiadom(v_konto, v_klucz, false); end if;
      exception when others then null;
      end;
    end loop;
    insert into public.akcja_bieg_treningi_po_koncu select r.* from jsonb_array_elements(d.kopia -> 'po_koncu') k, jsonb_populate_record(null::public.akcja_bieg_treningi_po_koncu, k.value) r
     where exists (select 1 from public.akcja_biegi b where b.id = r.bieg_id);
    update public.intervals_activities a set linked_training_log_id = p_zegarek where a.linked_training_log_id = d.log_id and a.intervals_activity_id = d.kopia -> 'zegarek' ->> 'external_id';
  end if;
  delete from public.powtorki_decyzje x where x.zegarek_id = p_zegarek;
  return 'cofniety';
end;
$f$;

revoke all on function public.powtorki__pary(uuid), public.powtorki__pola(jsonb), public.powtorki__zapisz(uuid, jsonb), public.powtorki__mapa_bez_zgody(), public.powtorki_moje(),
  public.powtorki_sporne(), public.powtorka_odpowiedz(uuid, uuid), public.powtorka_cofnij(uuid) from public, anon, authenticated, service_role;
grant execute on function public.powtorki_moje(), public.powtorki_sporne(), public.powtorka_odpowiedz(uuid, uuid), public.powtorka_cofnij(uuid) to authenticated;

do $$
declare
  f text;
  d text;
begin
  if (select count(*) from public.powtorki_ustawienia) <> 1 then raise exception '20261285: powtorki_ustawienia bez jednego wiersza; nic nie zapisane'; end if;
  if exists (select 1 from pg_class c where c.oid in ('public.powtorki_ustawienia'::regclass, 'public.powtorki_decyzje'::regclass) and not c.relrowsecurity)
     or exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename in ('powtorki_ustawienia', 'powtorki_decyzje')) then
    raise exception '20261285: tabele powtórek bez zabezpieczenia wierszy albo z polityką; nic nie zapisane';
  end if;
  if not exists (select 1 from cron.job j where j.jobname = 'powtorki-kopie-14d' and j.active) then raise exception '20261285: brak zadania usuwającego kopie po 14 dniach; nic nie zapisane'; end if;
  if not exists (select 1 from pg_trigger g where g.tgrelid = 'public.athletes'::regclass and g.tgname = 'powtorki_mapa_bez_zgody' and g.tgenabled = 'O') then
    raise exception '20261285: brak wyzwalacza zgody na mapę; nic nie zapisane'; end if;
  foreach f in array array['anon', 'authenticated', 'service_role'] loop
    if has_table_privilege(f, 'public.powtorki_decyzje', 'select, insert, update, delete') or has_table_privilege(f, 'public.powtorki_ustawienia', 'select, insert, update, delete') then
      raise exception '20261285: rola % ma dostęp do tabel powtórek; nic nie zapisane', f;
    end if;
    if has_function_privilege(f, 'public.powtorki__pary(uuid)', 'execute') or has_function_privilege(f, 'public.powtorki__zapisz(uuid, jsonb)', 'execute')
       or has_function_privilege(f, 'public.powtorki__pola(jsonb)', 'execute') or has_function_privilege(f, 'public.powtorki__mapa_bez_zgody()', 'execute') then
      raise exception '20261285: rola % może wołać funkcję pomocniczą; nic nie zapisane', f;
    end if;
  end loop;
  foreach f in array array['public.powtorki_moje()', 'public.powtorki_sporne()', 'public.powtorka_odpowiedz(uuid, uuid)', 'public.powtorka_cofnij(uuid)'] loop
    if has_function_privilege('anon', f, 'execute') or not has_function_privilege('authenticated', f, 'execute') then
      raise exception '20261285: złe uprawnienia do %; nic nie zapisane', f;
    end if;
  end loop;
  foreach f in array array['public.powtorki__pary(uuid)', 'public.powtorki__zapisz(uuid, jsonb)', 'public.powtorki__mapa_bez_zgody()', 'public.powtorki_moje()', 'public.powtorki_sporne()',
    'public.powtorka_odpowiedz(uuid, uuid)', 'public.powtorka_cofnij(uuid)'] loop
    select coalesce(array_to_string(p.proconfig, ','), '') into d from pg_proc p where p.oid = f::regprocedure and p.prosecdef;
    if d is null or d not in ('search_path=', 'search_path=""') then
      raise exception '20261285: funkcja % bez uprawnień właściciela albo z niepustym search_path (%); nic nie zapisane', f, d;
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

commit;

select 'ZASTOSOWANO 20261285: pytania o importy od ' || to_char(u.od at time zone 'Europe/Warsaw', 'YYYY-MM-DD HH24:MI') as wynik from public.powtorki_ustawienia u;
