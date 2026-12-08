CREATE OR REPLACE FUNCTION public.akcja_bieg_odznaka(p_uczestnik uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy; b public.akcja_biegi; v_id text; v_n integer;
begin
  select * into u from public.akcja_bieg_uczestnicy where id = p_uczestnik;
  if not found or u.ukonczony_at is null then return; end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  v_id := 'bieg-' || b.slug || case when u.rodzaj = 'dziecko' then '-dziecko-' || u.numer else '' end;
  insert into public.achievements (athlete_id, badge_id) select u.konto_id, v_id
    where not exists (select 1 from public.achievements a where a.athlete_id = u.konto_id and a.badge_id = v_id);
  get diagnostics v_n = row_count;
  if v_n > 0 then
    insert into public.notifications (athlete_id, type, from_athlete_id, message, read, created_at)
      values (u.konto_id, 'badge', null, case when u.rodzaj = 'dziecko' then 'Odznaka dla ' || u.imie || ': ' || b.nazwa || ' 🏅' else 'Zdobyłeś odznakę: ' || b.nazwa || ' 🏅' end, false, now());
  end if;
end $function$
