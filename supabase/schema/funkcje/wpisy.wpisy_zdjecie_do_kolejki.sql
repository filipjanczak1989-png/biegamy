CREATE TRIGGER wpisy_zdjecie_do_kolejki AFTER DELETE OR UPDATE OF zdjecie_sciezka ON public.wpisy FOR EACH ROW EXECUTE FUNCTION wpisy_zdjecie_do_kolejki()
