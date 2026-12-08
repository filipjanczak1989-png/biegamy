CREATE OR REPLACE FUNCTION public.akcja_bieg_zamrozony_wyczysc()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if (new.wynik_log_id is not null and new.wynik_log_id is distinct from old.wynik_log_id) or new.zaliczony_przez is not null or new.ukonczony_at is null then
    new.wynik_zamrozony := null;
  end if;
  return new;
end $function$
