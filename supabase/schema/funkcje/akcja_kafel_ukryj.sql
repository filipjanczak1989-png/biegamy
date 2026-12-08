CREATE OR REPLACE FUNCTION public.akcja_kafel_ukryj(p_slug text, p_ukryj boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- Tylko własne konto. Zwraca stan po zmianie (true = kafel ukryty).
  if auth.uid() is null then raise exception 'akcja_kafel_ukryj: brak sesji' using errcode = '42501'; end if;
  if p_ukryj is null then raise exception 'akcja_kafel_ukryj: brak wartości' using errcode = '22004'; end if;
  if not exists (select 1 from public.akcje where slug = p_slug) then raise exception 'akcja_kafel_ukryj: nie ma takiej akcji' using errcode = '22023'; end if;
  if p_ukryj then
    insert into public.akcja_ukryte (user_id, akcja_slug) values (auth.uid(), p_slug) on conflict (user_id, akcja_slug) do nothing;
  else
    delete from public.akcja_ukryte where user_id = auth.uid() and akcja_slug = p_slug;
  end if;
  return p_ukryj;
end $function$
