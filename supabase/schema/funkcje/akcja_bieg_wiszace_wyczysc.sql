CREATE OR REPLACE FUNCTION public.akcja_bieg_wiszace_wyczysc()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r record; n integer := 0;
begin
  for r in select u.id from public.akcja_bieg_uczestnicy u
            where u.rodzaj = 'ja' and u.ukonczony_at is not null and u.wynik_log_id is null and u.zaliczony_przez is null and u.wynik_usuniety_at is null and u.wynik_zamrozony is null loop
    perform public.akcja_bieg_wynik_wyczysc(r.id);
    n := n + 1;
  end loop;
  return n;
end $function$
