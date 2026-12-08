CREATE OR REPLACE FUNCTION public.spolecznosc_brawa_powiadom(p_komu uuid, p_klucz text, p_nowe boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ile int;
  v_pierwsze text;
  v_drugie text;
  v_ost uuid;
  v_opis jsonb;
  v_km numeric;
  v_kto text;
  v_co text;
  v_tresc text;
  v_zab uuid[];
begin
  if p_komu is null or p_klucz is null then return; end if;
  v_zab := public.spolecznosc_zablokowani(p_komu);   -- 20261252: brawa kont zablokowanych w którąkolwiek stronę nie liczą się w powiadomieniu (jak na tablicy)
  select count(*) into v_ile from public.spolecznosc_brawa b where b.komu = p_komu and b.klucz = p_klucz and not (b.kto = any (v_zab));
  if v_ile = 0 then
    delete from public.notifications n where n.athlete_id = p_komu and n.type = 'brawa' and n.klucz = p_klucz;
    return;
  end if;
  select (array_agg(public.spolecznosc_imie(a.full_name) order by b.utworzono desc, b.id desc))[1],
         (array_agg(public.spolecznosc_imie(a.full_name) order by b.utworzono desc, b.id desc))[2],
         (array_agg(b.kto order by b.utworzono desc, b.id desc))[1]
    into v_pierwsze, v_drugie, v_ost
    from public.spolecznosc_brawa b
    join public.athletes a on a.id = b.kto
   where b.komu = p_komu and b.klucz = p_klucz and not (b.kto = any (v_zab));
  v_kto := case when v_ile = 1 or v_drugie is null then coalesce(v_pierwsze, 'Ktoś')
                when v_ile = 2 then v_pierwsze || ' i ' || v_drugie
                else v_pierwsze || ' i ' || (v_ile - 1)::text || ' ' ||
                     case when (v_ile - 1) % 10 between 2 and 4 and (v_ile - 1) % 100 not between 12 and 14 then 'inne osoby' else 'innych osób' end
           end;
  select z.opis into v_opis from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  v_km := case when coalesce(v_opis->>'km', '') ~ '^[0-9]+(\.[0-9]+)?$' then (v_opis->>'km')::numeric end;
  v_co := case v_opis->>'rodzaj'
            when 'trening' then 'Twój trening: ' || coalesce(nullif(btrim(v_opis->>'typ'), ''), 'bieg')
                                || case when v_km > 0 then ' ' || regexp_replace(replace(to_char(round(v_km, 1), 'FM99990.0'), '.', ','), ',0$', '') || ' km' else '' end
            when 'zapis' then 'zapis na ' || coalesce(nullif(btrim(v_opis->>'bieg'), ''), 'bieg')
            when 'ukonczenie' then 'ukończenie: ' || coalesce(nullif(btrim(v_opis->>'bieg'), ''), 'bieg')
            when 'odznaki' then case when coalesce((v_opis->>'ile')::int, 1) > 1 then 'Twoje nowe odznaki' else 'Twoją nową odznakę' end
            else 'Twój wpis'
          end;
  v_tresc := left(v_kto || ' — brawa za ' || v_co, 300);
  if p_nowe then
    insert into public.notifications (athlete_id, from_athlete_id, type, message, read, klucz)
    values (p_komu, v_ost, 'brawa', v_tresc, false, p_klucz)
    on conflict (athlete_id, klucz) where type = 'brawa'
    do update set message = excluded.message, from_athlete_id = excluded.from_athlete_id, read = false, created_at = now();
  else
    update public.notifications n set message = v_tresc, from_athlete_id = v_ost
     where n.athlete_id = p_komu and n.type = 'brawa' and n.klucz = p_klucz;
  end if;
end $function$
