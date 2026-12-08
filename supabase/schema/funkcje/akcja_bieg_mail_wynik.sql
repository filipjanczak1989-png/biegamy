CREATE OR REPLACE FUNCTION public.akcja_bieg_mail_wynik(p_bieg_id uuid, p_konto_id uuid, p_proba integer, p_stan text, p_blad text DEFAULT NULL::text, p_teraz timestamp with time zone DEFAULT now())
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if p_stan is null or p_stan not in ('wyslany', 'blad', 'niepewny') then raise exception 'akcja_bieg_mail_wynik: nieznany stan %', p_stan using errcode = '22023'; end if;
  update public.akcja_bieg_maile
     set stan = p_stan, blad = case when p_stan = 'wyslany' then null else left(coalesce(p_blad, p_stan), 300) end, zmieniono_at = p_teraz
   where bieg_id = p_bieg_id and konto_id = p_konto_id and rodzaj = 'przypomnienie' and stan = 'wysylam' and proby = p_proba;
  return found;
end $function$
