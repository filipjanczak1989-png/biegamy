-- WYCOFANIE 20261264: usuwa funkcję odczytu zajętości Storage. Nic poza nią nie było zmieniane.
begin;
drop function if exists public.storage_zajetosc();
notify pgrst, 'reload schema';
commit;
