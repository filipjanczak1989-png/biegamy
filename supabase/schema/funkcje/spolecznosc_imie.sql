CREATE OR REPLACE FUNCTION public.spolecznosc_imie(p_pelne text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO ''
AS $function$
  select case when position('@' in coalesce(p_pelne, '')) > 0
                or char_length(coalesce((regexp_split_to_array(regexp_replace(coalesce(p_pelne, ''), '^\s+|\s+$', '', 'g'), '\s+'))[1], '')) < 3
              then 'Ktoś z BiegaMy'
              else left((regexp_split_to_array(regexp_replace(p_pelne, '^\s+|\s+$', '', 'g'), '\s+'))[1], 30) end
$function$
