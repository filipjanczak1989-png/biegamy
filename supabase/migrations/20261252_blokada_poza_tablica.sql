-- 20261252_blokada_poza_tablica.sql — paczka C3 „Wpisy”: blokada w obie strony także poza tablicą (kontakt i relacje), sama baza, bez frontu.
--
-- Zasada (jedno zdanie): blokada w obie strony przerywa kanały kontaktu i relacji (obserwowanie, prośby o znajomość, rozmowy znajomych, komentarze pod treningami, pojedynki, profil cudzego,
--   powiadomienia i push), z JEDNYM wyjątkiem: para trener-zawodnik (athletes.coach_id jednej strony = user_id drugiej) zostaje, bo to relacja zawodowa; tablica Społeczności NATOMIAST zostaje jak w C2
--   (wpisy i zdarzenia pary trener-zawodnik znikają przy blokadzie, bo to feed publiczny, nie relacja zawodowa).
-- Czat trener-zawodnik (messages, user_has_msg_access, prosby_trenera, rozpatrz_prosbe) i tabela athletes bez zmian.
-- Jak: 13 polityk RESTRICTIVE (tylko dla zalogowanych; istniejące polityki bez zmian) na follows, friendships, peer_messages, log_comments, duels (achievements pominięte: tabela nie jest czytelna między kontami, odznaki cudzego profilu wychodzą tylko przez funkcje tablicy z C2);
--   pomocniki kontakt_zablokowani(uuid) (wewnętrzny), kontakt_zablokowani_moje() i kontakt_log_zablokowany(uuid) (EXECUTE tylko dla zalogowanych), widoki public_athletes i public_training_logs
--   z filtrem blokad tylko dla zalogowanych (anon i tak nie ma do nich dostępu; dla zalogowanego blokady liczone raz na zapytanie), powiadomienie_relacja (źródło wszystkich powiadomień i pushy
--   między osobami), obserwujacy_liczba, spolecznosc_brawa_powiadom (liczniki jak na tablicy), wpisy_osoby (profil, z wyjątkiem trenera) i uzytkownik_zablokuj, które przy blokadzie kasuje
--   obserwowanie i znajomości w obie strony (poza parą trener-zawodnik). Odblokowanie niczego nie przywraca. Wiadomości peer zostają w bazie, rozmowa znika z listy do odblokowania.
-- Przed zmianą każda z 5 funkcji i 2 widoków musi mieć znaną treść (skrót md5 z bazy w chwili pisania) albo już zawierać zmianę; inna treść = wyjątek i nic nie zmienione.
-- Test po skutku (wycofana transakcja): tools/wpisy-c3-test.sh (przed wdrożeniem z WC3_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c3/supabase/migrations/20261252_blokada_poza_tablica.sql" ; echo "kod: $?"
-- Wycofanie: 20261252_WYCOFANIE_blokada_poza_tablica.sql (przywraca stare funkcje i widoki, kasuje polityki i pomocniki; skasowanych obserwowań i znajomości NIE odtwarza).

begin;

do $$
declare r record;
begin
  if to_regclass('public.blokady') is null or to_regprocedure('public.spolecznosc_zablokowani(uuid)') is null or to_regprocedure('public.wpisy_osoby(uuid,integer,timestamptz)') is null
     or to_regclass('public.follows') is null or to_regclass('public.friendships') is null or to_regclass('public.peer_messages') is null or to_regclass('public.log_comments') is null
     or to_regclass('public.duels') is null then
    raise exception '20261252: brak tabel albo funkcji z paczek C1/C2; nic nie zmienione';
  end if;
  for r in select * from (values
    ('public.obserwujacy_liczba(uuid)', '9a40a559aad51db84730780a83e6ece0'),
    ('public.powiadomienie_relacja(uuid,uuid,text)', '07d84297ec1d9ca2b8f3de22afd0e955'),
    ('public.uzytkownik_zablokuj(uuid)', '6fd20a995b6daf02b98c8f1142f0ad21'),
    ('public.spolecznosc_brawa_powiadom(uuid,text,boolean)', '1538283c228b9b07bf6c1fb8f110154e'),
    ('public.wpisy_osoby(uuid,integer,timestamptz)', 'a8d95992dc7f6674751391063d5adc3a')
  ) as v(sygnatura, skrot)
  loop
    if to_regprocedure(r.sygnatura) is null then raise exception '20261252: brak funkcji %; nic nie zmienione', r.sygnatura; end if;
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot and pg_get_functiondef(r.sygnatura::regprocedure) not like '%20261252%' then
      raise exception '20261252: % w nieznanej wersji (md5 %): nic nie zmienione', r.sygnatura, md5(pg_get_functiondef(r.sygnatura::regprocedure));
    end if;
  end loop;
  for r in select * from (values
    ('public.public_athletes', 'f603fbbc00428498322672d19cb04098'),
    ('public.public_training_logs', '5cab35bb46c6da2be4d219cd2942f83b')
  ) as v(widok, skrot)
  loop
    if to_regclass(r.widok) is null then raise exception '20261252: brak widoku %; nic nie zmienione', r.widok; end if;
    if md5(pg_get_viewdef(r.widok::regclass)) is distinct from r.skrot and pg_get_viewdef(r.widok::regclass) not like '%kontakt_zablokowani_moje%' then
      raise exception '20261252: widok % w nieznanej wersji (md5 %): nic nie zmienione', r.widok, md5(pg_get_viewdef(r.widok::regclass));
    end if;
  end loop;
  for r in select * from (values
    ('follows', 'insert_follows'),
    ('follows', 'follows_select_relacja'),
    ('friendships', 'friendships_insert'),
    ('friendships', 'friendships_update'),
    ('friendships', 'friendships_read'),
    ('peer_messages', 'peer_msg_insert'),
    ('peer_messages', 'peer_msg_read'),
    ('peer_messages', 'peer_msg_update'),
    ('log_comments', 'insert_comments'),
    ('log_comments', 'log_comments_read_relacja'),
    ('duels', 'duels_insert'),
    ('duels', 'duels_update'),
    ('duels', 'duels_read'),
    ('notifications', 'notifications_insert_relacja')
  ) as v(tabela, polityka)
  loop
    if not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = r.tabela and p.policyname = r.polityka and p.permissive = 'PERMISSIVE') then
      raise exception '20261252: brak istniejącej polityki %.%: nic nie zmienione', r.tabela, r.polityka;
    end if;
  end loop;
end $$;

create temp table if not exists _wpisy_c3_komunikat (komunikat text) on commit drop;
truncate _wpisy_c3_komunikat;
insert into _wpisy_c3_komunikat values ('wpisy C3: blokada w obie strony na obserwowaniu, znajomościach, rozmowach znajomych, komentarzach, pojedynkach, profilu i powiadomieniach; wyjątek: para trener-zawodnik');

-- pomocnik wewnętrzny: konta zablokowane w którąkolwiek stronę względem p_ja BEZ pary trener-zawodnik (athletes.coach_id jednej strony = user_id drugiej): relacja zawodowa
-- nie jest przerywana przez blokadę. Bez EXECUTE dla przeglądarki (pytać o cudze blokady nie wolno).
create or replace function public.kontakt_zablokowani(p_ja uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(x.id), '{}'::uuid[])
    from (select b.zablokowany_id as id from public.blokady b where b.blokujacy_id = p_ja
          union
          select b.blokujacy_id from public.blokady b where b.zablokowany_id = p_ja) x
   where not exists (select 1 from public.athletes m join public.athletes o on o.id = x.id
                      where m.id = p_ja and ((m.coach_id is not null and m.coach_id = o.user_id) or (o.coach_id is not null and o.coach_id = m.user_id)))
$$;

-- to samo dla zalogowanego (z tokenu), do polityk RLS i widoków: puste dla anona i kont bez profilu; zapytanie liczy to RAZ ((select ...) = initplan), nie na wiersz.
create or replace function public.kontakt_zablokowani_moje()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select public.kontakt_zablokowani((select a.id from public.athletes a where a.user_id = (select auth.uid()) order by a.created_at limit 1))
$$;

-- czy właściciel treningu jest zablokowanym kontaktem zalogowanego; potrzebne polityce komentarzy (zalogowany nie czyta cudzych treningów).
create or replace function public.kontakt_log_zablokowany(p_log uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select l.athlete_id = any (public.kontakt_zablokowani_moje()) from public.training_logs l where l.id = p_log), false)
$$;

revoke all on function public.kontakt_zablokowani(uuid) from public, anon, authenticated;
revoke all on function public.kontakt_zablokowani_moje() from public, anon, authenticated;
revoke all on function public.kontakt_log_zablokowany(uuid) from public, anon, authenticated;
grant execute on function public.kontakt_zablokowani_moje() to authenticated;
grant execute on function public.kontakt_log_zablokowany(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.obserwujacy_liczba(p_athlete uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when exists (select 1 from public.athletes a
                            where a.id = p_athlete
                              and (a.is_public is true or a.user_id = (select auth.uid()) or a.coach_id = (select auth.uid()))
                              and not (a.id = any (((select public.kontakt_zablokowani_moje())::uuid[]))))   -- 20261252: profil osoby zablokowanej w którąkolwiek stronę (poza parą trener-zawodnik) nie istnieje
              then (select count(*)::integer from public.follows f where f.following_id = p_athlete and not (f.follower_id = any (((select public.kontakt_zablokowani_moje())::uuid[])))) end
$function$;

CREATE OR REPLACE FUNCTION public.powiadomienie_relacja(p_od uuid, p_do uuid, p_typ text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(
    p_od is not null and p_do is not null and p_od <> p_do
    and exists (select 1 from public.athletes ja where ja.id = p_od and ja.user_id = (select auth.uid()))
    and not (p_do = any (public.kontakt_zablokowani(p_od)))   -- 20261252: żadne powiadomienie (ani push) między zablokowanymi, poza parą trener-zawodnik
    and case p_typ
      when 'follow' then exists (select 1 from public.follows f where f.follower_id = p_od and f.following_id = p_do)
      when 'friend_request' then exists (select 1 from public.friendships z where (z.requester_id = p_od and z.addressee_id = p_do) or (z.requester_id = p_do and z.addressee_id = p_od))
      when 'friend_accepted' then exists (select 1 from public.friendships z where (z.requester_id = p_od and z.addressee_id = p_do) or (z.requester_id = p_do and z.addressee_id = p_od))
      when 'chat' then exists (select 1 from public.peer_messages m where m.from_id = p_od and m.to_id = p_do)
      when 'comment' then exists (select 1 from public.log_comments c join public.training_logs l on l.id = c.log_id where c.athlete_id = p_od and l.athlete_id = p_do)
      when 'duel' then exists (select 1 from public.duels d where (d.challenger_id = p_od and d.opponent_id = p_do) or (d.challenger_id = p_do and d.opponent_id = p_od))
      when 'athlete_message' then exists (select 1 from public.athletes ja join public.athletes t on t.user_id = ja.coach_id where ja.id = p_od and t.id = p_do)
      else false
    end, false)
$function$;

CREATE OR REPLACE FUNCTION public.uzytkownik_zablokuj(p_athlete_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ath uuid; n integer;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'BLOKADA_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  if p_athlete_id is null or p_athlete_id = v_ath then
    raise exception 'BLOKADA_SAMEGO_SIEBIE: nie można zablokować siebie';
  end if;
  if not exists (select 1 from public.athletes a where a.id = p_athlete_id) then
    raise exception 'BLOKADA_NIE_ISTNIEJE: nie ma takiego konta';
  end if;
  insert into public.blokady (blokujacy_id, zablokowany_id) values (v_ath, p_athlete_id) on conflict do nothing;
  get diagnostics n = row_count;
  /* 20261252: blokada kasuje obserwowanie i znajomości (także oczekujące prośby) w obie strony; odblokowanie ich nie przywraca; para trener-zawodnik zostaje nietknięta */
  if p_athlete_id = any (public.kontakt_zablokowani(v_ath)) then
    delete from public.follows f where (f.follower_id = v_ath and f.following_id = p_athlete_id) or (f.follower_id = p_athlete_id and f.following_id = v_ath);
    delete from public.friendships z where (z.requester_id = v_ath and z.addressee_id = p_athlete_id) or (z.requester_id = p_athlete_id and z.addressee_id = v_ath);
  end if;
  return n > 0;
end $function$;

CREATE OR REPLACE FUNCTION public.spolecznosc_brawa_powiadom(p_komu uuid, p_klucz text, p_nowe boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ile int;
  v_pierwsze text;
  v_drugie text;
  v_ost uuid;
  v_opis jsonb;
  v_km numeric;
  v_kto text;
  v_co text;
  v_tresc text;
  v_zab uuid[];
begin
  if p_komu is null or p_klucz is null then return; end if;
  v_zab := public.spolecznosc_zablokowani(p_komu);   -- 20261252: brawa kont zablokowanych w którąkolwiek stronę nie liczą się w powiadomieniu (jak na tablicy)
  select count(*) into v_ile from public.spolecznosc_brawa b where b.komu = p_komu and b.klucz = p_klucz and not (b.kto = any (v_zab));
  if v_ile = 0 then
    delete from public.notifications n where n.athlete_id = p_komu and n.type = 'brawa' and n.klucz = p_klucz;
    return;
  end if;
  select (array_agg(public.spolecznosc_imie(a.full_name) order by b.utworzono desc, b.id desc))[1],
         (array_agg(public.spolecznosc_imie(a.full_name) order by b.utworzono desc, b.id desc))[2],
         (array_agg(b.kto order by b.utworzono desc, b.id desc))[1]
    into v_pierwsze, v_drugie, v_ost
    from public.spolecznosc_brawa b
    join public.athletes a on a.id = b.kto
   where b.komu = p_komu and b.klucz = p_klucz and not (b.kto = any (v_zab));
  v_kto := case when v_ile = 1 or v_drugie is null then coalesce(v_pierwsze, 'Ktoś')
                when v_ile = 2 then v_pierwsze || ' i ' || v_drugie
                else v_pierwsze || ' i ' || (v_ile - 1)::text || ' ' ||
                     case when (v_ile - 1) % 10 between 2 and 4 and (v_ile - 1) % 100 not between 12 and 14 then 'inne osoby' else 'innych osób' end
           end;
  select z.opis into v_opis from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  v_km := case when coalesce(v_opis->>'km', '') ~ '^[0-9]+(\.[0-9]+)?$' then (v_opis->>'km')::numeric end;
  v_co := case v_opis->>'rodzaj'
            when 'trening' then 'Twój trening: ' || coalesce(nullif(btrim(v_opis->>'typ'), ''), 'bieg')
                                || case when v_km > 0 then ' ' || regexp_replace(replace(to_char(round(v_km, 1), 'FM99990.0'), '.', ','), ',0$', '') || ' km' else '' end
            when 'zapis' then 'zapis na ' || coalesce(nullif(btrim(v_opis->>'bieg'), ''), 'bieg')
            when 'ukonczenie' then 'ukończenie: ' || coalesce(nullif(btrim(v_opis->>'bieg'), ''), 'bieg')
            when 'odznaki' then case when coalesce((v_opis->>'ile')::int, 1) > 1 then 'Twoje nowe odznaki' else 'Twoją nową odznakę' end
            else 'Twój wpis'
          end;
  v_tresc := left(v_kto || ' — brawa za ' || v_co, 300);
  if p_nowe then
    insert into public.notifications (athlete_id, from_athlete_id, type, message, read, klucz)
    values (p_komu, v_ost, 'brawa', v_tresc, false, p_klucz)
    on conflict (athlete_id, klucz) where type = 'brawa'
    do update set message = excluded.message, from_athlete_id = excluded.from_athlete_id, read = false, created_at = now();
  else
    update public.notifications n set message = v_tresc, from_athlete_id = v_ost
     where n.athlete_id = p_komu and n.type = 'brawa' and n.klucz = p_klucz;
  end if;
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
           'id', s.id, 'klucz', 'p:' || s.id::text, 'tresc', s.tresc, 'zdjecie_sciezka', null::text, 'kiedy', s.created_at,
           'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and not (b.kto = any (v_zab))),
           'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = 'p:' || s.id::text and b.kto = v_ja),
           'ja', v_wlasne, 'ukryty', s.ukryty_at is not null,
           'brawo_mozliwe', (not v_wlasne and v_publiczny and s.ukryty_at is null and s.created_at > v_od and s.created_at <= now())
         ) order by s.created_at desc, s.id desc)
    into v_lista
    from (select w.id, w.tresc, w.created_at, w.ukryty_at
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

create or replace view public.public_athletes as
 SELECT id,
    full_name,
    avatar_url,
    goal,
    race_goals,
    pb_marathon,
    pb_half,
    pb_10k,
    pb_5k,
    target_date,
    pb_marathon_year,
    pb_half_year,
    pb_10k_year,
    pb_5k_year,
    created_at,
    city,
    hr_public,
    okladka_scena
   FROM athletes
  WHERE (is_public = true) AND NOT (id = ANY ((SELECT public.kontakt_zablokowani_moje())::uuid[]));

create or replace view public.public_training_logs as
 SELECT id,
    athlete_id,
    training_id,
    training_type,
    distance_km,
    duration,
    pace,
    logged_at,
    elevation_gain,
    strava_link,
    external_id,
    source
   FROM training_logs
  WHERE (athlete_id IN ( SELECT athletes.id
           FROM athletes
          WHERE (athletes.is_public = true))) AND NOT (athlete_id = ANY ((SELECT public.kontakt_zablokowani_moje())::uuid[]));

drop policy if exists blok_follows_insert on public.follows;
create policy blok_follows_insert on public.follows as restrictive for insert to authenticated
  with check (not (follower_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or following_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_follows_select on public.follows;
create policy blok_follows_select on public.follows as restrictive for select to authenticated
  using (not (follower_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or following_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_friendships_insert on public.friendships;
create policy blok_friendships_insert on public.friendships as restrictive for insert to authenticated
  with check (not (requester_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or addressee_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_friendships_update on public.friendships;
create policy blok_friendships_update on public.friendships as restrictive for update to authenticated
  using (not (requester_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or addressee_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))))
  with check (not (requester_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or addressee_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_friendships_select on public.friendships;
create policy blok_friendships_select on public.friendships as restrictive for select to authenticated
  using (not (requester_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or addressee_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_peer_messages_insert on public.peer_messages;
create policy blok_peer_messages_insert on public.peer_messages as restrictive for insert to authenticated
  with check (not (from_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or to_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_peer_messages_select on public.peer_messages;
create policy blok_peer_messages_select on public.peer_messages as restrictive for select to authenticated
  using (not (from_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or to_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_peer_messages_update on public.peer_messages;
create policy blok_peer_messages_update on public.peer_messages as restrictive for update to authenticated
  using (not (from_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or to_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))))
  with check (not (from_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or to_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_log_comments_insert on public.log_comments;
create policy blok_log_comments_insert on public.log_comments as restrictive for insert to authenticated
  with check (not public.kontakt_log_zablokowany(log_id));

drop policy if exists blok_log_comments_select on public.log_comments;
create policy blok_log_comments_select on public.log_comments as restrictive for select to authenticated
  using (not (athlete_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_duels_insert on public.duels;
create policy blok_duels_insert on public.duels as restrictive for insert to authenticated
  with check (not (challenger_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or opponent_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_duels_update on public.duels;
create policy blok_duels_update on public.duels as restrictive for update to authenticated
  using (not (challenger_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or opponent_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))))
  with check (not (challenger_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or opponent_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

drop policy if exists blok_duels_select on public.duels;
create policy blok_duels_select on public.duels as restrictive for select to authenticated
  using (not (challenger_id = any (((select public.kontakt_zablokowani_moje())::uuid[])) or opponent_id = any (((select public.kontakt_zablokowani_moje())::uuid[]))));

do $$
declare f text; r record; n integer;
begin
  foreach f in array array['public.kontakt_zablokowani(uuid)', 'public.kontakt_zablokowani_moje()', 'public.kontakt_log_zablokowany(uuid)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy C3: anon wykonuje %', f; end if;
    if not (select p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[])) from pg_proc p where p.oid = f::regprocedure) then
      raise exception 'wpisy C3: % bez security definer albo search_path', f;
    end if;
  end loop;
  if has_function_privilege('authenticated', 'public.kontakt_zablokowani(uuid)', 'EXECUTE') then raise exception 'wpisy C3: pomocnik wewnętrzny dostępny dla przeglądarki'; end if;
  foreach f in array array['public.kontakt_zablokowani_moje()', 'public.kontakt_log_zablokowany(uuid)'] loop
    if not has_function_privilege('authenticated', f, 'EXECUTE') then raise exception 'wpisy C3: zalogowany nie wykonuje %', f; end if;
  end loop;
  foreach f in array array['public.obserwujacy_liczba(uuid)', 'public.powiadomienie_relacja(uuid,uuid,text)', 'public.uzytkownik_zablokuj(uuid)', 'public.spolecznosc_brawa_powiadom(uuid,text,boolean)', 'public.wpisy_osoby(uuid,integer,timestamptz)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy C3: anon wykonuje %', f; end if;
    if not (select p.prosecdef from pg_proc p where p.oid = f::regprocedure) then raise exception 'wpisy C3: % straciła security definer', f; end if;
  end loop;
  foreach f in array array['public.public_athletes', 'public.public_training_logs'] loop
    if has_table_privilege('anon', f, 'SELECT') then raise exception 'wpisy C3: anon czyta widok %', f; end if;
    if not has_table_privilege('authenticated', f, 'SELECT') then raise exception 'wpisy C3: zalogowany nie czyta widoku %', f; end if;
    if exists (select 1 from pg_class c where c.oid = f::regclass and 'security_invoker=on' = any (coalesce(c.reloptions, array[]::text[]))) then raise exception 'wpisy C3: widok % zmienił tryb uprawnień', f; end if;
  end loop;
  select count(*) into n from pg_policies p where p.schemaname = 'public' and p.policyname like 'blok\_%' and p.permissive = 'RESTRICTIVE' and p.roles = array['authenticated']::name[];
  if n <> 13 then raise exception 'wpisy C3: oczekiwano 13 polityk restrykcyjnych, jest %', n; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c3_komunikat;
commit;
