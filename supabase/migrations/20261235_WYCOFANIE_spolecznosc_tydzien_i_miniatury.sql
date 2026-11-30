-- 20261235_WYCOFANIE_spolecznosc_tydzien_i_miniatury.sql — wycofanie 20261235: spolecznosc_tablica() wraca do wersji z 20261234 CO DO ZNAKU
-- (tekst z bazy 30.11; md5 pg_get_functiondef sprawdzane niżej). Nic nie ginie: migracja nie dodała tabel ani kolumn; pliki miniatur w Storage
-- zostają (nikt ich wtedy nie czyta). Front bez pól „tydzien” i „awatar” pokazuje kółko z literą i chowa liczby tygodnia.
-- STANY: 20261235 wdrożona → wycofana; niewdrożona → funkcja podmieniona na ten sam tekst; komunikat w wyniku.
--   Wyjątek (nic nie zmienione), gdy po przywróceniu funkcja różni się od wersji z 30.11 (późniejsza migracja: najpierw ją wycofać).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261235_WYCOFANIE_spolecznosc_tydzien_i_miniatury.sql"

begin;

create temp table if not exists _spol_tydzien_komunikat (komunikat text) on commit drop;
truncate _spol_tydzien_komunikat;
insert into _spol_tydzien_komunikat
select case when to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)') is null then 'spolecznosc_tablica() nie było: utworzona w wersji z 20261234'
            when position('v_tydz' in pg_get_functiondef('public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure)) = 0 then 'bez zmian: spolecznosc_tablica() była już w wersji z 20261234'
            else 'wycofano 20261235: spolecznosc_tablica() bez sumy tygodnia i miniatur, jak w 20261234' end;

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
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;

  with osoby as (
    select a.id, public.spolecznosc_imie(a.full_name) as imie, nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
       and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))
  ),
  zdarzenia as (
    select 'trening'::text as rodzaj, 't:' || l.id::text as klucz, l.athlete_id as id, l.logged_at as kiedy,
           jsonb_build_object('typ', left(btrim(l.training_type), 40),
                              'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end) as dane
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
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'kiedy', s.kiedy) || s.dane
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
      select coalesce(jsonb_agg(jsonb_build_object('rodzaj', 'obserwuje', 'id', x.id, 'imie', x.imie, 'kiedy', x.kiedy) order by x.kiedy desc), '[]'::jsonb)
        into v_dla
        from (select a.id, public.spolecznosc_imie(a.full_name) as imie, f.created_at as kiedy
                from public.follows f
                join public.athletes a on a.id = f.follower_id
               where f.following_id = v_ja and a.is_public is true
                 and f.created_at > v_od and f.created_at <= now()
               order by f.created_at desc
               limit 3) x;
    end if;
  end if;

  return jsonb_build_object('zdarzenia', v_lista, 'dalej', v_dalej, 'dla_ciebie', v_dla);
end $function$;
revoke all on function public.spolecznosc_tablica(timestamptz, text, integer, text) from public, anon;
grant execute on function public.spolecznosc_tablica(timestamptz, text, integer, text) to authenticated;

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure)) <> '6558b9d072c6c8dc60f4a8e62c69a9fc' then
    raise exception 'spolecznosc_tablica po przywróceniu różni się od wersji z 20261234; nic nie zmienione'; end if;
  if has_function_privilege('anon', 'public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure, 'EXECUTE') or not has_function_privilege('authenticated', 'public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure, 'EXECUTE') then
    raise exception 'spolecznosc_tablica: uprawnienia'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_tydzien_komunikat;
commit;
