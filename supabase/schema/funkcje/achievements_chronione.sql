CREATE OR REPLACE FUNCTION public.achievements_chronione()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.badge_id like 'bieg-%' or new.badge_id in ('akcja-sponsor', 'pierwsza_z_pierwszych', 'pionier_biegamy') then return null; end if;
  return new;
end $function$
