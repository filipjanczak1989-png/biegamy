CREATE OR REPLACE FUNCTION public.akcja_bieg_do_sprawdzenia(u akcja_bieg_uczestnicy)
 RETURNS text[]
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when u.ukonczony_at is null or u.wycofany_at is not null then '{}'::text[] else array_remove(array[
      case when u.rodzaj = 'ja' and u.wynik_s > 0 and k.km > 0 and u.wynik_s < k.km * 180 then 'tempo szybsze niż 3:00/km'
           when u.rodzaj = 'ja' and u.wynik_s > 0 and k.km > 0 and u.wynik_s > k.km * 2160 then 'tempo wolniejsze niż 36:00/km' end,
      case when u.rodzaj = 'ja' and k.v6 and k.km > 42.2 then 'trening dłuższy niż maraton' when u.rodzaj = 'ja' and k.v6 then null when u.rodzaj = 'ja' and k.v5 and k.km > 2 * coalesce(u.wynik_dystans_km, u.dystans_km) + 0.49 then 'trening dłuższy niż ' || replace(to_char(2 * coalesce(u.wynik_dystans_km, u.dystans_km) + 0.49, 'FM99990.00'), '.', ',') || ' km: bez czasu w rankingu' when u.rodzaj = 'ja' and not k.v5 and k.km > 2 * coalesce(u.wynik_dystans_km, u.dystans_km) then 'trening ponad 2 razy dłuższy niż dystans biegu' end,
      case when u.rodzaj = 'dziecko' and u.dystans_wlasny_km > 21 then 'dziecko: ponad 21 km' end, case when public.akcja_bieg_po_usunieciu(u) then 'wynik po usunięciu' end], null) end
    from (select public.akcja_bieg_km_wyniku(u) as km, public.akcja_bieg_wersja_od((select b.regulamin_wersja from public.akcja_biegi b where b.id = u.bieg_id), 5) as v5, public.akcja_bieg_wersja_od((select b.regulamin_wersja from public.akcja_biegi b where b.id = u.bieg_id), 6) as v6) k;
$function$
