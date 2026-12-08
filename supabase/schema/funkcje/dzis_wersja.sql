CREATE OR REPLACE FUNCTION public.dzis_wersja()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case
    when coalesce((select u.wartosc from public.dzis_ustawienia u where u.klucz = 'nowe_wlaczone'), 'false') <> 'true' then 'stary'
    when coalesce((select u.wartosc from public.dzis_ustawienia u where u.klucz = 'nowe_dla_wszystkich'), 'false') = 'true' then 'nowy'
    when auth.uid() is not null and exists (select 1 from public.dzis_nowe_konta k where k.user_id = auth.uid()) then 'nowy'
    else 'stary' end
$function$
