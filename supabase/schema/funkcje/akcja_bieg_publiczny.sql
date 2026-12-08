CREATE OR REPLACE FUNCTION public.akcja_bieg_publiczny(p_akcja_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare b public.akcja_biegi; v jsonb;
begin
  select * into b from public.akcja_biegi where akcja_slug = p_akcja_slug and status <> 'szkic' order by dzien_od desc, utworzono desc limit 1;
  if not found then return null; end if;
  v := coalesce(b.podsumowanie, public.akcja_bieg_liczby(b.id));
  return jsonb_build_object(
    'slug', b.slug, 'nazwa', b.nazwa, 'dzien_od', b.dzien_od, 'dzien_do', b.dzien_do, 'wynik_do', b.wynik_do, 'koniec_at', b.koniec_at,
    'dystanse_km', to_jsonb(b.dystanse_km), 'faza', public.akcja_bieg_faza(b), 'regulamin_wersja', b.regulamin_wersja, 'regulamin_od', b.regulamin_od,
    'wsparcie_kwoty_zl', to_jsonb(b.wsparcie_kwoty_zl), 'limit_dzieci', b.limit_dzieci,
    'zapisani', coalesce((v->>'zapisani')::integer, 0), 'zapisani_na', coalesce(v->'zapisani_na', '{}'::jsonb), 'dzieci', coalesce((v->>'dzieci')::integer, 0),
    'ukonczyli_n', coalesce((v->>'ukonczyli_n')::integer, 0), 'zlote', coalesce((v->>'zlote')::integer, 0));
end $function$
