CREATE OR REPLACE FUNCTION public.akcja_bieg_weryfikacja_od_nowa()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if new.wynik_log_id is null and old.wynik_log_id is not null and new.wynik_zamrozony is not null and new.wynik_s is not distinct from old.wynik_s and new.wynik_dystans_km is not distinct from old.wynik_dystans_km and new.zaliczony_przez is not distinct from old.zaliczony_przez then return new; end if; new.weryfikacja := null; new.weryfikacja_at := null; new.weryfikacja_przez := null;
  return new;
end $function$
