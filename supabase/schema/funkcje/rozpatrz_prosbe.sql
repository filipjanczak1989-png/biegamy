CREATE OR REPLACE FUNCTION public.rozpatrz_prosbe(p_id uuid, p_przyjmij boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r public.prosby_trenera;
begin
  if auth.uid() is null or not exists (select 1 from public.coaches c where c.id = auth.uid()) then raise exception 'Prośby rozpatruje tylko trener' using errcode = '42501'; end if;
  if p_przyjmij is null then raise exception 'Brak decyzji (przyjmij albo odrzuć)' using errcode = '22004'; end if;
  select * into r from public.prosby_trenera p where p.id = p_id for update;
  if not found or r.coach_id is distinct from auth.uid() then raise exception 'Nie ma takiej prośby' using errcode = 'P0002'; end if;
  if r.status <> 'oczekuje' then raise exception 'Prośba jest już rozpatrzona (%)', r.status using errcode = '55000'; end if;
  if p_przyjmij then
    update public.athletes set coach_id = r.coach_id where id = r.athlete_id;
    update public.prosby_trenera set status = 'przyjeta', rozpatrzono = now() where id = r.id;
    return 'przyjeta';
  end if;
  update public.prosby_trenera set status = 'odrzucona', rozpatrzono = now() where id = r.id;
  return 'odrzucona';
end $function$
