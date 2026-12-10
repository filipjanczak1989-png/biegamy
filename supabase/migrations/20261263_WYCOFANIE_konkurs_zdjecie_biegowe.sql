-- 20261263_WYCOFANIE_konkurs_zdjecie_biegowe.sql — wycofanie konkursu zdjęcia biegowego: przywraca 6 funkcji sprzed 20261263 (dokładnie, kontrola skrótu md5), kasuje funkcje konkurs_*,
-- tabele konkursy i konkurs_zgloszenia oraz zawęża CHECK dziennika moderacji. ODMAWIA (nic nie zmienia), gdy są zgłoszenia albo wpisy dziennika rodzaju „konkurs”: to dane do świadomej decyzji.
-- Odznak konkurs-zdjecie-2026 nie rusza (jak akcja-sponsor). Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-konkurs/supabase/migrations/20261263_WYCOFANIE_konkurs_zdjecie_biegowe.sql" ; echo "kod: $?"

begin;

do $$
begin
  if to_regclass('public.konkurs_zgloszenia') is not null and exists (select 1 from public.konkurs_zgloszenia) then
    raise exception 'wycofanie 20261263: w tabeli konkurs_zgloszenia są zgłoszenia; usuń je świadomie najpierw (nic nie zmienione)';
  end if;
  if exists (select 1 from public.moderacja_dziennik where rodzaj = 'konkurs') then
    raise exception 'wycofanie 20261263: w moderacja_dziennik są wpisy rodzaju konkurs; rozstrzygnij je świadomie najpierw (nic nie zmienione)';
  end if;
end $$;

-- funkcje sprzed 20261263 (wołające konkurs_* najpierw)
CREATE OR REPLACE FUNCTION public.wpis_zdjecie_zdejmij(p_wpis_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_sciezka text; v_jest boolean;
begin
  select true, w.zdjecie_sciezka into v_jest, v_sciezka from public.wpisy w where w.id = p_wpis_id for update;
  if v_jest is null then
    raise exception 'WPIS_NIE_ISTNIEJE: nie ma wpisu o tym id';
  end if;
  if v_sciezka is null then
    raise exception 'WPIS_BEZ_ZDJECIA: ten wpis nie ma zdjęcia do zdjęcia';
  end if;
  update public.wpisy
     set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now()
   where id = p_wpis_id;
  return jsonb_build_object('wpis_id', p_wpis_id, 'zdjecie_zdjete', true, 'plik_w_kolejce', exists (
    select 1 from public.pliki_do_usuniecia q where q.kubelek = 'wpisy-zdjecia' and q.sciezka = v_sciezka));
end $function$;

CREATE OR REPLACE FUNCTION public.wpis_usun(p_wpis_id uuid, p_powod text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ja uuid; v_autor uuid; v_zdj text; v_powod text;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'WPIS_USUN_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select w.athlete_id, w.zdjecie_sciezka into v_autor, v_zdj from public.wpisy w where w.id = p_wpis_id for update;
  if v_autor is null or (v_autor <> v_ja and not public.wpisy_moderator_dla(auth.uid())) then
    raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';
  end if;
  if v_autor <> v_ja then
    v_powod := nullif(btrim(p_powod), '');
    if char_length(v_powod) > 200 then
      raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
    end if;
  end if;
  delete from public.spolecznosc_brawa b where b.klucz = 'p:' || p_wpis_id::text;
  delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || p_wpis_id::text;
  delete from public.wpisy w where w.id = p_wpis_id;
  if v_autor = v_ja then
    return jsonb_build_object('ok', true, 'zdjecie_sciezka', v_zdj);
  end if;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, bylo_zdjecie, powod)
  values (v_ja, 'wpis', p_wpis_id, p_wpis_id, v_zdj is not null, v_powod);
  return jsonb_build_object('ok', true, 'moderacja', true, 'zdjecie_w_kolejce', v_zdj is not null);
end $function$;

CREATE OR REPLACE FUNCTION public.wpis_zdjecie_widoczne(p_nazwa text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.wpisy w
     where w.zdjecie_sciezka = p_nazwa and w.zdjecie_status = 'zatwierdzone' and auth.uid() is not null
       and public.wpis_widoczny_autor(w.id, (select a.id from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1)) is not null)
$function$;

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
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz and not (b.kto = any (public.spolecznosc_zablokowani(v_ja)))));
end $function$;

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
  v_ja uuid;
  v_zab uuid[];
begin
  if p_klucz is null or p_klucz !~ '^([tzup]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|o:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:[0-9]{4}-[0-9]{2}-[0-9]{2})$' then
    return;
  end if;
  /* 20261251: blokada w obie strony: zdarzenia zablokowanego (i blokującego) nie ma dla pytającego, więc nie da się mu dać braw ani zobaczyć listy braw */
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  v_zab := public.spolecznosc_zablokowani(v_ja);
  v_id := substr(p_klucz, 3, 36)::uuid;
  if v_rodzaj = 't' then
    return query
    select l.athlete_id, l.logged_at,
           jsonb_build_object('rodzaj', 'trening', 'typ', left(btrim(l.training_type), 40), 'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end)
      from public.training_logs l
      join public.athletes a on a.id = l.athlete_id
     where l.id = v_id and a.is_public is true and not (l.athlete_id = any (v_zab))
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
     where u.id = v_id and a.is_public is true and not (u.konto_id = any (v_zab))
       and u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end > v_od
       and case when v_rodzaj = 'z' then u.utworzono else u.ukonczony_at end <= now();
  elsif v_rodzaj = 'p' then
    return query
    select w.athlete_id, w.created_at, jsonb_build_object('rodzaj', 'wpis', 'tresc', left(w.tresc, 280))
      from public.wpisy w
      join public.athletes a on a.id = w.athlete_id
     where w.id = v_id and a.is_public is true and w.ukryty_at is null and not (w.athlete_id = any (v_zab))
       and w.created_at > v_od and w.created_at <= now();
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
     where ac.athlete_id = v_id and a.is_public is true and not (ac.athlete_id = any (v_zab))
       and ac.earned_at > v_od and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
       and ac.badge_id not like 'bieg-%'
       and (ac.earned_at at time zone 'Europe/Warsaw')::date = v_dzien
     group by ac.athlete_id;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.achievements_chronione()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.badge_id like 'bieg-%' or new.badge_id in ('akcja-sponsor', 'pierwsza_z_pierwszych', 'pionier_biegamy') then return null; end if;
  return new;
end $function$;

drop function if exists public.konkurs_wybierz(uuid, text);
drop function if exists public.konkurs_wynik(text);
drop function if exists public.konkurs_lista(text);
drop function if exists public.konkurs_zglos(uuid, boolean, text);
drop function if exists public.konkurs_zdejmij_zgloszenie(uuid, boolean);
drop function if exists public.konkurs_glosy(text);
drop function if exists public.konkurs_wpis_otwarty(uuid);
drop table if exists public.konkurs_zgloszenia;
drop table if exists public.konkursy;

alter table public.moderacja_dziennik drop constraint if exists moderacja_dziennik_rodzaj_check;
alter table public.moderacja_dziennik add constraint moderacja_dziennik_rodzaj_check check (rodzaj = any (array['wpis'::text, 'komentarz'::text]));

do $$
declare r record;
begin
  for r in select * from (values
    ('public.achievements_chronione()', '4fd5e01961b316b5272e07c606d420dd'),
    ('public.spolecznosc_zdarzenie(text)', '125b7bbe91823764893e26c147348dd9'),
    ('public.spolecznosc_brawo(text)', '8f84420ff069a2a22862f49942ccc50f'),
    ('public.wpis_zdjecie_widoczne(text)', 'd05f176fa9dc60b1ee043d79941990bf'),
    ('public.wpis_usun(uuid,text)', 'c069ff29a7a4976fc3ed8998fd07d1ae'),
    ('public.wpis_zdjecie_zdejmij(uuid)', '07e1981d09740616d222d6c45cbfb104')
  ) as v(sygnatura, skrot)
  loop
    if md5(pg_get_functiondef(r.sygnatura::regprocedure)) is distinct from r.skrot then
      raise exception 'wycofanie 20261263: % nie wrócił do wersji sprzed migracji', r.sygnatura;
    end if;
  end loop;
  if to_regclass('public.konkursy') is not null or to_regclass('public.konkurs_zgloszenia') is not null
     or exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'konkurs\_%') then
    raise exception 'wycofanie 20261263: zostały obiekty konkursu';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
