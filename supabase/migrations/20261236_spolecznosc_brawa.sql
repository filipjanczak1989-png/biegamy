-- 20261236_spolecznosc_brawa.sql — brawa na tablicy Społeczności (S-B3, decyzje Filipa 30.11 i 1.12).
--
-- Brawo można dać każdemu zdarzeniu tablicy (trening, zapis i ukończenie biegu, odznaki), poza własnymi; „obserwuje Cię” nie jest zdarzeniem.
-- KTO CO WIDZI: wszyscy liczbę braw i to, czy sami bili (pola brawa, moje w zdarzeniu); TYLKO AUTOR zdarzenia widzi imiona (w „dla Ciebie”:
--   rodzaj 'brawa' z listą do 3 osób i liczbą; id osoby tylko przy profilu publicznym).
-- public.spolecznosc_brawa — kto, komu, klucz zdarzenia (ten sam, który oddaje tablica), kiedy; jedno brawo na osobę i zdarzenie, nie sobie.
--   BEZ dostępu z przeglądarki: RLS włączone bez polityk, uprawnienia odebrane anon i authenticated. Znika z kontem (ON DELETE CASCADE).
-- public.spolecznosc_zdarzenie(klucz) — pomocnik: czy zdarzenie o tym kluczu jest DZIŚ na tablicy (profil publiczny na żywo, 7 dni i te same
--   reguły co spolecznosc_tablica) + czyje, kiedy i krótki opis. Bez EXECUTE dla przeglądarki.
-- public.spolecznosc_brawo(klucz) — przełącza brawo pytającego: { moje, ile } albo { blad }: 'konto' (brak profilu zawodnika), 'brak' (zdarzenia
--   nie ma na tablicy: zły klucz, profil prywatny, starsze niż 7 dni), 'wlasne', 'limit' (60 nowych braw na godzinę; cofnięcie zawsze działa).
--   Przy okazji sprząta brawa starsze niż 30 dni. EXECUTE tylko authenticated.
-- spolecznosc_tablica() — tekst z bazy (po 20261235) + pola brawa/moje w zdarzeniach + brawa za własne zdarzenia w „dla Ciebie”.
-- Profil przestawiony na prywatny: jego zdarzenia znikają z tablicy razem z licznikami; brawa wracają, gdy wróci na publiczny (do 7 dni zdarzenia).
-- STANY: brak spolecznosc_tablica()/pomocnika odznak (20261234–35 niewdrożone) → wyjątek; pierwsze i ponowne uruchomienie → komunikat w wyniku
--   (tabela i indeksy if not exists, funkcje podmienione, uprawnienia ustawione na nowo).
-- Test po skutku (wycofana transakcja): tools/spolecznosc-tablica-test.sh (przed wdrożeniem z SPT_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261236_spolecznosc_brawa.sql"
-- Wycofanie: 20261236_WYCOFANIE_spolecznosc_brawa.sql (⚠️ usuwa tabelę z brawami; tablica wraca do wersji z 20261235 co do znaku).

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)') is null or to_regprocedure('public.spolecznosc_odznaka_jawna(text)') is null
     or position('v_tydz' in pg_get_functiondef('public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure)) = 0 then
    raise exception '20261236: brak spolecznosc_tablica() w wersji z 20261235 — najpierw 20261234 i 20261235; nic nie zmienione';
  end if;
end $$;

create temp table if not exists _spol_brawa_komunikat (komunikat text) on commit drop;
truncate _spol_brawa_komunikat;
insert into _spol_brawa_komunikat
select case when to_regclass('public.spolecznosc_brawa') is null then 'brawa: utworzono tabelę spolecznosc_brawa, funkcje spolecznosc_brawo i spolecznosc_zdarzenie, tablica z licznikami'
            else 'brawa już były: tabela i brawa bez zmian, funkcje podmienione, uprawnienia ustawione na nowo' end;

create table if not exists public.spolecznosc_brawa (
  id        bigint generated always as identity primary key,
  kto       uuid not null references public.athletes(id) on delete cascade,
  komu      uuid not null references public.athletes(id) on delete cascade,
  klucz     text not null constraint spolecznosc_brawa_klucz_dl check (char_length(klucz) between 3 and 80),
  utworzono timestamptz not null default now(),
  constraint spolecznosc_brawa_raz unique (kto, klucz),
  constraint spolecznosc_brawa_nie_sobie check (kto <> komu)
);
create index if not exists spolecznosc_brawa_klucz on public.spolecznosc_brawa (klucz);
create index if not exists spolecznosc_brawa_komu on public.spolecznosc_brawa (komu, utworzono desc);
create index if not exists spolecznosc_brawa_czas on public.spolecznosc_brawa (utworzono);
alter table public.spolecznosc_brawa enable row level security;
revoke all on table public.spolecznosc_brawa from public, anon, authenticated;
comment on table public.spolecznosc_brawa is 'Brawa na tablicy Społeczności (20261236). Bez dostępu z przeglądarki: tylko funkcje spolecznosc_brawo i spolecznosc_tablica.';

create or replace function public.spolecznosc_zdarzenie(p_klucz text)
returns table (komu uuid, kiedy timestamptz, opis jsonb)
language plpgsql stable security definer
set search_path = ''
as $fn$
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
end $fn$;
comment on function public.spolecznosc_zdarzenie(text) is 'Społeczność (20261236): zdarzenie tablicy po kluczu (czyje, kiedy, opis), tylko gdy dziś jest na tablicy. Pomocnik funkcji braw.';
revoke all on function public.spolecznosc_zdarzenie(text) from public, anon, authenticated;

create or replace function public.spolecznosc_brawo(p_klucz text)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $fn$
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
  delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days';
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz));
end $fn$;
comment on function public.spolecznosc_brawo(text) is 'Społeczność (20261236): przełącza brawo pytającego dla zdarzenia tablicy; { moje, ile } albo { blad: konto | brak | wlasne | limit }.';
revoke all on function public.spolecznosc_brawo(text) from public, anon;
grant execute on function public.spolecznosc_brawo(text) to authenticated;

-- ── tablica: tekst z bazy 1.12 (po 20261235) + liczniki braw i brawa za własne zdarzenia ──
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
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'awatar', o.awatar, 'kiedy', s.kiedy,
                                      'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = s.klucz),
                                      'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = s.klucz and b.kto = v_ja)) || s.dane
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
end $function$;
revoke all on function public.spolecznosc_tablica(timestamptz, text, integer, text) from public, anon;
grant execute on function public.spolecznosc_tablica(timestamptz, text, integer, text) to authenticated;

-- ── asercje: przy błędzie wyjątek i nic nie zmienione ──
do $$
declare t regclass := 'public.spolecznosc_brawa'::regclass; f oid; r text;
begin
  if not (select relrowsecurity from pg_class where oid = t) then raise exception 'spolecznosc_brawa: RLS wyłączone — nie wdrażamy'; end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'spolecznosc_brawa') then raise exception 'spolecznosc_brawa: są polityki (ma nie być żadnej)'; end if;
  foreach r in array array['anon', 'authenticated'] loop
    if has_table_privilege(r, t, 'SELECT') or has_table_privilege(r, t, 'INSERT') or has_table_privilege(r, t, 'UPDATE') or has_table_privilege(r, t, 'DELETE') then
      raise exception 'spolecznosc_brawa: % ma dostęp do tabeli — nie wdrażamy', r; end if;
  end loop;
  foreach f in array array[to_regprocedure('public.spolecznosc_brawo(text)'), to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)')] loop
    if has_function_privilege('anon', f, 'EXECUTE') or not has_function_privilege('authenticated', f, 'EXECUTE')
       or exists (select 1 from pg_proc, aclexplode(proacl) x where pg_proc.oid = f and x.grantee = 0 and x.privilege_type = 'EXECUTE') then
      raise exception '%: uprawnienia (ma być tylko authenticated)', f::regprocedure; end if;
    if not (select prosecdef and 'search_path=""' = any (proconfig) from pg_proc where oid = f) then raise exception '%: SECURITY DEFINER i stały search_path', f::regprocedure; end if;
  end loop;
  f := to_regprocedure('public.spolecznosc_zdarzenie(text)');
  if has_function_privilege('anon', f, 'EXECUTE') or has_function_privilege('authenticated', f, 'EXECUTE')
     or exists (select 1 from pg_proc, aclexplode(proacl) x where pg_proc.oid = f and x.grantee = 0 and x.privilege_type = 'EXECUTE') then
    raise exception 'spolecznosc_zdarzenie: pomocnik otwarty dla przeglądarki — nie wdrażamy'; end if;
  if position('public.spolecznosc_brawa' in pg_get_functiondef(to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)'))) = 0 then raise exception 'spolecznosc_tablica: bez liczników braw'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_brawa_komunikat;
commit;
