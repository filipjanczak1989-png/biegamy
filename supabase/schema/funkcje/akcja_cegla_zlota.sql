CREATE OR REPLACE FUNCTION public.akcja_cegla_zlota(p_id uuid, p_zlota boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- Przełącznik w panelu przy wpisie w murze. Tylko trener; nic poza flagą zlota.
  if not public.auth_is_coach() then raise exception 'akcja_cegla_zlota: tylko trener' using errcode = '42501'; end if;
  if p_zlota is null then raise exception 'akcja_cegla_zlota: brak wartości' using errcode = '22004'; end if;
  update public.akcja_cegielki set zlota = p_zlota where id = p_id;
  return found;
end $function$
