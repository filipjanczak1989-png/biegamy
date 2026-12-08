CREATE OR REPLACE FUNCTION public.akcja_bieg_zgoda_z_zapisu()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if new.rodzaj = 'ja' and new.zgoda_email then
    insert into public.akcja_bieg_zgody (bieg_id, konto_id, zgoda_email) values (new.bieg_id, new.konto_id, true)
      on conflict (bieg_id, konto_id) do update set zgoda_email = true, zmieniono_at = now();
  end if;
  return new;
end $function$
