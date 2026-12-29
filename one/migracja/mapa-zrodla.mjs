// Mapa obecnej bazy BiegaMy.run. Każda tabela ma decyzję, a tabela wychodząca ze starej bazy także decyzję o każdej kolumnie.
// Nowa tabela lub kolumna bez decyzji zatrzymuje przejście. Lista pochodzi ze zrzutu uprawnień i migracji w repozytorium.
//
//   one       treść wchodzi do działających modułów One
//   historia  treść wchodzi do historii osoby w One, tylko do odczytu
//   zostaje   treść nie wychodzi ze starej bazy. Powód mówi dlaczego i co dalej
//   technika  pamięć podręczna, licznik albo dziennik techniczny
//   sekret    nigdy nie opuszcza starej bazy, w żadnej postaci
// 2: notatki po treningach i odpowiedzi trenera na nie zostają w starej bazie. Paczki z wcześniejszej mapy One nie wczyta.
// 3: przy treningu wychodzi znacznik startu treningowego i własny odnośnik osoby. Żadne z nich nie mówi o zdrowiu.
export const WERSJA_MAPY_ZRODLA=3
const slowa=s=>s.trim().split(/\s+/)
const wychodzi=(los,klucz,kolumny,pomijane={})=>Object.freeze({los,klucz:slowa(klucz),kolumny:slowa(kolumny),
  pomijane:Object.fromEntries(Object.entries(pomijane).flatMap(([powod,lista])=>slowa(lista).map(k=>[k,powod])))})
const bez=(los,powod)=>Object.freeze({los,powod})

const ZDROWIE='dane o zdrowiu: czekają na osobną zgodę osoby',KONTAKT='One nie zbiera tych danych',LOGOWANIE='zostaje w logowaniu BiegaMy.run',
  USTAWIENIA='ustawienie starej aplikacji',Z_ZEGARKA='One pobierze to ponownie z zegarka',WYGLAD='grafika starej aplikacji',MODEL='tekst napisany przez model',
  OCENA='ślad pracy moderatora',PLIK='prywatny plik osoby: zostaje u źródła do osobnej decyzji',TECHNIKA='pole techniczne',CUDZE='dane dziecka albo osoby bez konta',PIENIADZE='rozliczenia zostają u organizatora'

export const TABELE=Object.freeze({
  // Kto jest kim.
  'auth.users':wychodzi('one','id','id created_at banned_until deleted_at',{
    [LOGOWANIE]:`email encrypted_password phone raw_user_meta_data raw_app_meta_data instance_id aud role invited_at confirmation_token confirmation_sent_at recovery_token
      recovery_sent_at email_change_token_new email_change email_change_sent_at last_sign_in_at is_super_admin updated_at phone_confirmed_at phone_change phone_change_token
      phone_change_sent_at confirmed_at email_confirmed_at email_change_token_current email_change_confirm_status reauthentication_token reauthentication_sent_at is_sso_user is_anonymous`}),
  athletes:wychodzi('one','id',`id user_id full_name coach_id active created_at race_goals goal target_race target_date pb_5k pb_5k_year pb_10k pb_10k_year pb_half pb_half_year
    pb_marathon pb_marathon_year is_public intervals_connected_at`,{
    [KONTAKT]:'email phone date_of_birth gender city lat lon link_facebook link_garmin link_instagram link_strava',
    [ZDROWIE]:'hr_max hr_public tdee profile_data',
    [USTAWIENIA]:`auto_monthly_enabled auto_monthly_hour auto_report_day_of_week auto_report_enabled auto_report_hour email_reports_enabled last_auto_monthly_at last_auto_weekly_at
      morning_push_enabled morning_push_hour onboarding_done terms_accepted_at trasy_publiczne trasy_pytanie_at trasy_odpowiedz trasy_odpowiedz_at`,
    [WYGLAD]:'avatar_url okladka_scena',[MODEL]:'klaudiusz_brief',[TECHNIKA]:'f6_runner_key coach_message coach_message_at',
    [Z_ZEGARKA]:'intervals_athlete_id intervals_can_wellness intervals_can_write intervals_token_dead_at strava_athlete_id strava_connected_at strava_access_token strava_refresh_token strava_token_expires_at'}),
  coaches:wychodzi('one','id','id full_name created_at',{[WYGLAD]:'specialization avatar_url bio'}),
  prosby_trenera:wychodzi('one','id','id athlete_id coach_id status utworzono rozpatrzono'),
  blokady:wychodzi('one','blokujacy_id zablokowany_id','blokujacy_id zablokowany_id created_at'),
  // Treningi i plany. Notatka po treningu i odpowiedź trenera na nią mówią o samopoczuciu, więc zostają razem z nim.
  training_logs:wychodzi('one','id',`id athlete_id training_type distance_km duration pace elevation_gain logged_at created_at source external_source external_id
    external_type planned_training_id icu_zrodlo icu_urzadzenie casual_effort strava_link`,{
    [ZDROWIE]:'heart_rate feel comment coach_comment calories',[PLIK]:'attachment_url',
    [Z_ZEGARKA]:'cadence icu_load icu_intensity icu_stream_types icu_trainer gap_pace splits details',
    [WYGLAD]:'card_bg_url coach_gif',[TECHNIKA]:'read_by_coach training_id updated_at'}),
  trainings:wychodzi('one','id','id athlete_id coach_id date type distance_km duration_min pace heart_rate description notes steps status plan_source created_at',{
    [TECHNIKA]:'exercise_ref steps_version updated_at'}),
  training_plans:wychodzi('historia','id',`id athlete_id coach_id plan_type source status start_date end_date weeks_count target_race_date target_race_type target_time
    total_distance_km total_workouts created_at`,{
    [MODEL]:'ai_summary ai_warnings',[TECHNIKA]:`approved_at approved_by rejected_at rejection_reason generated_at baza_obnizona_km obnizona_od input_current_volume_km
      input_target_volume_km updated_at`}),
  training_plan_workouts:wychodzi('historia','id',`id plan_id date week_number day_of_week workout_type title description target_distance_km target_duration_min target_pace
    calendar_training_id`,{[TECHNIKA]:'inserted_into_calendar_at edited_by_coach target_hr_max target_hr_min target_hr_zone created_at updated_at'}),
  coach_workout_templates:wychodzi('historia','id','id coach_id name training_type distance_km target_pace target_hr description created_at',{[TECHNIKA]:'source used_count updated_at'}),
  coach_week_templates:wychodzi('historia','id','id coach_id name description total_distance_km created_at',{[TECHNIKA]:'source source_plan_id used_count updated_at'}),
  coach_week_template_workouts:wychodzi('historia','id','id week_template_id day_of_week title training_type distance_km target_pace target_hr description',{[TECHNIKA]:'created_at'}),
  // Odznaki, wydarzenia i wyniki.
  achievements:wychodzi('one','id','id athlete_id badge_id earned_at',{[TECHNIKA]:'created_at'}),
  races:wychodzi('one','id','id name date distance_km city place status url_organizer created_at',{
    [TECHNIKA]:'added_by signup_count time url_regulamin training_type impreza_klucz updated_at',[WYGLAD]:'cover_url cover_9x16_url'}),
  race_signups:wychodzi('one','id','id race_id athlete_id created_at',{[TECHNIKA]:'signed_up_at'}),
  wyniki_zgloszone:wychodzi('one','id','id athlete_id nazwa_imprezy data miejscowosc dystans_km czas_s race_id zrodlo stan oficjalny_czas_s created_at',{
    [TECHNIKA]:'impreza_klucz wpisal_user_id uwagi roznica_pct oficjalny_result_id dopasowano_at updated_at'}),
  // Społeczność.
  friendships:wychodzi('one','id','id requester_id addressee_id status created_at',{[TECHNIKA]:'updated_at'}),
  follows:wychodzi('one','id','id follower_id following_id created_at'),
  duels:wychodzi('one','id','id challenger_id opponent_id type status duration_days start_at end_at challenger_score opponent_score winner_id created_at',{[TECHNIKA]:'updated_at'}),
  wpisy:wychodzi('one','id','id athlete_id tresc zdjecie_sciezka zdjecie_status created_at ukryty_at',{[OCENA]:'zdjecie_ocenil zdjecie_ocena_at'}),
  wpisy_komentarze:wychodzi('one','id','id wpis_id athlete_id tresc created_at ukryty_at'),
  spolecznosc_brawa:wychodzi('one','id','id kto komu klucz utworzono'),
  messages:wychodzi('historia','id','id athlete_id sender body sent_at',{[TECHNIKA]:'read created_at updated_at',[PLIK]:'attachments'}),
  peer_messages:wychodzi('historia','id','id from_id to_id body sent_at',{[TECHNIKA]:'read'}),
  log_comments:wychodzi('historia','id','id log_id athlete_id body created_at'),
  log_reactions:wychodzi('historia','log_id athlete_id reaction_type','log_id athlete_id reaction_type',{[TECHNIKA]:'id created_at'}),
  // Akcje charytatywne.
  akcje:wychodzi('one','id','id slug nazwa start koniec cel_km cap_km_doba wystartowala_at testowa wyprawa_cel_km wyprawa_cel_nazwa wyprawa_dotarla_at',{
    [PIENIADZE]:'stawka_gr_filip url_zbiorki prog_domku_zl prog_wiezowca_zl firmy_zgloszenia kontakt_firmy',
    [CUDZE]:'imie_zbiorki wizerunek_zgoda wizerunek_url fabianek_postac_gra',
    [WYGLAD]:'plakat_url film_akcji_url koparka_postac koparka_url koparka_arkusz_url rowerzysta_wlaczony rowerzysta_opis magazyn_podpis muzyka filmy_progow',
    [TECHNIKA]:`okno_startu_od okno_startu_do wyprawa_athlete_ids konta_testowe created_at push_start_at push_zamkniecie_at data_zapowiedzi zapowiedz_zmiana_at data_zapowiedzi_po
      proba_sym_km cap_km_doba_wyprawa gra_aktywna gra_token_hash`}),
  akcja_biegi:wychodzi('one','id','id akcja_slug slug nazwa dzien_od dzien_do wynik_do dystanse_km status koniec_at zalicz_do',{
    [PIENIADZE]:'wsparcie_kwoty_zl',[WYGLAD]:'plakat_sciezka',[TECHNIKA]:'termin_zapasowy_od regulamin_wersja regulamin_od podsumowanie utworzono limit_dzieci'}),
  akcja_bieg_uczestnicy:wychodzi('one','id','id bieg_id konto_id rodzaj numer dystans_km dystans_wlasny_km wynik_log_id wynik_s wynik_dystans_km weryfikacja utworzono ukonczony_at wycofany_at',{
    [CUDZE]:'imie zgoda_imie oswiadczenie_rodzica_at',
    [TECHNIKA]:`regulamin_wersja regulamin_at zgoda_email ranking_zgoda_at zaliczony_przez odznaka wynik_wskazany wynik_usuniety_at wynik_usuniety_powod wynik_usuniety_przez weryfikacja_at
      weryfikacja_przez wynik_usuniete_treningi wynik_zamrozony`}),
  akcja_progi:wychodzi('one','akcja_id prog_km','akcja_id prog_km przekroczony_at',{[TECHNIKA]:'zrodlo'}),
  akcja_startujacy:wychodzi('one','akcja_id athlete_id','akcja_id athlete_id'),
  akcja_sponsorzy:wychodzi('historia','akcja_id athlete_id','akcja_id athlete_id stawka_gr',{[TECHNIKA]:'created_at'}),

  // Zostaje w starej bazie.
  wellness:bez('zostaje',ZDROWIE),injuries:bez('zostaje',ZDROWIE),nutrition_meals:bez('zostaje',ZDROWIE),nutrition_profiles:bez('zostaje',ZDROWIE),
  nutrition_profiles_cel_deficyt_kopia:bez('zostaje',ZDROWIE),athlete_intake_forms:bez('zostaje',ZDROWIE),daily_briefs:bez('zostaje',ZDROWIE),
  ai_reports:bez('zostaje','raporty modelu oparte także na zdrowiu: osoba może pobrać swoje przed zamknięciem starej bazy'),
  coach_athlete_notes:bez('zostaje','prywatne notatki trenera, bywają o zdrowiu. One ma na nie miejsce, ale przeniesienie czeka na decyzję o dawnych danych zdrowotnych'),
  zgody:bez('zostaje','dowód zgody zostaje przy systemie, w którym osoba ją wyraziła. One pyta od nowa'),
  trasy:bez('zostaje','ślad GPS zdradza miejsce zamieszkania. One tras nie zapisuje'),trasy_mapa:bez('zostaje','ślad GPS zdradza miejsce zamieszkania. One tras nie zapisuje'),
  strava_activities:bez('zostaje','dane pobrane ze Stravy nie wchodzą do One'),
  intervals_activities:bez('zostaje','surowa kopia u źródła. One pobierze ją z zegarka na nowo'),
  zgloszenia:bez('zostaje','trwające sprawy zamyka moderacja starej aplikacji'),komentarze_zgloszenia:bez('zostaje','trwające sprawy zamyka moderacja starej aplikacji'),
  moderacja_dziennik:bez('zostaje','dziennik decyzji zostaje przy systemie, w którym zapadły'),moderatorzy:bez('zostaje','moderatora wyznacza właściciel organizacji w One'),
  profile_posts:bez('zostaje','stara galeria zdjęć, zastąpiona wpisami'),delivered_moments:bez('zostaje',MODEL),plan_zmiany:bez('zostaje','wcześniejsze wersje planu. Przechodzi wersja obowiązująca'),
  akcja_cegielki:bez('zostaje','podziękowania z imienia dla osób, które wpłaciły. Pokazuje je strona akcji'),akcja_firmy:bez('zostaje','firmy wspierające. Pokazuje je strona akcji'),
  akcja_firmy_proby:bez('technika','limit prób formularza'),akcja_firmy_zgloszenia:bez('zostaje','zgłoszenia firm zostają u organizatora'),akcja_ulica:bez('zostaje','stan ulicy pokazuje strona akcji'),
  akcja_wyprawa_slad:bez('zostaje','ślad GPS wyprawy'),akcja_bieg_wyniki_org:bez('zostaje',CUDZE),akcja_bieg_zgody:bez('zostaje','dowód zgody zostaje przy systemie, w którym osoba ją wyraziła'),
  konkursy:bez('zostaje','konkurs zamyka się w starej aplikacji'),konkurs_zgloszenia:bez('zostaje','konkurs zamyka się w starej aplikacji'),
  gra_konto:bez('zostaje','gra działa dalej w starej aplikacji'),gra_pierwsze_cegly:bez('zostaje','gra działa dalej w starej aplikacji'),gra_podejrzane:bez('zostaje','gra działa dalej w starej aplikacji'),
  gra_rundy:bez('zostaje','gra działa dalej w starej aplikacji'),gra_wyniki:bez('zostaje','gra działa dalej w starej aplikacji'),game_scores:bez('zostaje','gra działa dalej w starej aplikacji'),
  radio_comments:bez('zostaje','radio działa dalej w starej aplikacji'),radio_likes:bez('zostaje','radio działa dalej w starej aplikacji'),radio_playlist_tracks:bez('zostaje','radio działa dalej w starej aplikacji'),
  radio_playlists:bez('zostaje','radio działa dalej w starej aplikacji'),radio_plays:bez('zostaje','radio działa dalej w starej aplikacji'),radio_tracks:bez('zostaje','radio działa dalej w starej aplikacji'),
  recipes:bez('zostaje','przepisy działają dalej w starej aplikacji'),recipe_favorites:bez('zostaje','przepisy działają dalej w starej aplikacji'),
  przepisy_reczne:bez('zostaje','przepisy działają dalej w starej aplikacji'),przepisy_ulubione:bez('zostaje','przepisy działają dalej w starej aplikacji'),
  okienko_pamiec:bez('zostaje','rozmowy z asystentem starej aplikacji'),okienko_v2_rozmowa:bez('zostaje','rozmowy z asystentem starej aplikacji'),
  czeslaw_testerzy:bez('zostaje','próby Wiesława'),czeslaw_zgloszenia:bez('zostaje','próby Wiesława'),plan_prosby:bez('zostaje','otwarte prośby zamyka trener w starej aplikacji'),

  // Technika.
  profiles:bez('technika','powtarza nazwę i rolę. Rola z rejestracji nie jest dowodem'),account_deletions_audit:bez('technika','usunięte konta rozpoznaje auth.users'),
  ai_alerts:bez('technika',MODEL),ai_cache:bez('technika',MODEL),ai_usage_log:bez('technika','licznik zużycia'),athletes_pb_backup_20260814:bez('technika','dawna kopia robocza'),
  backup_krok_a_20260814:bez('technika','dawna kopia robocza'),client_errors:bez('technika','dziennik błędów'),food_cache:bez('technika','pamięć podręczna'),
  food_database:bez('technika','baza produktów'),food_image_categories:bez('technika',WYGLAD),food_images:bez('technika',WYGLAD),generator_proby:bez('technika','licznik prób'),
  imprezy_okladki:bez('technika',WYGLAD),intervals_status:bez('technika','stan synchronizacji'),notifications:bez('technika','powiadomienia starej aplikacji'),
  nutrition_quotes:bez('technika','teksty aplikacji'),odznaki_okna:bez('technika','okna reguł odznak'),okienko_log:bez('technika','dziennik asystenta'),okienko_siec_cache:bez('technika','pamięć podręczna'),
  okienko_ustawienia:bez('technika',USTAWIENIA),okienko_v2_konta:bez('technika',USTAWIENIA),okienko_v2_log:bez('technika','dziennik asystenta'),okienko_znaleziska:bez('technika','pamięć podręczna'),
  okladki_log:bez('technika','licznik zużycia'),push_subscriptions:bez('technika','adresy powiadomień działają tylko w starej aplikacji'),security_events:bez('technika','dziennik bezpieczeństwa'),
  storage_cleanup_queue:bez('technika','kolejka sprzątania'),akcja_bieg_maile:bez('technika','kolejka listów'),akcja_bieg_treningi_po_koncu:bez('technika','znacznik rozliczenia'),
  akcja_filmy_obejrzane:bez('technika','znacznik obejrzenia'),akcja_ukryte:bez('technika',USTAWIENIA),dzis_nowe_konta:bez('technika',USTAWIENIA),dzis_ustawienia:bez('technika',USTAWIENIA),
  pliki_do_usuniecia:bez('technika','kolejka sprzątania'),przepisy_zdjecia_licznik:bez('technika','licznik zużycia'),wpisy_zdjecia_log:bez('technika','licznik zużycia'),

  intervals_credentials:bez('sekret','tokeny zegarków. One łączy się własną aplikacją i pyta osobę o zgodę'),
  intervals_connections:bez('sekret','tokeny zegarków. One łączy się własną aplikacją i pyta osobę o zgodę')
})
// Widoki niczego nie przechowują.
export const WIDOKI=Object.freeze(slowa('ai_usage_today public_athletes public_training_logs radio_comments_view radio_top radio_top_weekly'))
export const LOSY=Object.freeze(['one','historia','zostaje','technika','sekret'])
export const WYCHODZACE=Object.freeze(Object.entries(TABELE).filter(([,t])=>t.kolumny).map(([n])=>n))

// Rozbieżności prawdziwego schematu z mapą. kolumny: [{tabela, kolumna}] odczytane z information_schema.
export function rozbieznosci(kolumny){
  const jest=new Map()
  for(const {tabela,kolumna} of kolumny){if(!jest.has(tabela))jest.set(tabela,new Set());jest.get(tabela).add(kolumna)}
  const lista=[]
  for(const [t,ma] of jest){
    if(WIDOKI.includes(t))continue
    const d=TABELE[t]
    if(!d){lista.push({tabela:t,kolumna:null,problem:'tabela bez decyzji'});continue}
    if(!d.kolumny)continue
    for(const k of ma)if(!d.kolumny.includes(k)&&!Object.hasOwn(d.pomijane,k))lista.push({tabela:t,kolumna:k,problem:'kolumna bez decyzji'})
  }
  for(const t of WYCHODZACE){
    if(!jest.has(t)){lista.push({tabela:t,kolumna:null,problem:'brak tabeli, którą mapa każe przenieść'});continue}
    for(const k of TABELE[t].kolumny)if(!jest.get(t).has(k))lista.push({tabela:t,kolumna:k,problem:'brak kolumny, którą mapa każe przenieść'})
  }
  return lista
}
