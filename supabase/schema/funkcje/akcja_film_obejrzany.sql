CREATE OR REPLACE FUNCTION public.akcja_film_obejrzany(p_slug text, p_film text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- Tylko własne konto, tylko po starcie. Drugi zapis tego samego filmu niczego nie zmienia (pierwsze obejrzenie zostaje).
  if auth.uid() is null then raise exception 'akcja_film_obejrzany: brak sesji' using errcode = '42501'; end if;
  if p_film is null or p_film !~ '^[a-z0-9][a-z0-9-]{0,39}$' then raise exception 'akcja_film_obejrzany: zły film' using errcode = '22023'; end if;
  if not exists (select 1 from public.akcje where slug = p_slug and wystartowala_at is not null) then return false; end if;
  insert into public.akcja_filmy_obejrzane (user_id, akcja_slug, film, obejrzano) values (auth.uid(), p_slug, p_film, clock_timestamp())
    on conflict (user_id, akcja_slug, film) do update set obejrzano = excluded.obejrzano
    where public.akcja_filmy_obejrzane.obejrzano < (select a.wystartowala_at from public.akcje a where a.slug = p_slug and a.testowa);
  return true;
end $function$
