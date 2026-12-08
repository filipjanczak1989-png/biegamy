CREATE OR REPLACE FUNCTION public.trasy_pytanie_odpowiedz(p_tak boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_ja uuid;
  v_zgoda boolean;
begin
  if auth.uid() is null then return null; end if;
  if p_tak is null then return jsonb_build_object('blad', 'argument'); end if;
  select t.id, t.trasy_publiczne into v_ja, v_zgoda from public.athletes t where t.user_id = auth.uid() order by t.created_at limit 1;
  if v_ja is null then return jsonb_build_object('blad', 'konto'); end if;
  if p_tak then
    /* zmiana zgody: odpowiedź 'tak' i datę zapisuje wyzwalacz; gdy zgoda już była, dopisujemy samą odpowiedź */
    update public.athletes set trasy_publiczne = true where id = v_ja and trasy_publiczne is not true;
    update public.athletes set trasy_odpowiedz = 'tak', trasy_odpowiedz_at = now() where id = v_ja and trasy_odpowiedz is distinct from 'tak';
    v_zgoda := true;
  elsif not v_zgoda then
    update public.athletes set trasy_odpowiedz = 'nie_teraz', trasy_odpowiedz_at = now() where id = v_ja;
  end if;
  /* „nie teraz” przy włączonej zgodzie niczego nie zmienia: zgody nie odbiera się kartą, tylko przełącznikiem w profilu */
  return jsonb_build_object('ok', true, 'trasy_publiczne', v_zgoda, 'pytac', false);
end $function$
