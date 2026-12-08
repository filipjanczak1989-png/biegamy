CREATE TRIGGER akcja_bieg_zamrozony_wyczysc BEFORE UPDATE ON public.akcja_bieg_uczestnicy FOR EACH ROW WHEN ((old.wynik_zamrozony IS NOT NULL)) EXECUTE FUNCTION akcja_bieg_zamrozony_wyczysc()
