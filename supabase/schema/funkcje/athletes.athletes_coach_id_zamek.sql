CREATE TRIGGER athletes_coach_id_zamek BEFORE INSERT OR UPDATE OF coach_id ON public.athletes FOR EACH ROW EXECUTE FUNCTION athletes_coach_id_zamek()
