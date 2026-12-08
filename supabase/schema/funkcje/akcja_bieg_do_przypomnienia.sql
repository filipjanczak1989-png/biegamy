CREATE OR REPLACE FUNCTION public.akcja_bieg_do_przypomnienia(p_teraz timestamp with time zone DEFAULT now(), p_limit integer DEFAULT 90)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_dzis date := (p_teraz at time zone 'Europe/Warsaw')::date; v_godz time := (p_teraz at time zone 'Europe/Warsaw')::time; v_wolne integer;
begin
  v_wolne := greatest(0, least(coalesce(p_limit, 90), 90)
                         - (select count(*)::integer from public.akcja_bieg_maile m where m.stan <> 'blad' and (m.wyslano_at at time zone 'Europe/Warsaw')::date = v_dzis));
  if v_wolne = 0 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(r.o order by r.kolejnosc) from (
    select row_number() over (order by b.dzien_od, z.zmieniono_at, z.konto_id) as kolejnosc,
           jsonb_build_object('bieg_id', b.id, 'slug', b.slug, 'nazwa', b.nazwa, 'dzien_od', b.dzien_od, 'dzien_do', b.dzien_do, 'wynik_do', b.wynik_do, 'dni_do_biegu', b.dzien_od - v_dzis, 'dni_do_konca', b.dzien_do - v_dzis, 'koniec_godz', to_char(b.koniec_at at time zone 'Europe/Warsaw', 'HH24:MI'),
                              'konto_id', z.konto_id, 'email', au.email, 'token', z.token, 'uczestnicy', x.lista) as o
    from public.akcja_biegi b
    join public.akcja_bieg_zgody z on z.bieg_id = b.id and z.zgoda_email
    join lateral (select jsonb_agg(jsonb_build_object('imie', u.imie, 'numer', u.numer, 'rodzaj', u.rodzaj, 'dystans_km', u.dystans_km) order by u.numer) as lista
                    from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = z.konto_id and u.wycofany_at is null) x on x.lista is not null
    join public.athletes a on a.id = z.konto_id
    join auth.users au on au.id = a.user_id
   where b.status = 'otwarty' and au.email is not null
     and ((b.dzien_do = v_dzis + 3 and v_godz >= time '08:00') or b.dzien_do = v_dzis + 2)
     and not exists (select 1 from public.akcja_bieg_maile m where m.bieg_id = b.id and m.konto_id = z.konto_id and m.rodzaj = 'przypomnienie'
                       and not (m.stan = 'blad' and m.proby < 3 and m.zmieniono_at <= p_teraz - interval '15 minutes'))
   order by b.dzien_od, z.zmieniono_at, z.konto_id
   limit v_wolne) r), '[]'::jsonb);
end $function$
