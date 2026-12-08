CREATE TRIGGER trasy_mapa_tylko_ze_zgoda BEFORE INSERT OR UPDATE ON public.trasy_mapa FOR EACH ROW EXECUTE FUNCTION trasy_mapa_tylko_ze_zgoda()
