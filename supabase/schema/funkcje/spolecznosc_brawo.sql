CREATE OR REPLACE FUNCTION public.spolecznosc_brawo(p_klucz text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ja uuid;
  v_komu uuid;
  v_moje boolean;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then return jsonb_build_object('blad', 'konto'); end if;
  select z.komu into v_komu from public.spolecznosc_zdarzenie(p_klucz) z limit 1;
  if v_komu is null then return jsonb_build_object('blad', 'brak'); end if;
  if v_komu = v_ja then return jsonb_build_object('blad', 'wlasne'); end if;
  if exists (select 1 from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz) then
    delete from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz;
    v_moje := false;
  else
    if (select count(*) from public.spolecznosc_brawa b where b.kto = v_ja and b.utworzono > now() - interval '1 hour') >= 60 then
      return jsonb_build_object('blad', 'limit');
    end if;
    insert into public.spolecznosc_brawa (kto, komu, klucz) values (v_ja, v_komu, p_klucz) on conflict (kto, klucz) do nothing;
    v_moje := true;
  end if;
  /* 20261247: jedno powiadomienie na zdarzenie (pierwsze brawo = nowy wpis w dzwonku = push; kolejne i cofnięcia tylko go aktualizują albo
     usuwają). Osobny blok: błąd powiadomienia NIGDY nie blokuje ani nie cofa samego brawa. */
  begin
    perform public.spolecznosc_brawa_powiadom(v_komu, p_klucz, v_moje);
  exception when others then
    null;
  end;
  delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days';
  return jsonb_build_object('moje', v_moje, 'ile', (select count(*) from public.spolecznosc_brawa b where b.klucz = p_klucz and not (b.kto = any (public.spolecznosc_zablokowani(v_ja)))));
end $function$
