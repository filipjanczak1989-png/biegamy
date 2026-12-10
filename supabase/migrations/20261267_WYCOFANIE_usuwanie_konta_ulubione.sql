-- WYCOFANIE 20261267: zdejmuje z delete_my_account jedną linię DELETE z przepisy_ulubione (strażnik: dokładnie jedno wystąpienie).
begin;

do $$
declare
  v_def text := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  v_linia text := E'  DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;\n';
  v_po text;
begin
  if (length(v_def) - length(replace(v_def, v_linia, ''))) / length(v_linia) <> 1 then
    raise exception 'wycofanie 20261267: w delete_my_account nie ma dokładnie jednej linii DELETE z przepisy_ulubione; nic nie zmienione';
  end if;
  execute replace(v_def, v_linia, '');
  v_po := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  if position('public.przepisy_ulubione' in v_po) > 0 then
    raise exception 'wycofanie 20261267: linia została';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
