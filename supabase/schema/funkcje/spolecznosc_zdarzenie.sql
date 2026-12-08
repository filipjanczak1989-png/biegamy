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
end $function$
