CREATE OR REPLACE FUNCTION public.akcja_bieg_zapisz(p_slug text, p_dystans integer, p_zgoda_imie boolean, p_zgoda_email boolean, p_regulamin_wersja text, p_imie text DEFAULT NULL::text, p_zgoda_ranking boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi; v_faza text; v_imie text; v_numer integer; v_id uuid; v_stary public.akcja_bieg_uczestnicy;
begin
  if v_ja is null then raise exception 'akcja_bieg_zapisz: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if; if exists (select 1 from public.akcje a where a.slug = b.akcja_slug and a.testowa and not (v_ja = any(coalesce(a.konta_testowe, '{}'::uuid[])))) then return jsonb_build_object('ok', false, 'powod', 'tylko_test'); end if;
  v_faza := public.akcja_bieg_faza(b);
  if v_faza not in ('zapisy', 'trwa', 'wyniki') then return jsonb_build_object('ok', false, 'powod', 'zamkniete', 'faza', v_faza); end if;
  if p_regulamin_wersja is distinct from b.regulamin_wersja then return jsonb_build_object('ok', false, 'powod', 'regulamin', 'regulamin_wersja', b.regulamin_wersja); end if;
  if p_dystans is null or not (p_dystans = any(b.dystanse_km)) then return jsonb_build_object('ok', false, 'powod', 'dystans'); end if;
  if coalesce(p_zgoda_ranking, false) and public.akcja_bieg_niepelnoletni(v_ja, b.dzien_od) then return jsonb_build_object('ok', false, 'powod', 'ranking_wiek'); end if;
  v_imie := coalesce(nullif(btrim(p_imie), ''), (select split_part(btrim(a.full_name), ' ', 1) from public.athletes a where a.id = v_ja));
  if v_imie is null or char_length(v_imie) not between 2 and 20 or v_imie !~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+(-[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)?$' then return jsonb_build_object('ok', false, 'powod', 'imie'); end if;
  perform pg_advisory_xact_lock(hashtext('akcja_bieg:' || b.id::text));
  select * into v_stary from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.rodzaj = 'ja' and u.wycofany_at is null;
  if found then return jsonb_build_object('ok', false, 'powod', 'juz_zapisany', 'id', v_stary.id, 'numer', v_stary.numer); end if;
  if (select count(*) from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.rodzaj = 'ja') >= 3 then return jsonb_build_object('ok', false, 'powod', 'limit_zapisow'); end if;
  select coalesce(max(numer), 0) + 1 into v_numer from public.akcja_bieg_uczestnicy where bieg_id = b.id;
  insert into public.akcja_bieg_uczestnicy (bieg_id, konto_id, rodzaj, imie, zgoda_imie, numer, dystans_km, regulamin_wersja, zgoda_email, ranking_zgoda_at)
    values (b.id, v_ja, 'ja', v_imie, coalesce(p_zgoda_imie, false), v_numer, p_dystans, b.regulamin_wersja, coalesce(p_zgoda_email, false), case when coalesce(p_zgoda_ranking, false) then now() end)
    returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'numer', v_numer, 'imie', v_imie);
end $function$
