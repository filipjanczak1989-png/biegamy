CREATE TRIGGER trg_akcja_bieg_trening_usuniety BEFORE DELETE ON public.training_logs FOR EACH ROW EXECUTE FUNCTION akcja_bieg_trening_usuniety()
