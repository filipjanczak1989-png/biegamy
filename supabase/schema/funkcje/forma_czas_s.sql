CREATE OR REPLACE FUNCTION public.forma_czas_s(p_czas text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when p_czas !~ '^[0-9]+:[0-9]{2}(:[0-9]{2})?$' then null
    when length(p_czas) - length(replace(p_czas, ':', '')) = 2
      then split_part(p_czas, ':', 1)::bigint * 3600 + split_part(p_czas, ':', 2)::bigint * 60 + split_part(p_czas, ':', 3)::bigint
    else split_part(p_czas, ':', 1)::bigint * 60 + split_part(p_czas, ':', 2)::bigint
  end
$function$
