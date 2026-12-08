CREATE OR REPLACE FUNCTION public.akcja_bieg_org_wpisz(p_slug text, p_imie text, p_dystans_km integer, p_wynik_s integer, p_pelnoletnia boolean, p_zgoda_imie boolean, p_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  declare b public.akcja_biegi; v_imie text; v_id uuid; v_dzis date := (now() at time zone 'Europe/Warsaw')::date;
  begin
    if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_org_wpisz: tylko trener' using errcode = '42501'; end if;
    select * into b from public.akcja_biegi where slug = p_slug;
    if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma_biegu'); end if;
    if public.akcja_bieg_faza(b) not in ('trwa', 'wyniki', 'zakonczony') then return jsonb_build_object('ok', false, 'powod', 'przed_biegiem'); end if;
    if v_dzis > coalesce(b.zalicz_do, b.wynik_do + 7) then return jsonb_build_object('ok', false, 'powod', 'za_pozno'); end if;
    if p_pelnoletnia is not true or p_zgoda_imie is not true then return jsonb_build_object('ok', false, 'powod', 'zgoda'); end if;
    v_imie := regexp_replace(btrim(coalesce(p_imie, '')), '\s+', ' ', 'g');
    if v_imie ~ ' [A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]\.?$' then v_imie := rtrim(v_imie, '.'); v_imie := left(v_imie, -1) || upper(right(v_imie, 1)) || '.'; end if;   -- „Anna k” → „Anna K.”
    if char_length(v_imie) not between 2 and 24 or v_imie !~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]{2,}(-[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)?( [A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]\.)?$' then return jsonb_build_object('ok', false, 'powod', 'imie'); end if;
    if p_dystans_km is null or not (p_dystans_km = any(b.dystanse_km)) then return jsonb_build_object('ok', false, 'powod', 'dystans'); end if;
    if p_wynik_s is null or p_wynik_s not between 60 and 86400 then return jsonb_build_object('ok', false, 'powod', 'czas'); end if;
    if p_id is null then
      if (select count(*) from public.akcja_bieg_wyniki_org o where o.bieg_id = b.id) >= 1000 then return jsonb_build_object('ok', false, 'powod', 'limit'); end if;
      insert into public.akcja_bieg_wyniki_org (bieg_id, imie, dystans_km, wynik_s, pelnoletnia, zgoda_imie, wpisal)
      values (b.id, v_imie, p_dystans_km, p_wynik_s, true, true, auth.uid()) returning id into v_id;
    else
      update public.akcja_bieg_wyniki_org o set imie = v_imie, dystans_km = p_dystans_km, wynik_s = p_wynik_s, zmieniono = now()
       where o.id = p_id and o.bieg_id = b.id and o.wpisal = auth.uid() returning o.id into v_id;
      if v_id is null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
    end if;
    return jsonb_build_object('ok', true, 'id', v_id, 'imie', v_imie);
  end $function$
