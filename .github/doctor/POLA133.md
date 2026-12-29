# Reality Check 02 • decyzje na poziomie pól

51cdcf41e515ffefafd384bf5efecb4c2ace77b0 → 50cdf1ccb0f2f9414a4f47531252896050dcc9ca

Źródło decyzji [mapa v3](https://github.com/filipjanczak1989-png/biegamy/blob/50cdf1ccb0f2f9414a4f47531252896050dcc9ca/one/migracja/mapa-zrodla.mjs). 123 tabel, 251 kolumn dopuszczonych w paczce, 219 jawnych wyłączeń w tych tabelach. Sama paczka nie gwarantuje odczytu w UI. Liczby bez wierszy danych.

Poza mapą w statycznych wywołaniach .from w HTML, js i funkcjach Edge starej wersji (mogą być zasobniki lub widoki, wymaga klasyfikacji, nie obejmuje SQL, RPC ani nazw dynamicznych)

- public_athletes • compare.html:273
- f6_klucze_odrzucone • js/moje-wyniki.mjs:48
- okienko_wiedza • js/wiedza-panel.mjs:82
- public_training_logs • profil.html:2160
- radio_top • radio.html:366
- radio_comments_view • radio.html:448

## one • 22

Tabela | Pierwsza referencja 51cdcf41 | Do paczki | Wyłączone lub powód
---|---|---|---
achievements | js/odznaki-akcji.mjs:132 | id, athlete_id, badge_id, earned_at | pole techniczne → created_at
akcja_bieg_uczestnicy | — | id, bieg_id, konto_id, rodzaj, numer, dystans_km, dystans_wlasny_km, wynik_log_id, wynik_s, wynik_dystans_km, weryfikacja, utworzono, ukonczony_at, wycofany_at | dane dziecka albo osoby bez konta → imie, zgoda_imie, oswiadczenie_rodzica_at<br>pole techniczne → regulamin_wersja, regulamin_at, zgoda_email, ranking_zgoda_at, zaliczony_przez, odznaka, wynik_wskazany, wynik_usuniety_at, wynik_usuniety_powod, wynik_usuniety_przez, weryfikacja_at, weryfikacja_przez, wynik_usuniete_treningi, wynik_zamrozony
akcja_biegi | — | id, akcja_slug, slug, nazwa, dzien_od, dzien_do, wynik_do, dystanse_km, status, koniec_at, zalicz_do | rozliczenia zostają u organizatora → wsparcie_kwoty_zl<br>grafika starej aplikacji → plakat_sciezka<br>pole techniczne → termin_zapasowy_od, regulamin_wersja, regulamin_od, podsumowanie, utworzono, limit_dzieci
akcja_progi | — | akcja_id, prog_km, przekroczony_at | pole techniczne → zrodlo
akcja_startujacy | — | akcja_id, athlete_id | —
akcje | supabase/functions/akcja-push/index.ts:46 | id, slug, nazwa, start, koniec, cel_km, cap_km_doba, wystartowala_at, testowa, wyprawa_cel_km, wyprawa_cel_nazwa, wyprawa_dotarla_at | rozliczenia zostają u organizatora → stawka_gr_filip, url_zbiorki, prog_domku_zl, prog_wiezowca_zl, firmy_zgloszenia, kontakt_firmy<br>dane dziecka albo osoby bez konta → imie_zbiorki, wizerunek_zgoda, wizerunek_url, fabianek_postac_gra<br>grafika starej aplikacji → plakat_url, film_akcji_url, koparka_postac, koparka_url, koparka_arkusz_url, rowerzysta_wlaczony, rowerzysta_opis, magazyn_podpis, muzyka, filmy_progow<br>pole techniczne → okno_startu_od, okno_startu_do, wyprawa_athlete_ids, konta_testowe, created_at, push_start_at, push_zamkniecie_at, data_zapowiedzi, zapowiedz_zmiana_at, data_zapowiedzi_po, proba_sym_km, cap_km_doba_wyprawa, gra_aktywna, gra_token_hash
athletes | compare.html:232 | id, user_id, full_name, coach_id, active, created_at, race_goals, goal, target_race, target_date, pb_5k, pb_5k_year, pb_10k, pb_10k_year, pb_half, pb_half_year, pb_marathon, pb_marathon_year, is_public, intervals_connected_at | One nie zbiera tych danych → email, phone, date_of_birth, gender, city, lat, lon, link_facebook, link_garmin, link_instagram, link_strava<br>dane o zdrowiu: czekają na osobną zgodę osoby → hr_max, hr_public, tdee, profile_data<br>ustawienie starej aplikacji → auto_monthly_enabled, auto_monthly_hour, auto_report_day_of_week, auto_report_enabled, auto_report_hour, email_reports_enabled, last_auto_monthly_at, last_auto_weekly_at, morning_push_enabled, morning_push_hour, onboarding_done, terms_accepted_at, trasy_publiczne, trasy_pytanie_at, trasy_odpowiedz, trasy_odpowiedz_at<br>grafika starej aplikacji → avatar_url, okladka_scena<br>tekst napisany przez model → klaudiusz_brief<br>pole techniczne → f6_runner_key, coach_message, coach_message_at<br>One pobierze to ponownie z zegarka → intervals_athlete_id, intervals_can_wellness, intervals_can_write, intervals_token_dead_at, strava_athlete_id, strava_connected_at, strava_access_token, strava_refresh_token, strava_token_expires_at
auth.users | — | id, created_at, banned_until, deleted_at | zostaje w logowaniu BiegaMy.run → email, encrypted_password, phone, raw_user_meta_data, raw_app_meta_data, instance_id, aud, role, invited_at, confirmation_token, confirmation_sent_at, recovery_token, recovery_sent_at, email_change_token_new, email_change, email_change_sent_at, last_sign_in_at, is_super_admin, updated_at, phone_confirmed_at, phone_change, phone_change_token, phone_change_sent_at, confirmed_at, email_confirmed_at, email_change_token_current, email_change_confirm_status, reauthentication_token, reauthentication_sent_at, is_sso_user, is_anonymous
blokady | — | blokujacy_id, zablokowany_id, created_at | —
coaches | czeslaw-demo.html:569 | id, full_name, created_at | grafika starej aplikacji → specialization, avatar_url, bio
duels | wyzwania.html:85 | id, challenger_id, opponent_id, type, status, duration_days, start_at, end_at, challenger_score, opponent_score, winner_id, created_at | pole techniczne → updated_at
follows | profil.html:1893 | id, follower_id, following_id, created_at | —
friendships | compare.html:239 | id, requester_id, addressee_id, status, created_at | pole techniczne → updated_at
prosby_trenera | profil.html:1418 | id, athlete_id, coach_id, status, utworzono, rozpatrzono | —
race_signups | profil.html:3539 | id, race_id, athlete_id, created_at | pole techniczne → signed_up_at
races | profil.html:1729 | id, name, date, distance_km, city, place, status, url_organizer, created_at | pole techniczne → added_by, signup_count, time, url_regulamin, training_type, impreza_klucz, updated_at<br>grafika starej aplikacji → cover_url, cover_9x16_url
spolecznosc_brawa | — | id, kto, komu, klucz, utworzono | —
training_logs | compare.html:304 | id, athlete_id, training_type, distance_km, duration, pace, elevation_gain, logged_at, created_at, source, external_source, external_id, external_type, planned_training_id, icu_zrodlo, icu_urzadzenie, casual_effort, strava_link | dane o zdrowiu: czekają na osobną zgodę osoby → heart_rate, feel, comment, coach_comment, calories<br>prywatny plik osoby: zostaje u źródła do osobnej decyzji → attachment_url<br>One pobierze to ponownie z zegarka → cadence, icu_load, icu_intensity, icu_stream_types, icu_trainer, gap_pace, splits, details<br>grafika starej aplikacji → card_bg_url, coach_gif<br>pole techniczne → read_by_coach, training_id, updated_at
trainings | gra.html:1199 | id, athlete_id, coach_id, date, type, distance_km, duration_min, pace, heart_rate, description, notes, steps, status, plan_source, created_at | pole techniczne → exercise_ref, steps_version, updated_at
wpisy | — | id, athlete_id, tresc, zdjecie_sciezka, zdjecie_status, created_at, ukryty_at | ślad pracy moderatora → zdjecie_ocenil, zdjecie_ocena_at
wpisy_komentarze | — | id, wpis_id, athlete_id, tresc, created_at, ukryty_at | —
wyniki_zgloszone | js/wynik-zgloszony.mjs:135 | id, athlete_id, nazwa_imprezy, data, miejscowosc, dystans_km, czas_s, race_id, zrodlo, stan, oficjalny_czas_s, created_at | pole techniczne → impreza_klucz, wpisal_user_id, uwagi, roznica_pct, oficjalny_result_id, dopasowano_at, updated_at

## historia • 10

Tabela | Pierwsza referencja 51cdcf41 | Do paczki | Wyłączone lub powód
---|---|---|---
akcja_sponsorzy | — | akcja_id, athlete_id, stawka_gr | pole techniczne → created_at
coach_week_template_workouts | kalendarz.html:5211 | id, week_template_id, day_of_week, title, training_type, distance_km, target_pace, target_hr, description | pole techniczne → created_at
coach_week_templates | kalendarz.html:5134 | id, coach_id, name, description, total_distance_km, created_at | pole techniczne → source, source_plan_id, used_count, updated_at
coach_workout_templates | kalendarz.html:4907 | id, coach_id, name, training_type, distance_km, target_pace, target_hr, description, created_at | pole techniczne → source, used_count, updated_at
log_comments | supabase/functions/generate-coach-brief/index.ts:394 | id, log_id, athlete_id, body, created_at | —
log_reactions | trener.html:4732 | log_id, athlete_id, reaction_type | pole techniczne → id, created_at
messages | js/dzis-nowy.mjs:2110 | id, athlete_id, sender, body, sent_at | pole techniczne → read, created_at, updated_at<br>prywatny plik osoby: zostaje u źródła do osobnej decyzji → attachments
peer_messages | profil.html:3885 | id, from_id, to_id, body, sent_at | pole techniczne → read
training_plan_workouts | supabase/functions/approve-training-plan/index.ts:108 | id, plan_id, date, week_number, day_of_week, workout_type, title, description, target_distance_km, target_duration_min, target_pace, calendar_training_id | pole techniczne → inserted_into_calendar_at, edited_by_coach, target_hr_max, target_hr_min, target_hr_zone, created_at, updated_at
training_plans | supabase/functions/approve-training-plan/index.ts:80 | id, athlete_id, coach_id, plan_type, source, status, start_date, end_date, weeks_count, target_race_date, target_race_type, target_time, total_distance_km, total_workouts, created_at | tekst napisany przez model → ai_summary, ai_warnings<br>pole techniczne → approved_at, approved_by, rejected_at, rejection_reason, generated_at, baza_obnizona_km, obnizona_od, input_current_volume_km, input_target_volume_km, updated_at

## zostaje • 51

Tabela | Pierwsza referencja 51cdcf41 | Do paczki | Wyłączone lub powód
---|---|---|---
ai_reports | raporty.html:620 | — | raporty modelu oparte także na zdrowiu: osoba może pobrać swoje przed zamknięciem starej bazy
akcja_bieg_wyniki_org | — | — | dane dziecka albo osoby bez konta
akcja_bieg_zgody | — | — | dowód zgody zostaje przy systemie, w którym osoba ją wyraziła
akcja_cegielki | js/ulica.mjs:805 | — | podziękowania z imienia dla osób, które wpłaciły. Pokazuje je strona akcji
akcja_firmy | trener.html:8933 | — | firmy wspierające. Pokazuje je strona akcji
akcja_firmy_zgloszenia | — | — | zgłoszenia firm zostają u organizatora
akcja_ulica | js/ulica.mjs:767 | — | stan ulicy pokazuje strona akcji
akcja_wyprawa_slad | supabase/functions/akcja-wyprawa-slad/index.ts:41 | — | ślad GPS wyprawy
athlete_intake_forms | ankieta.html:1280 | — | dane o zdrowiu: czekają na osobną zgodę osoby
coach_athlete_notes | supabase/functions/generate-athlete-report/index.ts:791 | — | prywatne notatki trenera, bywają o zdrowiu. One ma na nie miejsce, ale przeniesienie czeka na decyzję o dawnych danych zdrowotnych
czeslaw_testerzy | supabase/functions/czeslaw-analiza/index.ts:55 | — | próby Wiesława
czeslaw_zgloszenia | — | — | próby Wiesława
daily_briefs | supabase/functions/generate-coach-brief/index.ts:1074 | — | dane o zdrowiu: czekają na osobną zgodę osoby
delivered_moments | supabase/functions/detect-moment/index.ts:1250 | — | tekst napisany przez model
game_scores | gra.html:1502 | — | gra działa dalej w starej aplikacji
gra_konto | js/cegielki-konto.js:92 | — | gra działa dalej w starej aplikacji
gra_pierwsze_cegly | — | — | gra działa dalej w starej aplikacji
gra_podejrzane | — | — | gra działa dalej w starej aplikacji
gra_rundy | — | — | gra działa dalej w starej aplikacji
gra_wyniki | — | — | gra działa dalej w starej aplikacji
injuries | supabase/functions/generate-athlete-report/index.ts:802 | — | dane o zdrowiu: czekają na osobną zgodę osoby
intervals_activities | supabase/functions/generate-training-plan/index.ts:287 | — | surowa kopia u źródła. One pobierze ją z zegarka na nowo
komentarze_zgloszenia | — | — | trwające sprawy zamyka moderacja starej aplikacji
konkurs_zgloszenia | — | — | konkurs zamyka się w starej aplikacji
konkursy | — | — | konkurs zamyka się w starej aplikacji
moderacja_dziennik | — | — | dziennik decyzji zostaje przy systemie, w którym zapadły
moderatorzy | — | — | moderatora wyznacza właściciel organizacji w One
nutrition_meals | kalendarz.html:1647 | — | dane o zdrowiu: czekają na osobną zgodę osoby
nutrition_profiles | nutrition.html:1602 | — | dane o zdrowiu: czekają na osobną zgodę osoby
nutrition_profiles_cel_deficyt_kopia | — | — | dane o zdrowiu: czekają na osobną zgodę osoby
okienko_pamiec | — | — | rozmowy z asystentem starej aplikacji
okienko_v2_rozmowa | — | — | rozmowy z asystentem starej aplikacji
plan_prosby | js/plan-prosby.mjs:67 | — | otwarte prośby zamyka trener w starej aplikacji
plan_zmiany | js/plan-zmiany.mjs:274 | — | wcześniejsze wersje planu. Przechodzi wersja obowiązująca
profile_posts | supabase/functions/delete-account/index.ts:94 | — | stara galeria zdjęć, zastąpiona wpisami
przepisy_reczne | nutrition.html:1988 | — | przepisy działają dalej w starej aplikacji
przepisy_ulubione | nutrition.html:2639 | — | przepisy działają dalej w starej aplikacji
radio_comments | radio.html:475 | — | radio działa dalej w starej aplikacji
radio_likes | radio.html:196 | — | radio działa dalej w starej aplikacji
radio_playlist_tracks | radio.html:752 | — | radio działa dalej w starej aplikacji
radio_playlists | radio.html:533 | — | radio działa dalej w starej aplikacji
radio_plays | — | — | radio działa dalej w starej aplikacji
radio_tracks | radio.html:284 | — | radio działa dalej w starej aplikacji
recipe_favorites | — | — | przepisy działają dalej w starej aplikacji
recipes | nutrition.html:2697 | — | przepisy działają dalej w starej aplikacji
strava_activities | — | — | dane pobrane ze Stravy nie wchodzą do One
trasy | js/dzis-nowy.mjs:1359 | — | ślad GPS zdradza miejsce zamieszkania. One tras nie zapisuje
trasy_mapa | — | — | ślad GPS zdradza miejsce zamieszkania. One tras nie zapisuje
wellness | supabase/functions/generate-athlete-report/index.ts:694 | — | dane o zdrowiu: czekają na osobną zgodę osoby
zgloszenia | — | — | trwające sprawy zamyka moderacja starej aplikacji
zgody | js/zgoda-analizy.mjs:42 | — | dowód zgody zostaje przy systemie, w którym osoba ją wyraziła. One pyta od nowa

## technika • 38

Tabela | Pierwsza referencja 51cdcf41 | Do paczki | Wyłączone lub powód
---|---|---|---
account_deletions_audit | — | — | usunięte konta rozpoznaje auth.users
ai_alerts | — | — | tekst napisany przez model
ai_cache | supabase/functions/food-recognize/index.ts:238 | — | tekst napisany przez model
ai_usage_log | nutrition.html:4937 | — | licznik zużycia
akcja_bieg_maile | — | — | kolejka listów
akcja_bieg_treningi_po_koncu | — | — | znacznik rozliczenia
akcja_filmy_obejrzane | — | — | znacznik obejrzenia
akcja_firmy_proby | — | — | limit prób formularza
akcja_ukryte | — | — | ustawienie starej aplikacji
athletes_pb_backup_20260814 | — | — | dawna kopia robocza
backup_krok_a_20260814 | — | — | dawna kopia robocza
client_errors | js/okienko.js:440 | — | dziennik błędów
dzis_nowe_konta | — | — | ustawienie starej aplikacji
dzis_ustawienia | — | — | ustawienie starej aplikacji
food_cache | — | — | pamięć podręczna
food_database | supabase/functions/food-micronutrients/index.ts:98 | — | baza produktów
food_image_categories | — | — | grafika starej aplikacji
food_images | supabase/functions/food-image-fetch/index.ts:216 | — | grafika starej aplikacji
generator_proby | zawodnik.html:6659 | — | licznik prób
imprezy_okladki | races.html:639 | — | grafika starej aplikacji
intervals_status | profil.html:2754 | — | stan synchronizacji
notifications | js/odznaki-akcji.mjs:141 | — | powiadomienia starej aplikacji
nutrition_quotes | — | — | teksty aplikacji
odznaki_okna | — | — | okna reguł odznak
okienko_log | supabase/functions/okienko-raport-dane/index.ts:29 | — | dziennik asystenta
okienko_siec_cache | — | — | pamięć podręczna
okienko_ustawienia | — | — | ustawienie starej aplikacji
okienko_v2_konta | — | — | ustawienie starej aplikacji
okienko_v2_log | supabase/functions/okienko-raport-dane/index.ts:28 | — | dziennik asystenta
okienko_znaleziska | trener.html:5517 | — | pamięć podręczna
okladki_log | supabase/functions/okladki-imprez/index.ts:39 | — | licznik zużycia
pliki_do_usuniecia | supabase/functions/delete-account/index.ts:165 | — | kolejka sprzątania
profiles | zawodnik.html:3414 | — | powtarza nazwę i rolę. Rola z rejestracji nie jest dowodem
przepisy_zdjecia_licznik | — | — | licznik zużycia
push_subscriptions | supabase/functions/akcja-push/index.ts:25 | — | adresy powiadomień działają tylko w starej aplikacji
security_events | supabase/functions/detect-moment/index.ts:1226 | — | dziennik bezpieczeństwa
storage_cleanup_queue | supabase/functions/delete-account/index.ts:190 | — | kolejka sprzątania
wpisy_zdjecia_log | — | — | licznik zużycia

## sekret • 2

Tabela | Pierwsza referencja 51cdcf41 | Do paczki | Wyłączone lub powód
---|---|---|---
intervals_connections | — | — | tokeny zegarków. One łączy się własną aplikacją i pyta osobę o zgodę
intervals_credentials | supabase/functions/akcja-wyprawa-slad/index.ts:46 | — | tokeny zegarków. One łączy się własną aplikacją i pyta osobę o zgodę
