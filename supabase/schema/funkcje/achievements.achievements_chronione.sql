CREATE TRIGGER achievements_chronione BEFORE INSERT ON public.achievements FOR EACH ROW EXECUTE FUNCTION achievements_chronione()
