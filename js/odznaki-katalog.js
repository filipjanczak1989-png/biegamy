/* KATALOG ODZNAK — JEDYNA lista (blizna-484, 3.12.2026).
   Do 3.12 żyły dwie kopie: odznaki.html (144) i zawodnik.html (123, bez 21 pozycji bez_reguly; 10 wspólnych miało tam inną flagę).
   Teraz lista jest TU, a obie strony (i wyzwania.html, dla obrazów) dołączają ten plik przed swoimi skryptami. Klasyczny skrypt:
   `const BADGES` trafia do globalnego zakresu leksykalnego, więc widzą je skrypty niżej na stronie i moduły (js/dzis-nowy.mjs,
   js/spolecznosc-nowa.mjs przez typeof BADGES). Drugiej kopii pilnuje tests/blizna-484. Kopię nazw dla funkcji Edge
   (supabase/functions/_shared/odznaki-nazwy.mjs) robi tools/kopie-okienka.js Z TEGO PLIKU.

   GRAFIKI (decyzja Filipa 3.12): nowe grafiki w stylu BiegaMy leżą w assets/ui/odznaki/<plik>-<96|144|256>.webp (256 tylko do arkusza
   odznaki, 120 px na ekranie). Odznaka bez nowej grafiki bierze starą z biegamy-assets/badges/<id>.webp (zapas). W BM_ODZNAKI_GRAFIKI
   są mapowania z planszy 3.12: 31 pewnych (blizna-484) + 8 przyjętych przez Filipa 3.12 02:05 i poranek_5 (484b).
   RODZINY: progi jednej odznaki ze WSPÓLNĄ nową grafiką. Poziom = mała kolorowa WSTĄŻKA z numerem pod obrazkiem (brąz, srebro, złoto,
   platyna; dalej platyna z kolejnym numerem) — decyzja Filipa 3.12 02:05 zamiast pierścienia, bo grafiki mają własną obwódkę (484b).
   Rodziny z osobną grafiką na każdy próg (dystans 5/10/21/42, seria 7/30) nie mają wstążki. */
/* 07.10.2026: pozycje z `bez_reguly:true` NIE są pokazywane — silnik nie ma dla nich reguły, więc
   katalog obiecywałby cel, którego nie da się osiągnąć (spec odznaki-katalog-vs-silnik: „obietnica
   bez pokrycia"). Definicje ZOSTAJĄ (ikony, nazwy, decyzja o dopisaniu reguł jest produktowa).
   Gdy reguła powstanie w zawodnik.html — zdjąć flagę w TYM SAMYM commicie.

   PARY DUPLIKATÓW — POMIAR achievements 7.10.2026 (tools/pomiar-odznaki-pary-i-bez-reguly.sql, Filip):
   · 3_z_rzedu 31 przyznań / 3_dni_pod_rzad 27 — obie strony mają regułę i są przyznawane → OBIE ZOSTAJĄ widoczne;
   · bez_dnia_przerwy 1 / 30_dni_challenge 1 — jw., obie zostają;
   · dystans_2000/2000km_total, nocny_wojownik/sowa, early_bird/wczesny_ptak, nie_ma_wymowek/deszcz,
     nowy_rekord/pb_run, negative_split/tempo_negatyw — strona bez reguły ma 0 przyznań (zapytanie 3 = 0 wierszy)
     i jest ukryta flagą bez_reguly; nic ponad to nie ruszamy (decyzja Filipa 7.10).
   · 31 „bez reguły" (w tym stare id maratończyk/gaduła): 0 przyznań → zmiana id na ASCII tylko tu w katalogu,
     migracja przepinająca achievements NIEPOTRZEBNA (usunięta z drzewa 7.10).
   · 33 tylko-silnik: 26 przyznawanych, 7 nigdy — wszystkie widoczne (definicje mają regułę w zawodnik.html). */
const BADGES = [
  // PODSTAWOWE
  {id:'pierwszy_krok',   name:'Pierwszy krok',      desc:'Zapisz pierwszy trening',         rarity:'common',   cat:'Podstawowe'},
  {id:'wracam_do_gry',   name:'Wracam do gry',       desc:'Powrót po 7 dniach przerwy',      rarity:'common',   cat:'Podstawowe'},
  {id:'3_z_rzedu',       name:'3 z rzędu',           desc:'3 dni treningów z rzędu',         rarity:'common',   cat:'Podstawowe'},
  {id:'pierwsze_10km',   name:'Pierwsze 10 km',      desc:'10 km łącznie',                   rarity:'common',   cat:'Podstawowe'},
  {id:'plan_ukonczony',  name:'Plan ukończony',      desc:'Ukończ swój pierwszy plan',       rarity:'common',   cat:'Podstawowe', bez_reguly:true},
  // KONSYSTENCJA
  {id:'streak_7',        name:'Streak 7',            desc:'7 dni treningów z rzędu',         rarity:'rare',     cat:'Konsystencja'},
  {id:'streak_30',       name:'Streak 30',           desc:'30 dni treningów z rzędu',        rarity:'epic',     cat:'Konsystencja'},
  {id:'streak_100',      name:'Streak 100',          desc:'100 dni treningów z rzędu',       rarity:'legendary',cat:'Konsystencja'},
  {id:'nie_zatrzymuje',  name:'Nie zatrzymuję się',  desc:'10 zapisanych treningów',          rarity:'rare',     cat:'Konsystencja'},
  {id:'rutyna_mistrza',  name:'Rutyna mistrza',      desc:'4 treningi/tydzień przez 4 tygodnie',rarity:'epic', cat:'Konsystencja'},
  // DYSTANS
  {id:'dystans_50',      name:'50 km',               desc:'50 km łącznie',                   rarity:'common',   cat:'Dystans'},
  {id:'dystans_100',     name:'100 km',              desc:'100 km łącznie',                  rarity:'common',   cat:'Dystans'},
  {id:'dystans_250',     name:'250 km',              desc:'250 km łącznie',                  rarity:'rare',     cat:'Dystans'},
  {id:'dystans_500',     name:'500 km',              desc:'500 km łącznie',                  rarity:'rare',     cat:'Dystans'},
  {id:'dystans_1000',    name:'1000 km',             desc:'1000 km łącznie',                 rarity:'epic',     cat:'Dystans'},
  {id:'dystans_2000',    name:'2000 km',             desc:'2000 km łącznie',                 rarity:'legendary',cat:'Dystans'},
  {id:'dystans_5000',    name:'5000 km — LEGEND',    desc:'5000 km łącznie',                 rarity:'legendary',cat:'Dystans'},
  // PERFORMANCE
  {id:'tempo_killer',    name:'Tempo killer',        desc:'Ukończ trening tempowy',          rarity:'rare',     cat:'Performance'},
  {id:'interwalowiec',   name:'Interwałowiec',       desc:'5 treningów interwałowych',       rarity:'rare',     cat:'Performance'},
  {id:'nowy_rekord',     name:'Nowy rekord',         desc:'Pobij rekord życiowy',            rarity:'epic',     cat:'Performance', bez_reguly:true},
  {id:'negative_split',  name:'Negative split',      desc:'Druga połowa szybciej',           rarity:'epic',     cat:'Performance', bez_reguly:true},
  // KLIMAT
  {id:'nocny_wojownik',  name:'Nocny wojownik',      desc:'Trening po 22:00 (z zegarka)',     rarity:'rare',     cat:'Klimat'},
  {id:'early_bird',      name:'Early bird',          desc:'Trening przed 6:00 (z zegarka)',   rarity:'rare',     cat:'Klimat'},
  {id:'nie_ma_wymowek',  name:'Nie ma wymówek',      desc:'Trening w deszczu',               rarity:'rare',     cat:'Klimat', bez_reguly:true},
  {id:'lodowy_biegacz',  name:'Lodowy biegacz',      desc:'Trening poniżej 0°C',             rarity:'epic',     cat:'Klimat', bez_reguly:true},
  // MENTAL
  {id:'silna_glowa',     name:'Silna głowa',         desc:'Trening mimo zmęczenia',          rarity:'rare',     cat:'Mental', bez_reguly:true},
  {id:'bez_wymowek',     name:'Bez wymówek',         desc:'5 dni bez pominięcia',            rarity:'rare',     cat:'Mental'},
  {id:'powrot_silniejszy',name:'Powrót silniejszy',  desc:'Powrót po 14 dniach przerwy',      rarity:'rare',     cat:'Mental'},
  // TYGODNIOWE
  {id:'tydzien_mocy',    name:'Tydzień mocy',        desc:'3 treningi w tygodniu',           rarity:'common',   cat:'Tygodniowe'},
  {id:'5_dni_ruchu',     name:'5 dni ruchu',         desc:'5 dni z treningiem w tygodniu',    rarity:'rare',     cat:'Tygodniowe'},
  {id:'weekend_runner',  name:'Weekend runner',      desc:'2 treningi w weekend',            rarity:'common',   cat:'Tygodniowe'},
  {id:'szybki_tydzien',  name:'Szybki tydzień',      desc:'2 akcenty w tygodniu: tempo lub interwały', rarity:'rare',     cat:'Tygodniowe'},
  {id:'interwalowy_tydz',name:'Interwałowy tydzień', desc:'2 treningi interwałowe',          rarity:'rare',     cat:'Tygodniowe'},
  {id:'mieszany_ogien',  name:'Mieszany ogień',      desc:'Easy + tempo + interwał',         rarity:'rare',     cat:'Tygodniowe'},
  {id:'20km_tydzien',    name:'20 km / tydzień',     desc:'20 km w jednym tygodniu',         rarity:'common',   cat:'Tygodniowe'},
  {id:'40km_tydzien',    name:'40 km / tydzień',     desc:'40 km w jednym tygodniu',         rarity:'rare',     cat:'Tygodniowe'},
  {id:'60km_tydzien',    name:'60 km / tydzień',     desc:'60 km w jednym tygodniu',         rarity:'epic',     cat:'Tygodniowe'},
  {id:'80km_tydzien',    name:'80+ km / tydzień',    desc:'80 km w jednym tygodniu',         rarity:'legendary',cat:'Tygodniowe'},
  {id:'bez_skipa',       name:'Bez skipa',           desc:'4 dni treningu w tygodniu, bez przerwy ponad 2 dni', rarity:'rare',     cat:'Tygodniowe'},
  {id:'3_dni_pod_rzad',  name:'3 dni pod rząd',      desc:'3 dni treningów z rzędu',         rarity:'common',   cat:'Tygodniowe'},
  {id:'forma_rosnie',    name:'Forma rośnie',        desc:'4 treningi w tygodniu',           rarity:'rare',     cat:'Tygodniowe'},
  // MIESIĘCZNE
  {id:'50km_miesiaca',   name:'50 km miesiąca',      desc:'50 km w jednym miesiącu',         rarity:'common',   cat:'Miesięczne'},
  {id:'100km_miesiaca',  name:'100 km miesiąca',     desc:'100 km w jednym miesiącu',        rarity:'rare',     cat:'Miesięczne'},
  {id:'200km_miesiaca',  name:'200 km miesiąca',     desc:'200 km w jednym miesiącu',        rarity:'epic',     cat:'Miesięczne'},
  {id:'300km_miesiaca',  name:'300+ km miesiąca',    desc:'300 km w jednym miesiącu',        rarity:'legendary',cat:'Miesięczne'},
  {id:'15_treningow',    name:'15 treningów',        desc:'15 treningów w miesiącu',         rarity:'rare',     cat:'Miesięczne'},
  {id:'20_treningow',    name:'20 treningów',        desc:'20 treningów w miesiącu',         rarity:'epic',     cat:'Miesięczne'},
  {id:'25_treningow',    name:'25 treningów',        desc:'25 treningów w miesiącu',         rarity:'legendary',cat:'Miesięczne'},
  {id:'maraton_m',       name:'Maraton miesiąca',    desc:'42 km łącznie w miesiącu',        rarity:'rare',     cat:'Miesięczne'},
  {id:'ultra_m',         name:'Ultra miesiąca',      desc:'150 km w miesiącu',                rarity:'epic',     cat:'Miesięczne'},
  // SPOŁECZNOŚĆ
  {id:'pierwszy_koment', name:'Pierwszy komentarz',  desc:'Napisz swój pierwszy komentarz',  rarity:'common',   cat:'Społeczność'},
  {id:'motywator',       name:'Motywator',           desc:'10 reakcji od innych',            rarity:'rare',     cat:'Społeczność', bez_reguly:true},
  {id:'lider',           name:'Lider',               desc:'Top tygodnia',                    rarity:'epic',     cat:'Społeczność', bez_reguly:true},
  {id:'wsparcie',        name:'Wsparcie',            desc:'20 lajków od innych',             rarity:'rare',     cat:'Społeczność', bez_reguly:true},
  // HARDCORE
  {id:'bez_dnia_przerwy',name:'Bez dnia przerwy 30', desc:'30 dni bez przerwy',              rarity:'legendary',cat:'Hardcore'},
  {id:'ultra_mindset',   name:'Ultra mindset',       desc:'6h biegu / ultra',                rarity:'legendary',cat:'Hardcore', bez_reguly:true},
  {id:'granice',         name:'Granice nie istnieją',desc:'250 km w miesiącu',                rarity:'legendary',cat:'Hardcore'},
  // SEZONOWE
  {id:'swiateczny',      name:'Świąteczny biegacz',  desc:'Trening w Święta',                rarity:'rare',     cat:'Sezonowe'},
  {id:'nowy_rok',        name:'Nowy rok — nowy ja',  desc:'Trening 1 stycznia',              rarity:'rare',     cat:'Sezonowe'},
  {id:'letnia_forma',    name:'Letnia forma',        desc:'Trening w lecie',                 rarity:'common',   cat:'Sezonowe'},
  {id:'zimowy_wojownik', name:'Zimowy wojownik',     desc:'Trening zimą',                    rarity:'rare',     cat:'Sezonowe'},
  {id:'7_dni_challenge', name:'7 dni challenge',     desc:'7 dni bez przerwy',               rarity:'rare',     cat:'Sezonowe'},
  {id:'14_dni_challenge',name:'14 dni challenge',    desc:'14 dni bez przerwy',              rarity:'epic',     cat:'Sezonowe'},
  {id:'30_dni_challenge',name:'30 dni challenge',    desc:'30 dni bez przerwy',              rarity:'legendary',cat:'Sezonowe'},

  // ── Nowe: Tempo ─────────────────────────────────────
  {id:'sub_5min_km',     name:'Sub 5:00/km',         desc:'Trening ze średnim tempem poniżej 5:00/km', rarity:'rare',     cat:'Performance'},
  {id:'sub_4min_km',     name:'Sub 4:00/km',         desc:'Trening ze średnim tempem poniżej 4:00/km', rarity:'epic',     cat:'Performance'},
  {id:'sub_3_30_km',     name:'Sub 3:30/km',         desc:'Trening ze średnim tempem poniżej 3:30/km', rarity:'legendary',cat:'Performance'},
  {id:'tempo_negatyw',   name:'Negative split',      desc:'Druga połowa szybsza od pierwszej',         rarity:'rare',     cat:'Performance', bez_reguly:true},
  {id:'mistrz_tempa',    name:'Mistrz tempa',        desc:'5 treningów tempo w miesiącu',              rarity:'epic',     cat:'Performance'},

  // ── Nowe: Dystansowe ─────────────────────────────────
  {id:'pierwsza_5tka',   name:'Pierwsza piątka',     desc:'Pierwsze 5 km w jednym treningu',           rarity:'common',   cat:'Dystans'},
  {id:'dwucyfrowy',      name:'Dwucyfrowy',          desc:'Pierwszy bieg 10 km+',                      rarity:'common',   cat:'Dystans'},
  {id:'half_marathon',   name:'Półmaratończyk',      desc:'21 km w jednym treningu',                   rarity:'epic',     cat:'Dystans'},
  {id:'maratonczyk',     name:'Maratończyk',         desc:'42 km w jednym treningu',                   rarity:'legendary',cat:'Dystans', bez_reguly:true},
  {id:'ultra',           name:'Ultra',               desc:'50 km+ w jednym treningu',                  rarity:'legendary',cat:'Dystans'},
  {id:'2000km_total',    name:'2000 km',             desc:'2000 km łącznie',                           rarity:'legendary',cat:'Dystans', bez_reguly:true},

  // ── Nowe: Pora dnia ──────────────────────────────────
  {id:'wczesny_ptak',    name:'Wczesny ptak',        desc:'Trening przed 6:00',                        rarity:'rare',     cat:'Klimat', bez_reguly:true},
  {id:'sowa',            name:'Sowa',                desc:'Trening po 22:00',                          rarity:'rare',     cat:'Klimat', bez_reguly:true},
  {id:'poranek_5',       name:'Poranek',             desc:'5 treningów przed 7:00',                    rarity:'epic',     cat:'Klimat', bez_reguly:true},
  {id:'noc_marathon',    name:'Nocny maratończyk',   desc:'10 treningów po 22:00',                     rarity:'epic',     cat:'Klimat', bez_reguly:true},

  // ── Nowe: Pogoda ─────────────────────────────────────
  {id:'mroz',            name:'Lodowate stopy',      desc:'Trening w temp. poniżej 0°C',               rarity:'rare',     cat:'Klimat', bez_reguly:true},
  {id:'upal',            name:'Wojownik upału',      desc:'Trening w temp. powyżej 30°C',              rarity:'rare',     cat:'Klimat', bez_reguly:true},
  {id:'deszcz',          name:'Deszczowy bohater',   desc:'Trening w deszczu',                         rarity:'common',   cat:'Klimat', bez_reguly:true},
  {id:'snieg',           name:'Śnieżny żołnierz',    desc:'Trening w śniegu',                          rarity:'rare',     cat:'Klimat', bez_reguly:true},

  // ── Nowe: Społeczność ────────────────────────────────
  {id:'pierwszy_kumpel', name:'Pierwszy kumpel',     desc:'Pierwsza zaakceptowana znajomość',          rarity:'common',   cat:'Społeczność'},
  {id:'krag_5',          name:'Krąg 5',              desc:'5 znajomych',                               rarity:'common',   cat:'Społeczność'},
  {id:'krag_25',         name:'Krąg 25',             desc:'25 znajomych',                              rarity:'rare',     cat:'Społeczność'},
  {id:'krag_50',         name:'Krąg 50',             desc:'50 znajomych',                              rarity:'epic',     cat:'Społeczność'},
  {id:'pierwsza_wiad',   name:'Pierwsza wiadomość',  desc:'Pierwsza wiadomość do trenera',             rarity:'common',   cat:'Społeczność', bez_reguly:true},
  {id:'gadula',          name:'Gaduła',              desc:'100 wiadomości łącznie',                    rarity:'rare',     cat:'Społeczność', bez_reguly:true},

  // ── Nowe: Posty ───────────────────────────────────────
  {id:'pierwszy_post',   name:'Pierwszy post',       desc:'Dodaj pierwszy post na profilu',            rarity:'common',   cat:'Społeczność', bez_reguly:true},
  {id:'10_postow',       name:'10 postów',           desc:'10 postów na profilu',                      rarity:'rare',     cat:'Społeczność', bez_reguly:true},
  {id:'cytat_dnia',      name:'Filozof',             desc:'Dodaj 5 cytatów',                           rarity:'rare',     cat:'Społeczność', bez_reguly:true},

  // ── Nowe: Tygodniowe ─────────────────────────────────
  {id:'tydzien_50km',    name:'Tydzień 50 km',       desc:'50 km w jednym tygodniu',                   rarity:'rare',     cat:'Tygodniowe'},
  {id:'tydzien_100km',   name:'Tydzień 100 km',      desc:'100 km w jednym tygodniu',                  rarity:'epic',     cat:'Tygodniowe'},
  {id:'tydzien_150km',   name:'Tydzień 150 km',      desc:'150 km w jednym tygodniu',                  rarity:'legendary',cat:'Tygodniowe'},

  // ── Nowe: Konsystencja ──────────────────────────────
  {id:'streak_50',       name:'Streak 50',           desc:'50 dni z rzędu',                            rarity:'epic',     cat:'Konsystencja'},
  {id:'streak_365',      name:'Rok bez przerwy',     desc:'365 dni z rzędu',                           rarity:'legendary',cat:'Konsystencja'},
  {id:'4_w_tygodniu',    name:'4 razy w tygodniu',   desc:'4 treningi w jednym tygodniu',              rarity:'common',   cat:'Konsystencja'},
  {id:'6_w_tygodniu',    name:'6 razy w tygodniu',   desc:'6 treningów w jednym tygodniu',             rarity:'rare',     cat:'Konsystencja'},

  // ── Nowe: Mental ─────────────────────────────────────
  {id:'po_kontuzji',     name:'Phoenix',             desc:'Powrót po 30 dniach przerwy',               rarity:'rare',     cat:'Mental'},
  {id:'kiepski_dzien',   name:'Mimo wszystko',       desc:'Trening po oznaczeniu nastroju jako "źle"', rarity:'rare',     cat:'Mental'},
  {id:'7_usmiechow',     name:'Optymista',           desc:'7 treningów z nastrojem "dobrze"',          rarity:'common',   cat:'Mental'},

  // ── Nowe: Wyzwania ──────────────────────────────────
  {id:'pierwsze_wyzwanie',name:'Pierwsze wyzwanie',  desc:'Ukończ pierwsze wyzwanie',                  rarity:'common',   cat:'Wyzwania', bez_reguly:true},
  {id:'5_wyzwan',        name:'Łowca wyzwań',        desc:'Ukończ 5 wyzwań',                           rarity:'rare',     cat:'Wyzwania', bez_reguly:true},
  {id:'10_wyzwan',       name:'Mistrz wyzwań',       desc:'Ukończ 10 wyzwań',                          rarity:'epic',     cat:'Wyzwania', bez_reguly:true},
  // #100kmDlaKasi — reguły przyznawania żyją w zawodnik.html (WYZWANIA).
  // Ten plik tylko WYŚWIETLA; wpis musi istnieć w obu, inaczej odznaka
  // będzie przyznawana i niewidoczna albo widoczna i nieprzyznawalna.
  {id:'100km_wrzesien_2026', name:'100 km dla Kasi', desc:'100 km między 1 a 20 września 2026',        rarity:'epic',     cat:'Wyzwania'},
  {id:'razem_wrzesien_2026', name:'Razem',           desc:'Przebiegnij choć 1 km dla Kasi',            rarity:'common',   cat:'Wyzwania'},

  // ── Nowe: Starty ─────────────────────────────────────
  {id:'pierwszy_start',  name:'Pierwszy start',      desc:'Zapisz się na pierwsze zawody',             rarity:'common',   cat:'Starty'},
  {id:'5_startow',       name:'Bywalec startów',     desc:'Ukończ 5 zawodów',                          rarity:'rare',     cat:'Starty', bez_reguly:true},
  {id:'pb_run',          name:'Nowy rekord',         desc:'Pobicie życiówki',                          rarity:'epic',     cat:'Starty', bez_reguly:true},

  /* ── 07.10.2026: 33 odznaki, które SILNIK (zawodnik.html _checkBadgeRules) przyznawał od miesięcy,
     a katalog ich nie pokazywał — ludzie mieli je w achievements i nie widzieli w tym ekranie.
     Treść 1:1 z zawodnik.html (opis = warunek z reguły). Kategorie Tempo / Specjalne / Sekretne
     są nowe dla katalogu; `hidden:true` = w siatce niezdobytych pokazuje się „?".
     ⚠️ KOPIA pod bramką: tests/blizna-40-katalog-odznak-jedna-prawda.test.js porównuje oba pliki. */
  {id:'gorace_tempo',     name:'Gorące tempo',        desc:'Bieg 5+ km poniżej 5:00/km',         rarity:'rare',     cat:'Tempo'},
  {id:'sub_25',           name:'Sub-25',              desc:'5 km poniżej 25 minut',              rarity:'rare',     cat:'Tempo'},
  {id:'sub_50',           name:'Sub-50',              desc:'10 km poniżej 50 minut',             rarity:'epic',     cat:'Tempo'},
  {id:'sub_2',            name:'Sub-2',               desc:'Półmaraton poniżej 2 godzin',        rarity:'epic',     cat:'Tempo'},
  {id:'sub_4',            name:'Sub-4',               desc:'Maraton poniżej 4 godzin',           rarity:'epic',     cat:'Tempo'},
  {id:'maszyna_biegania', name:'Maszyna do biegania', desc:'10 treningów < 5:00/km',             rarity:'epic',     cat:'Tempo'},
  {id:'pierwszy_fan',         name:'Pierwszy fan',         desc:'Pierwszy follow',                       rarity:'common',   cat:'Społeczność'},
  {id:'stary_druh',           name:'Stary druh',           desc:'1 rok obserwacji znajomego',            rarity:'rare',     cat:'Społeczność'},
  {id:'coach_whisperer',      name:'Coach Whisperer',      desc:'50 wiadomości do trenera',              rarity:'rare',     cat:'Społeczność'},
  {id:'spam_friend',          name:'Spam Friend',          desc:'100 wiadomości do znajomego',           rarity:'epic',     cat:'Społeczność'},
  {id:'pliszka',              name:'Pliszka',              desc:'Pierwsza akceptacja zaproszenia',       rarity:'common',   cat:'Społeczność'},
  {id:'pierwszy_pojedynek',   name:'Pierwszy pojedynek',   desc:'Wyzwij znajomego 1v1',                  rarity:'common',   cat:'Społeczność'},
  {id:'zwyciezca_pojedynku',  name:'Zwycięzca pojedynku',  desc:'Wygraj 1v1',                            rarity:'rare',     cat:'Społeczność'},
  {id:'mistrz_pojedynkow',    name:'Mistrz pojedynków',    desc:'Wygraj 10 razy 1v1',                    rarity:'epic',     cat:'Społeczność'},
  {id:'maraton_dni',           name:'Maraton dni',           desc:'1 trening dziennie 26 dni',                  rarity:'epic',     cat:'Specjalne'},
  {id:'mr_13',                 name:'Mr/Ms 13',              desc:'13 km w piątek 13.',                         rarity:'legendary',cat:'Specjalne', hidden:true},
  {id:'pi_day',                name:'Pi day',                desc:'3.14 km dokładnie',                          rarity:'rare',     cat:'Specjalne', hidden:true},
  {id:'maraton_tygodnia',      name:'Maraton tygodnia',      desc:'42 km w tygodniu',                           rarity:'rare',     cat:'Specjalne'},
  {id:'polmaraton_tydz',       name:'Półmaratoński tydzień', desc:'21 km w tygodniu',                           rarity:'common',   cat:'Specjalne'},
  {id:'setka_dokladna',        name:'Setka',                 desc:'Dokładnie 100 km łącznie ±0.5',              rarity:'rare',     cat:'Specjalne', hidden:true},
  {id:'easy_rider',            name:'Easy Rider',            desc:'20 treningów typu "Spokojny"',               rarity:'rare',     cat:'Specjalne'},
  {id:'rakieta',               name:'Rakieta',               desc:'Szybsze tempo niż w poprzednim tygodniu',    rarity:'common',   cat:'Specjalne'},
  {id:'czterolistna_koniczyna',name:'Czterolistna koniczyna',desc:'4 treningi 4 dni z rzędu',                   rarity:'rare',     cat:'Specjalne', hidden:true},
  {id:'solo_artist',           name:'Solo Artist',           desc:'Trening dłuższy niż 2 godziny',              rarity:'rare',     cat:'Specjalne'},
  {id:'tylko_jeden',           name:'Tylko jeden',           desc:'Trening dokładnie 1 km',                     rarity:'common',   cat:'Specjalne', hidden:true},
  {id:'dzien_kobiet',          name:'Dzień Kobiet',          desc:'Bieg 8 marca',                               rarity:'rare',     cat:'Specjalne', hidden:true},
  {id:'walentynki_solo',       name:'Walentynki solo',       desc:'Bieg 14 lutego',                             rarity:'rare',     cat:'Specjalne', hidden:true},
  {id:'urodzinowy_run',        name:'Urodzinowy run',        desc:'Bieg w dniu urodzin',                        rarity:'epic',     cat:'Specjalne', hidden:true},
  {id:'easter_egg',           name:'Easter Egg',           desc:'Kliknij logo BiegaMy 7 razy w 5 sekund', rarity:'legendary', cat:'Sekretne', hidden:true},
  /* z_bazy: odznakę nadaje wyłącznie baza (migracja/funkcja); zapis z przeglądarki pomija wyzwalacz achievements_chronione (21.11.2026) */
  {id:'pierwsza_z_pierwszych',name:'Pierwsza z pierwszych',desc:'Konto z pierwszych miesięcy BiegaMy',     rarity:'legendary', cat:'Sekretne', hidden:true, z_bazy:true},
  {id:'pionier_biegamy',      name:'Pionier BiegaMy',      desc:'Konto założone w 2026 — pierwszym roku BiegaMy', rarity:'rare', cat:'Sekretne', hidden:true, z_bazy:true},
  {id:'wieczny_optymista',    name:'Wieczny optymista',    desc:'10 treningów oznaczonych "good feel"',   rarity:'rare',      cat:'Sekretne', hidden:true},
  {id:'swiety_mikolaj',       name:'Święty Mikołaj',       desc:'Bieg 6 grudnia',                         rarity:'rare',      cat:'Sekretne', hidden:true},
  {id:'dzien_biegacza',       name:'Dzień Biegacza',       desc:'Bieg 1 czerwca',                         rarity:'rare',      cat:'Sekretne', hidden:true},
];

const BM_ODZNAKI_GRAFIKI = {
  '100km_miesiaca': 'dystans-100-w-miesiacu',
  '100km_wrzesien_2026': 'polska-charytatywne-100',
  '5_dni_ruchu': 'wyzwania-5-w-tygodniu',
  '7_usmiechow': 'plan-odczucie',
  'bez_dnia_przerwy': 'wyzwania-codziennie-miesiac',
  '5_startow': 'starty-5-startow',
  'deszcz': 'pogoda-deszcz',
  'dwucyfrowy': 'dystans-10',
  'dystans_1000': 'dystans-1000',
  'dystans_500': 'dystans-500',
  'early_bird': 'regularnosc-ranny-ptaszek',
  'half_marathon': 'dystans-21',
  'interwalowiec': 'teren-interwaly',
  'maraton_m': 'wyzwania-maraton-w-miesiacu',
  'maratonczyk': 'dystans-42',
  'mroz': 'pogoda-mroz',
  'negative_split': 'teren-negative-split',
  'nocny_wojownik': 'regularnosc-nocny-marek',
  'nowy_rekord': 'teren-rekord',
  'nowy_rok': 'pogoda-pierwszy-w-roku',
  'pierwsza_5tka': 'dystans-5',
  'pierwszy_krok': 'dystans-pierwszy-bieg',
  'pierwszy_kumpel': 'spolecznosc-pierwszy-znajomy',
  'pierwszy_start': 'starty-pierwszy-start',
  'plan_ukonczony': 'plan-plan-ukonczony',
  'pliszka': 'spolecznosc-zaproszenie',
  'poranek_5': 'dystans-poranny-rekord',
  'razem_wrzesien_2026': 'spolecznosc-razem',
  'rutyna_mistrza': 'regularnosc-4-tygodnie',
  'snieg': 'pogoda-snieg',
  'streak_30': 'regularnosc-seria-30',
  'streak_7': 'regularnosc-seria-7',
  'sub_5min_km': 'teren-szybkosc',
  'swiateczny': 'pogoda-swiateczny',
  'tempo_killer': 'teren-tempo',
  'ultra': 'dystans-50',
  'upal': 'pogoda-upal',
  'urodzinowy_run': 'wyzwania-urodziny',
  'weekend_runner': 'regularnosc-weekendowy',
  'wracam_do_gry': 'regularnosc-powrot'
};
/* Rodzina = lista id od najniższego progu. Grafika rodziny = pierwsza zmapowana w BM_ODZNAKI_GRAFIKI. */
const BM_ODZNAKI_RODZINY = {
  powrot: ['wracam_do_gry', 'powrot_silniejszy', 'po_kontuzji'],   // powrót po 7 / 14 / 30 dniach przerwy
  tempo: ['sub_5min_km', 'sub_4min_km', 'sub_3_30_km'],            // średnie tempo poniżej 5:00 / 4:00 / 3:30 (grafika bez cyfr)
  krag: ['pierwszy_kumpel', 'krag_5', 'krag_25', 'krag_50']       // 1 / 5 / 25 / 50 znajomych (grafika bez cyfr)
};
(function (w) {
  var STARY = 'https://filipjanczak1989-png.github.io/biegamy-assets/badges/', NOWY = 'assets/ui/odznaki/';
  var POZIOMY = [['brąz', '#b87333'], ['srebro', '#c4cbd3'], ['złoto', '#e8b93b'], ['platyna', '#a9e0ec']];
  function rodzina(id) {
    for (var k in BM_ODZNAKI_RODZINY) { var r = BM_ODZNAKI_RODZINY[k], i = r.indexOf(id); if (i >= 0) return { lista: r, i: i }; }
    return null;
  }
  function plik(id) {
    if (Object.prototype.hasOwnProperty.call(BM_ODZNAKI_GRAFIKI, id)) return BM_ODZNAKI_GRAFIKI[id];
    var r = rodzina(id);
    if (r) for (var j = 0; j < r.lista.length; j++) if (Object.prototype.hasOwnProperty.call(BM_ODZNAKI_GRAFIKI, r.lista[j])) return BM_ODZNAKI_GRAFIKI[r.lista[j]];
    return null;
  }
  /** Adres obrazka odznaki dla wyświetlanego boku (px CSS): nowa grafika z repo albo stara z biegamy-assets. */
  w.bmOdznakaSrc = function (id, bok) {
    var p = plik(String(id));
    if (p) return NOWY + p + '-' + (bok > 144 ? 256 : bok > 96 ? 144 : 96) + '.webp';
    return STARY + encodeURIComponent(String(id)) + '.webp';
  };
  /** srcset dla wyświetlanego boku (px CSS); pusty dla starych grafik (jeden rozmiar). */
  w.bmOdznakaSrcset = function (id, bok) {
    var p = plik(String(id)), b = Number(bok) > 0 ? Number(bok) : 96;
    if (!p) return '';
    return [96, 144, 256].map(function (n) { return NOWY + p + '-' + n + '.webp ' + Math.round(n / b * 100) / 100 + 'x'; }).join(', ');
  };
  /** Poziom w rodzinie: { poziom, z, nazwa, kolor } albo null (odznaka bez rodziny). Powyżej 4 progów kolor zostaje platynowy. */
  w.bmOdznakaPoziom = function (id) {
    var r = rodzina(String(id));
    if (!r) return null;
    var p = POZIOMY[Math.min(r.i, POZIOMY.length - 1)];
    return { poziom: r.i + 1, z: r.lista.length, nazwa: p[0], kolor: p[1] };
  };
  /** Kształt obrazka: nowe grafiki są okrągłe, więc ramka i poświata (box-shadow) też mają być okrągłe; stare zostają kwadratowe. */
  w.bmOdznakaKsztalt = function (id) { return plik(String(id)) ? 'border-radius:50%;' : ''; };
  var STYL_WST = 'display:block;width:max-content;min-width:22px;margin:4px auto 0;padding:0 7px;height:15px;font:700 10px/15px \'DM Sans\',sans-serif;'
    + 'letter-spacing:0;text-align:center;color:#16110e;clip-path:polygon(0 0,100% 0,calc(100% - 4px) 50%,100% 100%,0 100%,4px 50%);';
  /** Wstążka poziomu pod obrazkiem (HTML) albo '' poza rodzinami. Numer = poziom w rodzinie, kolor = metal poziomu. */
  w.bmOdznakaWstazka = function (id) {
    var p = w.bmOdznakaPoziom(id);
    if (!p) return '';
    return '<span class="bm-odz-wst" role="img" aria-label="poziom ' + p.poziom + ' z ' + p.z + ', ' + p.nazwa + '" style="' + STYL_WST + 'background:' + p.kolor + '">' + p.poziom + '</span>';
  };
  /** Kształt i wstążka przy istniejącym <img> (arkusz, okienko): ustawia albo zdejmuje, żeby nie zostały po poprzedniej odznace. */
  w.bmOdznakaUstawPoziom = function (img, id) {
    if (!img || !img.style || !img.dataset) return;
    var okragla = id != null && !!plik(String(id)), p = id == null ? null : w.bmOdznakaPoziom(id);
    if (img.dataset.bmPromien == null) img.dataset.bmPromien = img.style.borderRadius || '';
    img.style.borderRadius = okragla ? '50%' : img.dataset.bmPromien;
    var d = img.ownerDocument, idW = (img.id || 'bm-odz') + '-wst', stara = d && d.getElementById ? d.getElementById(idW) : null;
    if (!p) { if (stara && stara.parentNode) stara.parentNode.removeChild(stara); return; }
    var el = stara;
    if (!el && !img.parentNode) return;   // obrazek poza dokumentem: kształt ustawiony, wstążki nie ma gdzie wstawić
    if (!el) { el = d.createElement('span'); el.id = idW; el.className = 'bm-odz-wst'; el.setAttribute('role', 'img'); img.parentNode.insertBefore(el, img.nextSibling); }
    el.setAttribute('aria-label', 'poziom ' + p.poziom + ' z ' + p.z + ', ' + p.nazwa);
    el.style.cssText = STYL_WST + 'background:' + p.kolor;
    el.textContent = String(p.poziom);
  };
})(window);
