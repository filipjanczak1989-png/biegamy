CREATE TRIGGER achievements_sezonowe BEFORE INSERT ON public.achievements FOR EACH ROW EXECUTE FUNCTION achievements_sezonowe()
