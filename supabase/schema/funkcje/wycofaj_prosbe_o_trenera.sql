CREATE OR REPLACE FUNCTION public.wycofaj_prosbe_o_trenera()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Zaloguj się' using errcode = '42501'; end if;
  update public.prosby_trenera p set status = 'wycofana', rozpatrzono = now()
   where p.status = 'oczekuje' and p.athlete_id = (select a.id from public.athletes a where a.user_id = auth.uid());
  get diagnostics n = row_count;
  return n;
end $function$
