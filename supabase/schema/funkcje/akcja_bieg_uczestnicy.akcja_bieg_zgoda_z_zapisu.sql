CREATE TRIGGER akcja_bieg_zgoda_z_zapisu AFTER INSERT ON public.akcja_bieg_uczestnicy FOR EACH ROW EXECUTE FUNCTION akcja_bieg_zgoda_z_zapisu()
