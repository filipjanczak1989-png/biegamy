CREATE OR REPLACE FUNCTION public.akcja_bieg_wynik_z_treningu(p_uczestnik uuid, p_log_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy; b public.akcja_biegi; l record; v_blok text[];
begin
  select * into u from public.akcja_bieg_uczestnicy where id = p_uczestnik for update;
  if not found or u.rodzaj <> 'ja' or u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if; if exists (select 1 from public.akcja_bieg_uczestnicy x where x.bieg_id = u.bieg_id and x.konto_id = u.konto_id and x.rodzaj = 'ja' and x.wynik_usuniety_at is not null) and not public.akcja_bieg_wersja_od((select y.regulamin_wersja from public.akcja_biegi y where y.id = u.bieg_id), 7) then return jsonb_build_object('ok', false, 'powod', 'usuniety'); end if;
  select * into b from public.akcja_biegi where id = u.bieg_id; v_blok := coalesce((select array_agg(distinct e) from public.akcja_bieg_uczestnicy z cross join lateral unnest(z.wynik_usuniete_treningi) e where z.bieg_id = u.bieg_id and z.konto_id = u.konto_id and z.rodzaj = 'ja'), '{}'::text[]);
  select x.id, x.distance_km, public.akcja_bieg_sekundy(x.duration) as s, public.akcja_bieg_dystans_zaliczony(b.dystanse_km, x.distance_km) as d into l
    from public.training_logs x
   where x.athlete_id = u.konto_id and x.distance_km > 0
     and coalesce(x.training_type, '') not like '\_\_badge\_\_%' and public.akcja_typ_liczy(x.training_type, x.external_type)
     and (x.logged_at at time zone 'Europe/Warsaw')::date between b.dzien_od and b.dzien_do and (b.koniec_at is null or (x.logged_at < b.koniec_at and (now() < b.koniec_at or ((x.created_at < b.koniec_at or (x.source is not distinct from 'intervals' and x.created_at < b.koniec_at + interval '24 hours')) and not exists (select 1 from public.akcja_bieg_treningi_po_koncu e where e.log_id = x.id and e.bieg_id = b.id)))))
     and public.akcja_bieg_dystans_zaliczony(b.dystanse_km, x.distance_km) >= u.dystans_km
     and (p_log_id is null or x.id = p_log_id) and (not public.akcja_bieg_wersja_od(b.regulamin_wersja, 7) or (coalesce(public.akcja_bieg_sekundy(x.duration) between 60 and 86400, false) and not ((x.id::text || ':' || public.akcja_bieg_slad(x)) = any(v_blok))))
   order by public.akcja_bieg_dystans_zaliczony(b.dystanse_km, x.distance_km) desc, (public.akcja_bieg_wersja_od(b.regulamin_wersja, 6) or x.distance_km <= public.akcja_bieg_dystans_zaliczony(b.dystanse_km, x.distance_km) * (1 + public.akcja_bieg_wersja_od(b.regulamin_wersja, 5)::integer) + 0.49) desc, coalesce(public.akcja_bieg_sekundy(x.duration) between x.distance_km * 180 and x.distance_km * 2160, false) desc,
            (public.akcja_bieg_sekundy(x.duration) is null),
            case when public.akcja_bieg_wersja_od(b.regulamin_wersja, 5) then public.akcja_bieg_czas_wersji(public.akcja_bieg_sekundy(x.duration), x.distance_km, public.akcja_bieg_dystans_zaliczony(b.dystanse_km, x.distance_km), b.regulamin_wersja) end asc, public.akcja_bieg_sekundy(x.duration)::numeric / x.distance_km asc,
            x.logged_at
   limit 1;
  if not found then return jsonb_build_object('ok', false, 'powod', coalesce(case when p_log_id is not null and public.akcja_bieg_wersja_od(b.regulamin_wersja, 7) then (select case when (y.id::text || ':' || public.akcja_bieg_slad(y)) = any(v_blok) then 'usuniety' when not coalesce(public.akcja_bieg_sekundy(y.duration) between 60 and 86400, false) then 'bez_czasu' end from public.training_logs y where y.id = p_log_id and y.athlete_id = u.konto_id) end, 'brak_treningu'), 'dystans_km', u.dystans_km); end if;
  update public.akcja_bieg_uczestnicy
     set wynik_usuniete_treningi = v_blok, wynik_usuniety_at = null, wynik_usuniety_powod = null, wynik_usuniety_przez = null, wynik_log_id = l.id, wynik_s = case when l.s between 60 and 86400 then l.s end, wynik_dystans_km = l.d, zaliczony_przez = null, wynik_wskazany = (p_log_id is not null),
         ukonczony_at = coalesce(ukonczony_at, now()), odznaka = case when odznaka = 'zlota' then 'zlota' else 'zwykla' end
   where id = u.id;
  perform public.akcja_bieg_odznaka(u.id);
  return jsonb_build_object('ok', true, 'wynik_s', case when l.s between 60 and 86400 then l.s end, 'wynik_dystans_km', l.d, 'log_id', l.id);
end $function$
