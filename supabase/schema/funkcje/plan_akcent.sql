CREATE OR REPLACE FUNCTION public.plan_akcent(p_typ text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'pg_catalog'
AS $function$
  -- Wzorzec tekstowy, celowo NIE lista w nawiasach: tools/sprawdz-run-types.py bierze każdą taką listę z nazwami typów za pełną listę typów
  -- biegu, a to jest tylko jej podzbiór (mocne treningi). Zgodność z wagami wysiłku pilnuje tests/blizna-448.
  select coalesce(lower(btrim(p_typ)) ~ '^(długi|tempo|progresja|interwały|start|wyścig)$', false);
$function$
