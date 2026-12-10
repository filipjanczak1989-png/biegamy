-- WYCOFANIE 20261268: zdejmuje z delete_my_account trzy linie DELETE (akcja_filmy_obejrzane, akcja_ukryte, dzis_nowe_konta); strażnik: dokładnie jedno wystąpienie bloku.
begin;

do $$
declare
  v_def text := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  v_linie text := E'  DELETE FROM public.akcja_filmy_obejrzane WHERE user_id = v_uid;\n  DELETE FROM public.akcja_ukryte          WHERE user_id = v_uid;\n  DELETE FROM public.dzis_nowe_konta       WHERE user_id = v_uid;\n';
begin
  if (length(v_def) - length(replace(v_def, v_linie, ''))) / length(v_linie) <> 1 then
    raise exception 'wycofanie 20261268: w delete_my_account nie ma dokładnie jednego bloku trzech linii DELETE; nic nie zmienione';
  end if;
  execute replace(v_def, v_linie, '');
  if position('public.dzis_nowe_konta' in pg_get_functiondef('public.delete_my_account()'::regprocedure)) > 0 then
    raise exception 'wycofanie 20261268: linie zostały';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
