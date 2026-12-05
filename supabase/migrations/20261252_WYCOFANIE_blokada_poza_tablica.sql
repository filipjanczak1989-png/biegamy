-- 20261252_WYCOFANIE_blokada_poza_tablica.sql — cofnięcie paczki C3 „Wpisy” (blokada poza tablicą).
-- Kasuje 13 polityk restrykcyjnych, przywraca poprzednie widoki public_athletes i public_training_logs oraz 5 funkcji (zrzut z bazy sprzed C3; po przywróceniu skrót md5 każdej musi
-- zgadzać się z zapisanym), kasuje pomocniki kontakt_*. Obserwowania i znajomości skasowane przez blokady w międzyczasie NIE wracają.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-wpisy-c3/supabase/migrations/20261252_WYCOFANIE_blokada_poza_tablica.sql" ; echo "kod: $?"

begin;

create temp table if not exists _wpisy_c3_wycofanie (komunikat text) on commit drop;
truncate _wpisy_c3_wycofanie;
insert into _wpisy_c3_wycofanie values ('wpisy C3 wycofane: polityki, widoki i funkcje jak przed C3; skasowane przez blokady obserwowania i znajomości nie wracają');

drop policy if exists blok_follows_insert on public.follows;
drop policy if exists blok_follows_select on public.follows;
drop policy if exists blok_friendships_insert on public.friendships;
drop policy if exists blok_friendships_update on public.friendships;
drop policy if exists blok_friendships_select on public.friendships;
drop policy if exists blok_peer_messages_insert on public.peer_messages;
drop policy if exists blok_peer_messages_select on public.peer_messages;
drop policy if exists blok_peer_messages_update on public.peer_messages;
drop policy if exists blok_log_comments_insert on public.log_comments;
drop policy if exists blok_log_comments_select on public.log_comments;
drop policy if exists blok_duels_insert on public.duels;
drop policy if exists blok_duels_update on public.duels;
drop policy if exists blok_duels_select on public.duels;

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
  WHERE (is_public = true);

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
          WHERE (athletes.is_public = true)));

CREATE OR REPLACE FUNCTION public.obserwujacy_liczba(p_athlete uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when exists (select 1 from public.athletes a
                            where a.id = p_athlete
                              and (a.is_public is true or a.user_id = (select auth.uid()) or a.coach_id = (select auth.uid())))
              then (select count(*)::integer from public.follows f where f.following_id = p_athlete) end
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
begin
  if p_komu is null or p_klucz is null then return; end if;
  select count(*) into v_ile from public.spolecznosc_brawa b where b.komu = p_komu and b.klucz = p_klucz;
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
   where b.komu = p_komu and b.klucz = p_klucz;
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
  v_ja uuid; v_zab uuid[]; v_cel_id uuid; v_publiczny boolean; v_coach uuid;
  v_wlasne boolean; v_trener boolean; v_lista jsonb; v_dalej timestamptz;
begin
  if v_uid is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = v_uid order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  select a.id, a.is_public is true, a.coach_id into v_cel_id, v_publiczny, v_coach from public.athletes a where a.id = p_athlete_id;
  v_wlasne := v_cel_id is not null and v_ja is not null and v_cel_id = v_ja;
  v_trener := v_cel_id is not null and v_coach is not null and v_coach = v_uid;
  if v_cel_id is null or (not v_wlasne and (v_cel_id = any (v_zab) or (not v_trener and not v_publiczny))) then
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

drop function if exists public.kontakt_log_zablokowany(uuid);
drop function if exists public.kontakt_zablokowani_moje();
drop function if exists public.kontakt_zablokowani(uuid);

do $$
declare r record;
begin
  for r in select * from (values
    ('public.obserwujacy_liczba(uuid)', '9a40a559aad51db84730780a83e6ece0'),
    ('public.powiadomienie_relacja(uuid,uuid,text)', '07d84297ec1d9ca2b8f3de22afd0e955'),
    ('public.uzytkownik_zablokuj(uuid)', '6fd20a995b6daf02b98c8f1142f0ad21'),
    ('public.spolecznosc_brawa_powiadom(uuid,text,boolean)', '1538283c228b9b07bf6c1fb8f110154e'),
    ('public.wpisy_osoby(uuid,integer,timestamptz)', 'a8d95992dc7f6674751391063d5adc3a')
  ) as v(sygnatura, skrot)
  loop
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot then raise exception 'wycofanie wpisy C3: % nie wróciła do poprzedniej treści', r.sygnatura; end if;
  end loop;
  for r in select * from (values
    ('public.public_athletes', 'f603fbbc00428498322672d19cb04098'),
    ('public.public_training_logs', '5cab35bb46c6da2be4d219cd2942f83b')
  ) as v(widok, skrot)
  loop
    if md5(pg_get_viewdef(r.widok::regclass)) is distinct from r.skrot then raise exception 'wycofanie wpisy C3: widok % nie wrócił do poprzedniej treści', r.widok; end if;
  end loop;
  if exists (select 1 from pg_policies p where p.schemaname = 'public' and p.policyname like 'blok\_%') then raise exception 'wycofanie wpisy C3: polityka została'; end if;
  if exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('kontakt_zablokowani', 'kontakt_zablokowani_moje', 'kontakt_log_zablokowany')) then
    raise exception 'wycofanie wpisy C3: pomocnik został';
  end if;
  if has_table_privilege('anon', 'public.public_athletes', 'SELECT') or not has_table_privilege('authenticated', 'public.public_athletes', 'SELECT') then
    raise exception 'wycofanie wpisy C3: uprawnienia widoków zmienione';
  end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _wpisy_c3_wycofanie;
commit;
