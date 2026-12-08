CREATE OR REPLACE FUNCTION public.akcja_bieg_przelicz(p_bieg uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r record; v jsonb; n integer := 0;
begin
  for r in select u.id, u.wynik_log_id from public.akcja_bieg_uczestnicy u
            where u.bieg_id = p_bieg and u.rodzaj = 'ja' and u.wycofany_at is null and u.ukonczony_at is not null and u.wynik_usuniety_at is null
              and not coalesce(u.wynik_wskazany, false) and u.zaliczony_przez is null and u.weryfikacja is distinct from 'zatwierdzony'
            order by u.numer loop
    v := public.akcja_bieg_wynik_z_treningu(r.id, null);
    if coalesce((v->>'ok')::boolean, false) and (v->>'log_id')::uuid is distinct from r.wynik_log_id then n := n + 1; end if;
  end loop;
  return n;
end $function$
