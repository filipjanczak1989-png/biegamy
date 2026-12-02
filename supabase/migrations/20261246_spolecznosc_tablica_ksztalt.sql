-- 20261246_spolecznosc_tablica_ksztalt.sql — publiczny kształt trasy przy treningu na tablicy Społeczności (decyzja Filipa 2.12.2026, MAPKI c).
--
-- Trening na tablicy dostaje pole "ksztalt": publiczny kształt trasy (tabela trasy, kolumna ksztalt_pub: rysunek bez współrzędnych, początek
--   i koniec ucięte 400–500 m) TYLKO wtedy, gdy autor ma profil publiczny i włączoną zgodę na pokazywanie tras. Bez zgody, bez kształtu albo
--   przy profilu prywatnym pola nie ma wcale (front pokazuje wtedy ilustrację rodzaju, jak dotąd). Zgoda sprawdzana na żywo przy każdym
--   odczycie, jak w kaflu Społeczność w Dziś (spolecznosc_dzis, 20261240). Pełnego kształtu ani linii ze współrzędnymi tablica nie oddaje.
-- Funkcja wchodzi pełnym tekstem zbudowanym z wersji w bazie; strażnik sprawdza skrót wersji przed zmianą, inaczej wyjątek i nic nie zmienione.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/spolecznosc-tablica-test.sh (przed wdrożeniem z SPT_Z_KSZTALTEM=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261246_spolecznosc_tablica_ksztalt.sql"
-- Wycofanie: 20261246_WYCOFANIE_spolecznosc_tablica_ksztalt.sql.

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)') is null then raise exception '20261246: brak spolecznosc_tablica(); nic nie zmienione'; end if;
  if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) not in ('470bcc00acbb73b72dffa1c9becfa0c9', 'addcbd74524c9bd0c58d15cd4e5c7357') then
    raise exception '20261246: spolecznosc_tablica() w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure));
  end if;
  if to_regclass('public.trasy') is null then raise exception '20261246: brak tabeli trasy: nic nie zmienione'; end if;
end $$;

create temp table if not exists _spol_ksztalt_komunikat (komunikat text) on commit drop;
truncate _spol_ksztalt_komunikat;
insert into _spol_ksztalt_komunikat
select case when md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) = '470bcc00acbb73b72dffa1c9becfa0c9' then 'spolecznosc_tablica(): publiczny kształt trasy przy treningu (tylko przy zgodzie)' else 'spolecznosc_tablica() była już w tej wersji: podmieniona na ten sam tekst' end;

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
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;

  with osoby as (
    select a.id, public.spolecznosc_imie(a.full_name) as imie, nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto,
           (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
      from public.athletes a
     where a.is_public is true   -- 20261242: własne wpisy też (pole "ja"); w zakresie „obserwowani” siebie nie ma, bo siebie się nie obserwuje
       and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))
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
  )
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'awatar', o.awatar, 'kiedy', s.kiedy,
                                      'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = s.klucz),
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
               where f.following_id = v_ja and a.is_public is true
                 and f.created_at > v_od and f.created_at <= now()
               order by f.created_at desc
               limit 3) x;
      -- brawa za WŁASNE zdarzenia (20261236): tylko autor widzi, kto bił brawo (do 3 imion na zdarzenie, do 3 zdarzeń); inni dostają samą liczbę
      v_dla := v_dla || coalesce((
        select jsonb_agg(jsonb_build_object('rodzaj', 'brawa', 'klucz', g.klucz, 'kiedy', g.kiedy, 'ile', g.ile, 'osoby', g.osoby, 'co', g.co) order by g.kiedy desc)
          from (select b.klucz, max(b.utworzono) as kiedy, count(*) as ile,
                       (select jsonb_agg(jsonb_build_object('id', case when a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name)) order by n.utworzono desc)
                          from (select b2.kto, b2.utworzono from public.spolecznosc_brawa b2 where b2.klucz = b.klucz order by b2.utworzono desc limit 3) n
                          join public.athletes a on a.id = n.kto) as osoby,
                       (select z.opis from public.spolecznosc_zdarzenie(b.klucz) z) as co
                  from public.spolecznosc_brawa b
                 where b.komu = v_ja and b.utworzono > v_od
                 group by b.klucz
                 order by max(b.utworzono) desc
                 limit 3) g
         where g.co is not null), '[]'::jsonb);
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
       and (a.id = v_ja or (a.is_public is true and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))));
    v_tydz := v_tydz || jsonb_build_object('odznak', (
      select count(*) from public.achievements ac
        join public.athletes a on a.id = ac.athlete_id
       where ac.earned_at > v_od and ac.earned_at <= now()
         and public.spolecznosc_odznaka_jawna(ac.badge_id)
         and ac.badge_id not like 'bieg-%'
         and (a.id = v_ja or (a.is_public is true and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))))));
  end if;

  return jsonb_build_object('zdarzenia', v_lista, 'dalej', v_dalej, 'dla_ciebie', v_dla, 'tydzien', v_tydz);
end $function$
;

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) is distinct from 'addcbd74524c9bd0c58d15cd4e5c7357' then
    raise exception 'spolecznosc_tablica(): po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)); end if;
  if has_function_privilege('anon', 'public.spolecznosc_tablica(timestamp with time zone, text, integer, text)', 'EXECUTE') then raise exception 'spolecznosc_tablica(): anon może wykonać'; end if;
  if not has_function_privilege('authenticated', 'public.spolecznosc_tablica(timestamp with time zone, text, integer, text)', 'EXECUTE') then raise exception 'spolecznosc_tablica(): zalogowany nie może wykonać'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_ksztalt_komunikat;
commit;
