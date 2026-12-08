CREATE OR REPLACE FUNCTION public.notify_filip_new_athlete()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _filip_coach   uuid := '<KONTO: wartość poza repo>';
  _filip_athlete uuid := '<KONTO: wartość poza repo>';
  _kto  text;
  _skad text;
BEGIN
  IF NEW.id = _filip_athlete THEN RETURN NEW; END IF;

  _kto := COALESCE(NULLIF(TRIM(regexp_replace(NEW.full_name, '([^[:space:]@]{1,2})[^[:space:]@]*@[^[:space:]@]+', '\1…@…', 'g')), ''), 'Nowy użytkownik');   -- 20261248: e-mail w imieniu skrócony do „fi…@…” (push widać na zablokowanym ekranie)
  _skad := CASE
    WHEN NEW.coach_id = _filip_coach THEN 'Twój zawodnik'
    WHEN NEW.coach_id IS NULL        THEN 'rejestracja społecznościowa (bez trenera)'
    ELSE 'zawodnik innego trenera'
  END;

  INSERT INTO notifications (athlete_id, from_athlete_id, type, message)
  VALUES (_filip_athlete, NEW.id, 'new_athlete',
          'Nowa rejestracja: ' || _kto || ' — ' || _skad);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'notify_filip_new_athlete failed: %', SQLERRM;
  RETURN NEW;
END;
$function$
