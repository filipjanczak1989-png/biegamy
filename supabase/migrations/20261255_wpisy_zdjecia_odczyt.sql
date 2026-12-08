-- 20261255_wpisy_zdjecia_odczyt.sql — paczka E1b „Wpisy”: odczyty oddają ścieżkę zatwierdzonego zdjęcia (sama baza; przed Edge Function E2 i frontem E3).
--
-- spolecznosc_tablica (zdarzenie „wpis”), wpisy_osoby i wpis_szczegol miały od C1 stałe 'zdjecie_sciezka': null. Teraz pole niesie ścieżkę WYŁĄCZNIE gdy
--   zdjecie_status = 'zatwierdzone' i wpis_zdjecie_widoczne(ścieżka) = true dla pytającego, czyli dokładnie wtedy, gdy kubełek wpisy-zdjecia pozwoli mu odczytać plik
--   i podpisać adres (ta sama funkcja co w polityce z 20261254). W każdym innym przypadku null: zdjęcie zdjęte przez admina lub odrzucone (ścieżka pusta), wpis ukryty
--   (poza autorem), profil prywatny (poza autorem; także trener widzi tekst wpisu podopiecznego z profilem prywatnym, ale bez zdjęcia), blokada w którąkolwiek stronę.
-- Reszta funkcji bez zmian: przepisana jest tylko ta jedna wartość (i w wpisy_osoby dwie kolumny podzapytania); znacznik 20261255 w każdej funkcji.
-- Przed zmianą każda funkcja musi mieć znaną treść (skrót md5 z bazy po 20261254) albo zawierać zmianę; inna treść = wyjątek i nic nie zmienione.
-- Test po skutku (wycofana transakcja): tools/wpisy-e1b-test.sh (przed wdrożeniem z WE1B_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-e1b/supabase/migrations/20261255_wpisy_zdjecia_odczyt.sql" ; echo "kod: $?"
-- Wycofanie: 20261255_WYCOFANIE_wpisy_zdjecia_odczyt.sql (przywraca trzy funkcje sprzed E1b; skróty sprawdzane).

begin;

do $$
declare r record;
begin
  if to_regprocedure('public.wpis_zdjecie_widoczne(text)') is null or to_regclass('public.pliki_do_usuniecia') is null then
    raise exception '20261255: brak obiektów z 20261254 (E1); nic nie zmienione';
  end if;
  for r in select * from (values
    ('public.spolecznosc_tablica(timestamp with time zone,text,integer,text)', 'e0dfe804cf11d2b8aa5142f076675d12'),
    ('public.wpisy_osoby(uuid,integer,timestamp with time zone)', 'cf7f5d3f137d8531534c513938a89156'),
    ('public.wpis_szczegol(uuid)', '90d0c490738cacd6340d25b092b8dbbc')
  ) as v(sygnatura, skrot)
  loop
    if to_regprocedure(r.sygnatura) is null then raise exception '20261255: brak funkcji %; nic nie zmienione', r.sygnatura; end if;
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot and pg_get_functiondef(r.sygnatura::regprocedure) not like '%20261255%' then
      raise exception '20261255: % w nieznanej wersji (md5 %): nic nie zmienione', r.sygnatura, md5(pg_get_functiondef(r.sygnatura::regprocedure));
    end if;
  end loop;
end $$;

create temp table if not exists _wpisy_e1b_komunikat (komunikat text) on commit drop;
truncate _wpisy_e1b_komunikat;
insert into _wpisy_e1b_komunikat values ('wpisy E1b: zdjecie_sciezka w tablicy, wpisy_osoby i wpis_szczegol tylko dla zatwierdzonych zdjęć widocznych dla pytającego');

CREATE OR REPLACE FUNCTION public.spolecznosc_tablica(p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone, p_przed_klucz text DEFAULT NULL::text, p_ile integer DEFAULT 20, p_zakres text DEFAULT 'wszyscy'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ile integer := least(50, greatest(1, coalesce(p_ile, 20)));
  v_obserwowani boolean := p_zakres is not distinct from 'obserwowani';
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid;
  v_lista jsonb;
  v_dalej jsonb;
  v_dla jsonb;
  v_tydz jsonb;
  v_zab uuid[];
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);   -- 20261251: blokada w obie strony na całej tablicy (wszystkie rodzaje zdarzeń, Dla Ciebie i podsumowanie tygodnia)

  with osoby as (
    select a.id, public.spolecznosc_imie(a.full_name) as imie, nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto,
           (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
      from public.athletes a
     where a.is_public is true   -- 20261242: własne wpisy też (pole "ja"); w zakresie „obserwowani” siebie nie ma, bo siebie się nie obserwuje
       and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))
       and not (a.id = any (v_zab))
  ),
  zdarzenia as (
    select 'trening'::text as rodzaj, 't:' || l.id::text as klucz, l.athlete_id as id, l.logged_at as kiedy,
           jsonb_build_object('typ', left(btrim(l.training_type), 40),
                              'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end)
           /* 20261246: publiczny kształt trasy (bez współrzędnych, początek i koniec ucięte) TYLKO przy zgodzie autora; bez zgody pola nie ma wcale.
              Profil publiczny zapewnia już „osoby”; zgodę sprawdzamy tu, na żywo, jak w spolecznosc_dzis (20261240). */
           || coalesce((select jsonb_build_object('ksztalt', t.ksztalt_pub) from public.trasy t join public.athletes az on az.id = t.athlete_id
                         where t.log_id = l.id and t.athlete_id = l.athlete_id and az.is_public is true and az.trasy_publiczne is true and t.ksztalt_pub is not null), '{}'::jsonb) as dane
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
    union all
    select 'zapis', 'z:' || u.id::text, u.konto_id, u.utworzono,
           jsonb_build_object('bieg', left(b.nazwa, 80), 'slug', b.slug, 'km', coalesce(u.dystans_km::numeric, u.dystans_wlasny_km))
      from public.akcja_bieg_uczestnicy u
      join osoby o on o.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and u.utworzono > v_od and u.utworzono <= now()
    union all
    select 'ukonczenie', 'u:' || u.id::text, u.konto_id, u.ukonczony_at,
           jsonb_build_object('bieg', left(b.nazwa, 80), 'slug', b.slug, 'km', coalesce(u.wynik_dystans_km::numeric, u.dystans_wlasny_km))
      from public.akcja_bieg_uczestnicy u
      join osoby o on o.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and u.ukonczony_at > v_od and u.ukonczony_at <= now()
    union all
    select 'odznaki', 'o:' || ac.athlete_id::text || ':' || ((ac.earned_at at time zone 'Europe/Warsaw')::date)::text, ac.athlete_id, max(ac.earned_at),
           jsonb_build_object('odznaki', to_jsonb((array_agg(ac.badge_id order by ac.earned_at desc, ac.badge_id))[1:5]), 'ile', count(*))
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > v_od and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
       and ac.badge_id not like 'bieg-%'
     group by ac.athlete_id, (ac.earned_at at time zone 'Europe/Warsaw')::date
    union all
    select 'wpis', 'p:' || w.id::text, w.athlete_id, w.created_at,
           jsonb_build_object('tresc', w.tresc, 'zdjecie_sciezka', case when w.zdjecie_sciezka is null or w.zdjecie_status is distinct from 'zatwierdzone' then null when public.wpis_zdjecie_widoczne(w.zdjecie_sciezka) then w.zdjecie_sciezka end /* 20261255 */,
                              'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = w.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab))))   -- 20261255: zdjęcie tylko zatwierdzone i widoczne dla pytającego (reguła kubełka); 20261253: liczba komentarzy widocznych dla pytającego
      from public.wpisy w
      join osoby o on o.id = w.athlete_id
     where w.ukryty_at is null and w.created_at > v_od and w.created_at <= now()
  )
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'awatar', o.awatar, 'kiedy', s.kiedy,
                                      'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = s.klucz and not (b.kto = any (v_zab))),
                                      'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = s.klucz and b.kto = v_ja),
                                      'ja', coalesce(s.id = v_ja, false)) || s.dane
                   order by s.kiedy desc, s.klucz collate "C" desc)
    into v_lista
    from (select z.* from zdarzenia z
           where p_przed is null or z.kiedy < p_przed or (z.kiedy = p_przed and z.klucz collate "C" < coalesce(p_przed_klucz, '') collate "C")
           order by z.kiedy desc, z.klucz collate "C" desc
           limit v_ile + 1) s
    join osoby o on o.id = s.id;

  v_lista := coalesce(v_lista, '[]'::jsonb);
  if jsonb_array_length(v_lista) > v_ile then
    v_dalej := jsonb_build_object('kiedy', v_lista->(v_ile - 1)->'kiedy', 'klucz', v_lista->(v_ile - 1)->'klucz');
    v_lista := v_lista - v_ile;
  end if;

  if p_przed is null then
    v_dla := '[]'::jsonb;
    if v_ja is not null then
      select coalesce(jsonb_agg(jsonb_build_object('rodzaj', 'obserwuje', 'id', x.id, 'imie', x.imie, 'awatar', x.awatar, 'kiedy', x.kiedy) order by x.kiedy desc), '[]'::jsonb)
        into v_dla
        from (select a.id, public.spolecznosc_imie(a.full_name) as imie, f.created_at as kiedy,
                     (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
                from public.follows f
                join public.athletes a on a.id = f.follower_id
               where f.following_id = v_ja and a.is_public is true and not (a.id = any (v_zab))
                 and f.created_at > now() - interval '48 hours' and f.created_at <= now()   -- 20261248: „obserwuje Cię” 48 h
               order by f.created_at desc
               limit 3) x;
      -- brawa za WŁASNE zdarzenia (20261236; 20261248, decyzja Filipa 2.12): tylko NIEPRZECZYTANE wpisy „brawa” z dzwonka (wspólny stan z dzwonkiem),
      -- do 48 h od ostatniego brawa (każde nowe brawo przesuwa czas wpisu); jeden wiersz na zdarzenie: najnowsze imię i liczba wszystkich braw.
      -- Imiona widzi tylko autor (to jego „dla Ciebie”), także osób z profilem prywatnym; id tylko przy profilu publicznym.
      v_dla := v_dla || coalesce((
        select jsonb_agg(jsonb_build_object('rodzaj', 'brawa', 'klucz', g.klucz, 'kiedy', g.kiedy, 'ile', g.ile, 'osoby', g.osoby, 'co', g.co) order by g.kiedy desc)
          from (select n.klucz, n.created_at as kiedy,
                       (select count(*) from public.spolecznosc_brawa b where b.klucz = n.klucz and b.komu = v_ja and not (b.kto = any (v_zab))) as ile,
                       (select jsonb_agg(jsonb_build_object('id', case when a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name)))
                          from (select b2.kto from public.spolecznosc_brawa b2 where b2.klucz = n.klucz and b2.komu = v_ja and not (b2.kto = any (v_zab)) order by b2.utworzono desc, b2.id desc limit 1) o
                          join public.athletes a on a.id = o.kto) as osoby,
                       (select z.opis from public.spolecznosc_zdarzenie(n.klucz) z) as co
                  from public.notifications n
                 where n.athlete_id = v_ja and n.type = 'brawa' and n.read is not true and n.klucz is not null
                   and n.created_at > now() - interval '48 hours' and n.created_at <= now()
                 order by n.created_at desc
                 limit 3) g
         where g.co is not null and g.ile > 0), '[]'::jsonb);
    end if;
  end if;

  -- tydzień (20261235, tylko pierwsza strona): te same osoby i reguły co zdarzenia, PLUS własne treningi i odznaki pytającego (decyzja Filipa 30.11)
  if p_przed is null then
    -- km razem: tylko aktywności na nogach (rodzaje biegowe z is_run_type + spacer, marsz, nordic walking); rower, siłownia, pływanie i inne
    -- liczą się do treningów i osób, ale nie do kilometrów (decyzja Filipa 30.11)
    select jsonb_build_object('km', round(coalesce(sum(l.distance_km) filter (where l.distance_km > 0
                                and (public.is_run_type(l.training_type) or lower(btrim(l.training_type)) in ('spacer', 'marsz', 'nordic walking'))), 0)::numeric, 1),
                              'osob', count(distinct l.athlete_id), 'treningow', count(*))
      into v_tydz
      from public.training_logs l
      join public.athletes a on a.id = l.athlete_id
     where l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
       and (a.id = v_ja or (a.is_public is true and not (a.id = any (v_zab)) and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))));
    v_tydz := v_tydz || jsonb_build_object('odznak', (
      select count(*) from public.achievements ac
        join public.athletes a on a.id = ac.athlete_id
       where ac.earned_at > v_od and ac.earned_at <= now()
         and public.spolecznosc_odznaka_jawna(ac.badge_id)
         and ac.badge_id not like 'bieg-%'
         and (a.id = v_ja or (a.is_public is true and not (a.id = any (v_zab)) and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))))));
  end if;

  return jsonb_build_object('zdarzenia', v_lista, 'dalej', v_dalej, 'dla_ciebie', v_dla, 'tydzien', v_tydz);
end $function$;

CREATE OR REPLACE FUNCTION public.wpisy_osoby(p_athlete_id uuid, p_limit integer DEFAULT 20, p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_ile integer := least(50, greatest(1, coalesce(p_limit, 20)));
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid; v_zab uuid[]; v_kz uuid[]; v_cel_id uuid; v_publiczny boolean; v_coach uuid;
  v_wlasne boolean; v_trener boolean; v_lista jsonb; v_dalej timestamptz;
begin
  if v_uid is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  v_kz := public.kontakt_zablokowani(v_ja);   -- 20261252: profil osoby zablokowanej (poza parą trener-zawodnik) pusty; brawa nadal liczone jak na tablicy (v_zab)
  select a.id, a.is_public is true, a.coach_id into v_cel_id, v_publiczny, v_coach from public.athletes a where a.id = p_athlete_id;
  v_wlasne := v_cel_id is not null and v_ja is not null and v_cel_id = v_ja;
  v_trener := v_cel_id is not null and v_coach is not null and v_coach = v_uid;
  if v_cel_id is null or (not v_wlasne and (v_cel_id = any (v_kz) or (not v_trener and not v_publiczny))) then
    return jsonb_build_object('wpisy', '[]'::jsonb, 'dalej', null);
  end if;
  select jsonb_agg(jsonb_build_object(
           'id', s.id, 'klucz', 'p:' || s.id::text, 'tresc', s.tresc, 'zdjecie_sciezka', case when s.zdjecie_sciezka is null or s.zdjecie_status is distinct from 'zatwierdzone' then null when public.wpis_zdjecie_widoczne(s.zdjecie_sciezka) then s.zdjecie_sciezka end /* 20261255 */, 'kiedy', s.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and b.kto = v_ja),
           'ja', v_wlasne, 'ukryty', s.ukryty_at is not null,
           'brawo_mozliwe', (not v_wlasne and v_publiczny and s.ukryty_at is null and s.created_at > v_od and s.created_at <= now()),
           'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = s.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab)))   -- 20261253
         ) order by s.created_at desc, s.id desc)
    into v_lista
    from (select w.id, w.tresc, w.created_at, w.ukryty_at, w.zdjecie_sciezka, w.zdjecie_status
            from public.wpisy w
           where w.athlete_id = p_athlete_id and (v_wlasne or w.ukryty_at is null) and (p_przed is null or w.created_at < p_przed)
           order by w.created_at desc, w.id desc
           limit v_ile + 1) s;
  v_lista := coalesce(v_lista, '[]'::jsonb);
  if jsonb_array_length(v_lista) > v_ile then
    v_lista := v_lista - v_ile;
    v_dalej := (v_lista -> (v_ile - 1) ->> 'kiedy')::timestamptz;
  end if;
  return jsonb_build_object('wpisy', v_lista, 'dalej', v_dalej);
end $function$;

CREATE OR REPLACE FUNCTION public.wpis_szczegol(p_wpis_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_aut uuid; v_zab uuid[]; v_wynik jsonb;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_aut := public.wpis_widoczny_autor(p_wpis_id, v_ja);
  if v_aut is null then return null; end if;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  select jsonb_build_object(
           'rodzaj', 'wpis', 'klucz', 'p:' || w.id::text, 'id', case when a.id = v_ja or a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name),
           'miasto', nullif(left(btrim(coalesce(a.city, '')), 40), ''),
           'awatar', (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini'),
           'kiedy', w.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || w.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || w.id::text and b.kto = v_ja),
           'ja', a.id = v_ja, 'tresc', w.tresc, 'zdjecie_sciezka', case when w.zdjecie_sciezka is null or w.zdjecie_status is distinct from 'zatwierdzone' then null when public.wpis_zdjecie_widoczne(w.zdjecie_sciezka) then w.zdjecie_sciezka end /* 20261255 */,
           'komentarze', (select count(*) from public.wpisy_komentarze k where k.wpis_id = w.id and (k.ukryty_at is null or k.athlete_id = v_ja) and not (k.athlete_id = any (v_zab))),
           'ostatnie_komentarze', public.wpis_komentarze_strona(w.id, v_ja, v_aut, 3, null) -> 'komentarze',
           'ukryty', w.ukryty_at is not null)
    into v_wynik
    from public.wpisy w join public.athletes a on a.id = w.athlete_id
   where w.id = p_wpis_id;
  return v_wynik;
end $function$;

do $$
declare f text;
begin
  foreach f in array array['public.spolecznosc_tablica(timestamptz,text,integer,text)', 'public.wpisy_osoby(uuid,integer,timestamptz)', 'public.wpis_szczegol(uuid)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') or not has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy E1b: uprawnienia % zmienione', f; end if;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy E1b: % bez security definer albo search_path', f;
    end if;
    if position('20261255' in pg_get_functiondef(f::regprocedure)) = 0 or position('''zdjecie_sciezka'', null::text' in pg_get_functiondef(f::regprocedure)) > 0 then
      raise exception 'wpisy E1b: % nadal ze stałym null', f;
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_e1b_komunikat;
commit;
