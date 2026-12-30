# Garmin, COROS i Suunto • zakres dowodów RC XIV

Poniższe możliwości opisują usługi i warunki dostępu. Żadna marka nie otrzymała w tej próbie treningu. Publikacje Intervals.icu opisują działanie integracji w chwili ogłoszenia. Horyzont, obsługa kroków i usuwanie wymagają ponownego potwierdzenia dla modelu, wersji aplikacji i firmware.

| Marka | Plan przez istniejący Intervals.icu | Wykonanie i dostęp bezpośredni | Ograniczenia i próba przyszła |
|---|---|---|---|
| Garmin | W ustawieniach Intervals połączyć Garmin Connect, oddzielnie zezwolić na wysyłanie planów, sprawdzić filtry dyscyplin, następnie synchronizację Connect z kompatybilnym zegarkiem. Opis Intervals mówi o następnym tygodniu. | Włączenie powrotu aktywności jest odrębnym krokiem. Dla własnej aplikacji Garmin rozróżnia Personal z odczytem własnych danych oraz Business z rejestracją aplikacji, Training API i Activity API. W Starter dostęp do aktywności obejmuje JSON i FIT, dostarczanie push i brak historii. | Nie zakładać prawa dalszego udostępniania danych Garmin przez API pośrednika. One przewiduje niepełną pozycję bez pomiarów. Zweryfikować warunki dostępu, odpowiedź bez danych, zmianę dnia i zniknięcie anulowanego treningu po synchronizacji zegarka. |
| COROS | Powiązanie z COROS, zgoda na upload planu, w razie potrzeby dodanie planu Intervals.icu do kalendarza COROS. Według Intervals przekazywany jest tydzień. Na zegarku sprawdzić dzień i strukturę w Training Plan. | Intervals opisuje pobieranie wykonanych aktywności. COROS wymienia Intervals wśród partnerów. Nie potwierdzono otwartego dostępu do zapisu planów dla dowolnego klienta One. Osobną integrację trzeba uzgodnić z COROS. | Historyczna odpowiedź operatora Intervals opisuje wysyłkę całego planu i brak odczytu lub usuwania pojedynczych starych wpisów po jego stronie. Sprawdzić przesunięcie, anulowanie, dwa biegi tego samego dnia, synchronizację po tygodniu offline oraz zakresy tempa i HR. |
| Suunto | Włączyć wysyłkę planów, autoryzować Suunto, sprawdzić filtry sportów. Intervals opisuje około tygodnia, SuuntoPlus Guides i cele mocy, HR, tempa i kadencji. Wymagana kompatybilność danego modelu oraz aktualna aplikacja i oprogramowanie. | Suunto Cloud API udostępnia wykonanie FIT po autoryzacji użytkownika. Samodzielny klient wymaga zgłoszenia organizacji do programu partnerskiego, umowy i uprawnień OAuth. Dostęp do pobrania FIT nie dowodzi uprawnień do tworzenia Guides. | Sprawdzić, czy przewodnik jest dostępny i uruchomiony przed startem, przejście po czasie, dystansie i ręcznym LAP, cofnięcie zgody oraz powrót niepełnego FIT. Obsługa kadencji przez odbiornik nie przywróci pola pominiętego w One. |

## Wspólny warunek

One 1.4.2 używa OAuth, ACTIVITY:READ dla aktywności i osobnej zgody na CALENDAR:WRITE. Symulator przechowuje zdarzenia WORKOUT w kalendarzu. Nie rozsyła ich dalej. One eksportuje dziś i kolejne 13 dni. Brak wpisu na zegarku ósmego dnia nie dowodzi awarii. Oddzielić zgodę dla One od połączenia Intervals z producentem i od synchronizacji aplikacji towarzyszącej z urządzeniem.

OpenAPI opisuje POST events/bulk z odpowiedzią Event[] i format opisu ćwiczeń. Tablica potwierdza odpowiedź usługi. Do stwierdzenia obecności na urządzeniu potrzebny osobny dowód z tym samym dniem, wersją i krokami. Zaobserwowanie wykonanego biegu tego dnia nie dowodzi pobrania planu. Nie gwarantować zgodności fizjologicznej Z2 bez porównania konfiguracji HR w obu usługach.

## Źródła sprawdzone w tej próbie

- [Intervals.icu OpenAPI](https://intervals.icu/api/v1/docs) oraz [dostęp dla aplikacji i zastrzeżenia dotyczące źródeł](https://forum.intervals.icu/t/609/1).
- [Garmin Connect Developer Program](https://developer.garmin.com/gc-developer-program/overview/) i [opis integracji Intervals → Garmin](https://forum.intervals.icu/t/1521/1).
- [COROS, lista partnerów](https://support.coros.com/hc/en-us/articles/360040256531-Supported-3rd-Party-Apps), [uruchomienie treningu strukturalnego](https://support.coros.com/hc/en-us/articles/360044426251-How-to-Follow-Structured-Workouts-on-COROS-Watches), [obsługa COROS przez Intervals](https://forum.intervals.icu/t/37006/1) i [ograniczenie usuwania według operatora Intervals](https://forum.intervals.icu/t/38779/2).
- [Suunto API Zone](https://apizone.suunto.com/), [FAQ programu partnerskiego](https://apizone.suunto.com/faq) oraz [opis eksportu do SuuntoPlus Guides](https://forum.intervals.icu/t/9560/1).

ASTRA CLOUD III — NEVER LOSE A RUN • RC XIV
