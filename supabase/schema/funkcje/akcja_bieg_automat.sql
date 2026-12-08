CREATE OR REPLACE FUNCTION public.akcja_bieg_automat()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r record; n integer := 0; v jsonb;
begin
  for r in select u.id, u.wynik_log_id, u.wynik_dystans_km, u.ukonczony_at from public.akcja_bieg_uczestnicy u join public.akcja_biegi b on b.id = u.bieg_id
            where b.status = 'otwarty' and (public.akcja_bieg_faza(b) in ('trwa', 'wyniki') or (b.koniec_at is not null and now() >= b.koniec_at and now() < b.koniec_at + interval '24 hours' and u.ukonczony_at is null)) and u.rodzaj = 'ja' and u.wycofany_at is null and (u.ukonczony_at is null or (not u.wynik_wskazany and u.zaliczony_przez is null and u.weryfikacja is distinct from 'zatwierdzony')) loop
    v := public.akcja_bieg_wynik_z_treningu(r.id, null); if (v->>'ok')::boolean and (v->>'log_id')::uuid is distinct from r.wynik_log_id then n := n + 1; begin perform public.akcja_bieg_najlepszy_powiadom(r.id, r.wynik_log_id, r.wynik_dystans_km, r.ukonczony_at is not null); exception when others then raise warning 'akcja_bieg_automat: powiadomienie %: %', r.id, sqlerrm; end; end if;
  end loop;
  return n;
end $function$
