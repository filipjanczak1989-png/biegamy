CREATE OR REPLACE FUNCTION public.akcja_bieg_dopisz_dziecko(p_slug text, p_imie text, p_zgoda_imie boolean, p_oswiadczenie boolean, p_regulamin_wersja text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi; v_faza text; v_imie text := btrim(coalesce(p_imie, '')); v_numer integer; v_id uuid; v_ile integer;
begin
  if v_ja is null then raise exception 'akcja_bieg_dopisz_dziecko: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if; if exists (select 1 from public.akcje a where a.slug = b.akcja_slug and a.testowa and not (v_ja = any(coalesce(a.konta_testowe, '{}'::uuid[])))) then return jsonb_build_object('ok', false, 'powod', 'tylko_test'); end if;
  v_faza := public.akcja_bieg_faza(b);
  if v_faza not in ('zapisy', 'trwa', 'wyniki') then return jsonb_build_object('ok', false, 'powod', 'zamkniete', 'faza', v_faza); end if;
  if p_regulamin_wersja is distinct from b.regulamin_wersja then return jsonb_build_object('ok', false, 'powod', 'regulamin', 'regulamin_wersja', b.regulamin_wersja); end if;
  if p_oswiadczenie is distinct from true then return jsonb_build_object('ok', false, 'powod', 'oswiadczenie'); end if;
  if char_length(v_imie) not between 2 and 20 or v_imie !~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+(-[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)?$' then return jsonb_build_object('ok', false, 'powod', 'imie'); end if;
  perform pg_advisory_xact_lock(hashtext('akcja_bieg:' || b.id::text));
  select count(*) into v_ile from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.rodzaj = 'dziecko' and u.wycofany_at is null;
  if v_ile >= b.limit_dzieci then return jsonb_build_object('ok', false, 'powod', 'limit', 'limit', b.limit_dzieci); end if;
  -- nabijanie numerów: dzieci łącznie z wycofanymi najwyżej 3 × limit
  if (select count(*) from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.rodzaj = 'dziecko') >= 3 * b.limit_dzieci then return jsonb_build_object('ok', false, 'powod', 'limit', 'limit', b.limit_dzieci); end if;
  select coalesce(max(numer), 0) + 1 into v_numer from public.akcja_bieg_uczestnicy where bieg_id = b.id;
  insert into public.akcja_bieg_uczestnicy (bieg_id, konto_id, rodzaj, imie, zgoda_imie, numer, oswiadczenie_rodzica_at, regulamin_wersja)
    values (b.id, v_ja, 'dziecko', v_imie, coalesce(p_zgoda_imie, false), v_numer, now(), b.regulamin_wersja)
    returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'numer', v_numer, 'imie', v_imie);
end $function$
