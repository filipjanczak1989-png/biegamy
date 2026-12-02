-- 20261247_spolecznosc_brawa_powiadomienia.sql — brawa: powiadomienie w dzwonku i lista osób (decyzje Filipa 2.12.2026 17:46).
--
-- Dzwonek: JEDEN wpis na zdarzenie (trening, odznaki, zapis i ukończenie biegu), nie na brawo. Pierwsze brawo zakłada wpis (INSERT do notifications,
--   więc istniejący wyzwalacz notifications_send_push wysyła JEDEN push); kolejne brawa tylko go aktualizują (treść, nieprzeczytany, na górę;
--   UPDATE pusha nie wysyła). Cofnięcie przelicza treść bez tej osoby; przy zerze braw wpis znika. Treść widzi tylko autor zdarzenia, więc są w niej
--   też imiona osób z profilem prywatnym („Ola i 2 inne osoby — brawa za Twój trening: Wybieganie 8,2 km”). Ciszę nocną (22:00–7:00) trzyma
--   funkcja send-push: nocny push za brawa przepada, wpis w dzwonku zostaje.
-- notifications.klucz — klucz zdarzenia tablicy (ten sam co w spolecznosc_brawa), tylko dla type = 'brawa'; unikalny na konto i klucz.
-- spolecznosc_brawa_powiadom(komu, klucz, nowe) — przelicza wpis; bez EXECUTE dla przeglądarki. Woła ją spolecznosc_brawo w osobnym bloku:
--   błąd powiadomienia nie blokuje brawa.
-- spolecznosc_brawa_osoby(klucz) — lista osób: tylko dla zdarzenia, które jest dziś na tablicy (profil publiczny autora, do 7 dni; ta sama
--   reguła co tablica i brawa), tylko zalogowani. Osoby z profilem publicznym widzi każdy; osobę z profilem PRYWATNYM widzi z imienia tylko autor
--   (bez zdjęcia i linku), inni dostają ją w liczbie „ukrytych” (decyzja Filipa: bez zmiany prywatności z 1.12). Pytający widzi siebie.
-- Test po skutku (wycofana transakcja): tools/spolecznosc-brawa-test.sh (przed wdrożeniem z SBR_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261247_spolecznosc_brawa_powiadomienia.sql"
-- Wycofanie: 20261247_WYCOFANIE_spolecznosc_brawa_powiadomienia.sql.

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_brawo(text)') is null or to_regprocedure('public.spolecznosc_zdarzenie(text)') is null or to_regclass('public.spolecznosc_brawa') is null
     or to_regclass('public.notifications') is null or to_regprocedure('public.spolecznosc_imie(text)') is null then
    raise exception '20261247: brak tabeli braw, dzwonka albo funkcji braw; nic nie zmienione';
  end if;
  if md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)) not in ('8491e04cba0bfa4a967de127918c1bd1', 'd83f1ae385cedcaec7637d6ad0ab8b41') then
    raise exception '20261247: spolecznosc_brawo() w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure));
  end if;
end $$;

create temp table if not exists _brawa_pow_komunikat (komunikat text) on commit drop;
truncate _brawa_pow_komunikat;
insert into _brawa_pow_komunikat
select case when md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)) = '8491e04cba0bfa4a967de127918c1bd1' then 'brawa: powiadomienie zbiorcze w dzwonku i lista osób' else 'brawa: już w tej wersji, funkcje podmienione na ten sam tekst' end;

alter table public.notifications add column if not exists klucz text;
comment on column public.notifications.klucz is 'Klucz zdarzenia tablicy Społeczności dla powiadomień type = brawa (20261247): jeden wpis na zdarzenie.';
create unique index if not exists notifications_brawa_klucz on public.notifications (athlete_id, klucz) where type = 'brawa';

create or replace function public.spolecznosc_brawa_powiadom(p_komu uuid, p_klucz text, p_nowe boolean)
returns void
language plpgsql volatile security definer
set search_path = ''
as $fn$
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
end $fn$;
comment on function public.spolecznosc_brawa_powiadom(uuid, text, boolean) is 'Społeczność (20261247): jeden wpis w dzwonku na zdarzenie z brawami; INSERT tylko przy pierwszym brawie (push), potem UPDATE; zero braw = brak wpisu.';
revoke all on function public.spolecznosc_brawa_powiadom(uuid, text, boolean) from public, anon, authenticated;

create or replace function public.spolecznosc_brawa_osoby(p_klucz text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $fn$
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
end $fn$;
comment on function public.spolecznosc_brawa_osoby(text) is 'Społeczność (20261247): kto dał brawa zdarzeniu z tablicy; profil publiczny widzi każdy zalogowany, prywatny tylko autor (inni: liczba ukrytych).';
revoke all on function public.spolecznosc_brawa_osoby(text) from public, anon;
grant execute on function public.spolecznosc_brawa_osoby(text) to authenticated;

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
end $function$
;

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)) is distinct from 'd83f1ae385cedcaec7637d6ad0ab8b41' then
    raise exception 'spolecznosc_brawo(): po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.spolecznosc_brawo(text)'::regprocedure)); end if;
  if has_function_privilege('authenticated', 'public.spolecznosc_brawa_powiadom(uuid, text, boolean)', 'EXECUTE') or has_function_privilege('anon', 'public.spolecznosc_brawa_powiadom(uuid, text, boolean)', 'EXECUTE') then
    raise exception 'spolecznosc_brawa_powiadom(): przeglądarka może wykonać'; end if;
  if has_function_privilege('anon', 'public.spolecznosc_brawa_osoby(text)', 'EXECUTE') then raise exception 'spolecznosc_brawa_osoby(): anon może wykonać'; end if;
  if not has_function_privilege('authenticated', 'public.spolecznosc_brawa_osoby(text)', 'EXECUTE') then raise exception 'spolecznosc_brawa_osoby(): zalogowany nie może wykonać'; end if;
  if has_function_privilege('anon', 'public.spolecznosc_brawo(text)', 'EXECUTE') or not has_function_privilege('authenticated', 'public.spolecznosc_brawo(text)', 'EXECUTE') then raise exception 'spolecznosc_brawo(): uprawnienia zmienione'; end if;
  if to_regclass('public.notifications_brawa_klucz') is null then raise exception 'brak indeksu notifications_brawa_klucz'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _brawa_pow_komunikat;
commit;
