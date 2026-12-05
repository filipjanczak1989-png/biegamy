-- 20261251_WYCOFANIE_wpisy_tablica_i_blokady.sql — cofnięcie paczki C2 „Wpisy”.
-- Przywraca poprzednie definicje 6 funkcji (zrzut z bazy sprzed C2; po przywróceniu skrót md5 każdej musi zgadzać się z zapisanym), kasuje nowe RPC (wpisy_osoby, wpis_usun,
-- moje_blokady, spolecznosc_zablokowani) i dwa indeksy z C2. Brawa i powiadomienia o kluczach p:<id> PRZEPADAJĄ (komunikat podaje ile); tabele z C1 (wpisy, blokady, zgloszenia) zostają.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c2/supabase/migrations/20261251_WYCOFANIE_wpisy_tablica_i_blokady.sql" ; echo "kod: $?"

begin;

create temp table if not exists _wpisy_c2_wycofanie (komunikat text) on commit drop;
truncate _wpisy_c2_wycofanie;
do $$
declare b bigint; n bigint;
begin
  select count(*) into b from public.spolecznosc_brawa where klucz like 'p:%';
  select count(*) into n from public.notifications where type = 'brawa' and klucz like 'p:%';
  insert into _wpisy_c2_wycofanie values ('wpisy C2 wycofane: przepadło braw ' || b || ', powiadomień o brawach ' || n || '; funkcje tablicy i braw jak przed C2');
end $$;

delete from public.notifications where type = 'brawa' and klucz like 'p:%';
delete from public.spolecznosc_brawa where klucz like 'p:%';

CREATE OR REPLACE FUNCTION public.spolecznosc_zdarzenie(p_klucz text)
 RETURNS TABLE(komu uuid, kiedy timestamp with time zone, opis jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_od timestamptz := now() - interval '7 days';
  v_rodzaj text := left(coalesce(p_klucz, ''), 1);
  v_id uuid;
  v_dzien date;
begin
  if p_klucz is null or p_klucz !~ '^([tzu]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|o:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9]{4}-[0-9]{2}-[0-9]{2})$' then
    return;
  end if;
  v_id := substr(p_klucz, 3, 36)::uuid;
  if v_rodzaj = 't' then
    return query
    select l.athlete_id, l.logged_at,
           jsonb_build_object('rodzaj', 'trening', 'typ', left(btrim(l.training_type), 40), 'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end)
      from public.training_logs l
      join public.athletes a on a.id = l.athlete_id
     where l.id = v_id and a.is_public is true
       and l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek';
  elsif v_rodzaj in ('z', 'u') then
    return query
    select u.konto_id, case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end,
           jsonb_build_object('rodzaj', case when v_rodzaj = 'z' then 'zapis' else 'ukonczenie' end, 'bieg', left(b.nazwa, 80))
      from public.akcja_bieg_uczestnicy u
      join public.athletes a on a.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.id = v_id and a.is_public is true
       and u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end > v_od
       and case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end <= now();
  else
    begin
      v_dzien := substr(p_klucz, 40)::date;
    exception when others then
      return;
    end;
    return query
    select ac.athlete_id, max(ac.earned_at), jsonb_build_object('rodzaj', 'odznaki', 'ile', count(*))
      from public.achievements ac
      join public.athletes a on a.id = ac.athlete_id
     where ac.athlete_id = v_id and a.is_public is true
       and ac.earned_at > v_od and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
       and ac.badge_id not like 'bieg-%'
       and (ac.earned_at at time zone 'Europe/Warsaw')::date = v_dzien
     group by ac.athlete_id;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_brawo(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_moje boolean;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then return jsonb_build_object('blad', 'konto'); end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return jsonb_build_object('blad', 'brak'); end if;
  if v_komu = v_ja then return jsonb_build_object('blad', 'wlasne'); end if;
  if exists (select 1 from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz) then
    delete from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz;
    v_moje := false;
  else
    if (select count(*) from public.spolecznosc_brawa b where b.kto = v_ja and b.utworzono > now() - interval '1 hour') >= 60 then
      return jsonb_build_object('blad', 'limit');
    end if;
    insert into public.spolecznosc_brawa (kto, komu, klucz) values (v_ja, v_komu, p_klucz) on conflict (kto, klucz) do nothing;
    v_moje := true;
  end if;
  /* 20261247: jedno powiadomienie na zdarzenie (pierwsze brawo = nowy wpis w dzwonku = push; kolejne i cofnięcia tylko go aktualizują albo
     usuwają). Osobny blok: błąd powiadomienia NIGDY nie blokuje ani nie cofa samego brawa. */
  begin
    perform public.spolecznosc_brawa_powiadom(v_komu, p_klucz, v_moje);
  exception when others then
    null;
  end;
  delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days';
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz));
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_brawa_osoby(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_autor boolean;
  v_wynik jsonb;
begin
  if auth.uid() is null or p_klucz is null then return null; end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return null; end if;   -- zdarzenia nie ma dziś na tablicy: listy też nie ma
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_autor := v_ja is not null and v_ja = v_komu;
  select jsonb_build_object(
           'ile', count(*),
           'ukrytych', count(*) filter (where not x.widac),
           'osoby', coalesce(jsonb_agg(jsonb_build_object('imie', x.imie, 'id', x.id, 'awatar', x.awatar, 'ja', x.ja) order by x.kiedy desc, x.bid desc) filter (where x.widac), '[]'::jsonb))
    into v_wynik
    from (select b.id as bid, b.utworzono as kiedy, coalesce(b.kto = v_ja, false) as ja,
                 (a.is_public is true or v_autor or coalesce(b.kto = v_ja, false)) as widac,
                 public.spolecznosc_imie(a.full_name) as imie,
                 case when a.is_public is true then a.id end as id,
                 case when a.is_public is true then (select extract(epoch from max(o.updated_at))::bigint from storage.objects o
                                                      where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') end as awatar
            from public.spolecznosc_brawa b
            join public.athletes a on a.id = b.kto
           where b.klucz = p_klucz and b.komu = v_komu
           order by b.utworzono desc, b.id desc
           limit 200) x;
  return v_wynik;
end $function$;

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
                 and f.created_at > now() - interval '48 hours' and f.created_at <= now()   -- 20261248: „obserwuje Cię” 48 h
               order by f.created_at desc
               limit 3) x;
      -- brawa za WŁASNE zdarzenia (20261236; 20261248, decyzja Filipa 2.12): tylko NIEPRZECZYTANE wpisy „brawa” z dzwonka (wspólny stan z dzwonkiem),
      -- do 48 h od ostatniego brawa (każde nowe brawo przesuwa czas wpisu); jeden wiersz na zdarzenie: najnowsze imię i liczba wszystkich braw.
      -- Imiona widzi tylko autor (to jego „dla Ciebie”), także osób z profilem prywatnym; id tylko przy profilu publicznym.
      v_dla := v_dla || coalesce((
        select jsonb_agg(jsonb_build_object('rodzaj', 'brawa', 'klucz', g.klucz, 'kiedy', g.kiedy, 'ile', g.ile, 'osoby', g.osoby, 'co', g.co) order by g.kiedy desc)
          from (select n.klucz, n.created_at as kiedy,
                       (select count(*) from public.spolecznosc_brawa b where b.klucz = n.klucz and b.komu = v_ja) as ile,
                       (select jsonb_agg(jsonb_build_object('id', case when a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name)))
                          from (select b2.kto from public.spolecznosc_brawa b2 where b2.klucz = n.klucz and b2.komu = v_ja order by b2.utworzono desc, b2.id desc limit 1) o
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
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with osoby as (
    select a.id,
           public.spolecznosc_imie(a.full_name) as imie,   -- 20261248: jedna reguła imienia dla całej Społeczności
           nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
  ),
  biegi as (
    select l.id as log_id, l.athlete_id, l.training_type, l.distance_km, l.logged_at
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > now() - interval '24 hours'
       and l.logged_at <= now()
       and l.training_type not like '\_\_badge\_\_%'
       and public.is_run_type(l.training_type)
  ),
  ostatnie as (
    select b.log_id, b.athlete_id, b.training_type, b.distance_km, b.logged_at
      from (select distinct on (x.athlete_id) x.log_id, x.athlete_id, x.training_type, x.distance_km, x.logged_at
              from biegi x
             order by x.athlete_id, x.logged_at desc) b
     order by b.logged_at desc
     limit 2
  ),
  miasta as (
    select o.miasto, count(distinct b.athlete_id) as n
      from biegi b
      join osoby o on o.id = b.athlete_id
     where o.miasto is not null
     group by o.miasto
     order by n desc, o.miasto
     limit 3
  ),
  odznaka as (
    select ac.athlete_id, ac.badge_id, ac.earned_at,
           (ac.badge_id like 'akcja-%' or ac.badge_id like 'bieg-%') as akcji
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > now() - interval '7 days'
       and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
     order by akcji, ac.earned_at desc
     limit 1
  )
  select jsonb_build_object(
    'osob', (select count(distinct b.athlete_id) from biegi b),
    'km', (select round(coalesce(sum(b.distance_km), 0)::numeric, 1) from biegi b),
    'miasta', coalesce((select jsonb_agg(m.miasto order by m.n desc, m.miasto) from miasta m), '[]'::jsonb),
    'od_polnocy', coalesce((select min(b.logged_at) from biegi b) >= (date_trunc('day', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw'), true),
    'biegi', coalesce((select jsonb_agg(jsonb_build_object('id', s.athlete_id, 'imie', o.imie, 'miasto', o.miasto, 'rodzaj', left(s.training_type, 40),
                                                           'km', round(s.distance_km::numeric, 2), 'kiedy', s.logged_at,
                                                           'ksztalt', (select t.ksztalt_pub from public.trasy t join public.athletes az on az.id = t.athlete_id
                                                                        where t.log_id = s.log_id and t.athlete_id = s.athlete_id and az.is_public is true and az.trasy_publiczne is true),
                                                           'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || s.athlete_id::text || '.jpg.mini')) order by s.logged_at desc)
                         from ostatnie s join osoby o on o.id = s.athlete_id), '[]'::jsonb),
    'odznaka', (select jsonb_build_object('id', z.athlete_id, 'imie', o.imie, 'odznaka', z.badge_id, 'akcji', z.akcji, 'kiedy', z.earned_at,
                                      'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || z.athlete_id::text || '.jpg.mini'))
                    || (select jsonb_build_object('odznaki', to_jsonb((array_agg(x.badge_id order by x.earned_at desc, x.badge_id))[1:5]), 'ile', count(*))
                          from public.achievements x
                         where x.athlete_id = z.athlete_id
                           and x.earned_at > now() - interval '7 days'
                           and x.earned_at <= now()
                           and (x.earned_at at time zone 'Europe/Warsaw')::date = (z.earned_at at time zone 'Europe/Warsaw')::date
                           and public.spolecznosc_odznaka_jawna(x.badge_id))
                  from odznaka z join osoby o on o.id = z.athlete_id)
  )
$function$;

CREATE OR REPLACE FUNCTION public.wpis_zglos(p_wpis_id uuid, p_powod text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ath uuid; v_autor uuid; n integer; v_ukryty timestamptz;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'ZGLOSZENIE_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  if p_powod is null or p_powod not in ('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne') then
    raise exception 'ZGLOSZENIE_POWOD: powód spoza listy (spam, obraza, nieodpowiednie, prywatnosc, inne)';
  end if;
  select w.athlete_id into v_autor from public.wpisy w where w.id = p_wpis_id;
  if v_autor is null then
    raise exception 'ZGLOSZENIE_NIE_ISTNIEJE: nie ma takiego wpisu';
  end if;
  if v_autor = v_ath then
    raise exception 'ZGLOSZENIE_WLASNY_WPIS: nie można zgłosić własnego wpisu';
  end if;
  begin
    insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod) values (v_ath, p_wpis_id, p_powod);
  exception when unique_violation then
    raise exception 'ZGLOSZENIE_JUZ_ISTNIEJE: ten wpis jest już przez Ciebie zgłoszony';
  end;
  select count(*) into n from public.zgloszenia z where z.wpis_id = p_wpis_id;
  if n >= 3 then
    update public.wpisy set ukryty_at = now() where id = p_wpis_id and ukryty_at is null;
  end if;
  select w.ukryty_at into v_ukryty from public.wpisy w where w.id = p_wpis_id;
  return jsonb_build_object('ok', true, 'ukryty', v_ukryty is not null);
end $function$;

drop function if exists public.wpisy_osoby(uuid, integer, timestamptz);
drop function if exists public.wpis_usun(uuid);
drop function if exists public.moje_blokady();
drop function if exists public.spolecznosc_zablokowani(uuid);
drop index if exists public.wpisy_created_idx;
drop index if exists public.blokady_zablokowany_idx;

do $$
declare r record;
begin
  for r in select * from (values
    ('public.spolecznosc_zdarzenie(text)', 'ec1018bc2e2ab357daa8232faa667e18'),
    ('public.spolecznosc_brawo(text)', 'd83f1ae385cedcaec7637d6ad0ab8b41'),
    ('public.spolecznosc_brawa_osoby(text)', '7f7a1027312f14b035487b453ad20791'),
    ('public.spolecznosc_tablica(timestamp with time zone,text,integer,text)', '49e60dfa9426439ae8b93e0dcd502b07'),
    ('public.spolecznosc_dzis()', '958af6f2e2e46fa7594ad5a8ca8eaeb5'),
    ('public.wpis_zglos(uuid,text)', '31ce974cbed352ee3a3787fa774c42b7')
  ) as v(sygnatura, skrot)
  loop
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot then raise exception 'wycofanie wpisy C2: % nie wróciła do poprzedniej treści', r.sygnatura; end if;
  end loop;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('wpisy_osoby', 'wpis_usun', 'moje_blokady', 'spolecznosc_zablokowani')) then
    raise exception 'wycofanie wpisy C2: nowa funkcja została';
  end if;
  if has_function_privilege('anon', 'public.spolecznosc_tablica(timestamptz,text,integer,text)', 'EXECUTE') or not has_function_privilege('authenticated', 'public.spolecznosc_tablica(timestamptz,text,integer,text)', 'EXECUTE') then
    raise exception 'wycofanie wpisy C2: uprawnienia tablicy zmienione';
  end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c2_wycofanie;
commit;
