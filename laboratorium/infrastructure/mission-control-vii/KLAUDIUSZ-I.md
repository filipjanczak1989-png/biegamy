# MC VII • KOP-01 • dla Klaudiusza I

**Wstrzymać dostęp po katastrofie do uzgodnienia źródeł.** Przebadany roboczy One 1.4.7 `515c0c2f4291f4a95d9103363ea2800776ed4265`. Odbiór laboratoryjny, bez nominacji. Dostawa rozszerza MC VI 14de1293. Kod One bez zmian.

## Dwa testy przyjęcia

1. **Stara para.** Wykonać kopię, zachować ówczesny rejestr oraz dowód, cofnąć osiem zakresów, usunąć syntetyczny host wraz z lokalnymi kopiami. Wprost w hosting/kopie.odtworz podanie starego rejestru oraz zgodnego z nim dawnego dowodu wystarczyło do odczytu treningu przez dawnego trenera (200). Ten wynik dotyczy interfejsu odtwarzania z podstawionym historycznym dowodem. Nie stwierdzono, że działający niezależny świadek sam wydaje taki dowód. Świeża replika z aktualnym dowodem dała 403. Po utracie informacji o alarmach One zgłasza „niepewny”. Nie oznacza to odtworzenia konkretnego alarmu 112. Wymaganie dla ścieżki startu to odrzucenie starej pary także po cofnięciu obrazu serwera i utracie DNS, sieci lub klucza.
2. **Pięć chwil.** W syntetycznych bazach umieszczono numer wspólnego stanu. Po pierwszym VACUUM INTO przez hak punkt wykonano zapis do wszystkich pięciu źródeł. Natywne sprawdzKopie przyjęło prawidłowo podpisany zestaw 1/2/2/2/2. Osłona odrzuciła go. To wymuszony obcy zapis między krokami, bez dowodu regresji przy jedynym synchronicznym piszącym w gospodarz.mjs. Sprawdzić również ręczne polecenie, aktualizację i powrót. Odbiór wymaga wykazania wyłączności wobec każdego piszącego lub odrzucenia próby przy zmianie epoki. Nie porównywać samych PRAGMA user_version różnych baz.

## Minimum dla 1.4.7

- Wspólna bramka w hosting/gospodarz.mjs, polecenie.mjs i wydania.mjs przed odtworzeniem, zwolnieniem kwarantanny i startem po awarii. Domyślne HOLD dla sesji, trenerów, właścicieli, eksportu, synchronizacji, AI i zadań. Nie dopuszczać oświadczenia zamiast dowodu po utracie źródeł. Rollback programu nie cofa blokady. Niezależna lokalna instrukcja alarmowa działa również offline.
- Zatrzymać wszystkie zapisy na czas spójnej kopii, w tym zadania i drugie procesy. Zablokować konkurencyjny start. Zapisać w uwierzytelnionym manifeście ID instalacji i kopii, SHA wydania, wektor schematów, skróty pięciu baz, wspólną epokę oraz pozycję rejestru. Wysyłać pod nową nazwą. Zatwierdzić dopiero po odczycie zwrotnym i weryfikacji. Przerwanie pozostawia poprzedni komplet ważny tylko z aktualnymi ograniczeniami.
- Zachować zaszyfrowaną kopię poza hostem, osobno klucz odzyskiwania. Bieżące ograniczenia zabezpieczyć niezależnie od rotacji kopii. Przed zmianą praw lub zapisem krytycznym utrwalić stan oczekujący w niezależnej domenie. Dopiero po trwałym zapisie i uzgodnieniu zamknąć operację. Nie obiecywać trwałości przy błędzie. Nie odkładać informacji 112 do zakończenia zapisu. Brak trwałego punktu odniesienia oznacza blokadę także po restarcie.
- Przywracać do pustego katalogu na odłączonym środowisku. Pobierać aktualny dowód bezpośrednio od niezależnego świadka z ochroną przed powtórzeniem. Weryfikować pełne pokrycie od kopii, tożsamość instalacji i brak otwartych operacji. Po utracie świadka nie wyprowadzać nowego z tej samej kopii. Gdy nie ma zastępczego niezależnego dowodu, wersja minimalna pozostaje zamknięta.
- Uzgodnić usunięcia i zgody zdrowotne przed udostępnieniem, osobno zgody trenerskie, role, kluby i alarmy. Żaden następca nie dziedziczy zgód. Niepewność zdrowotna blokuje trening i eksport. Sprawdzić integralność baz, spójność Genesis, odmowy 403, pozytywny odczyt właściciela, aktualność ograniczeń po próbie. Wymagać odrębnej akceptacji integracyjnej. W nowej epoce unieważnić stare sesje i zadania przed atomowym przełączeniem. Test tutaj kończy się wcześniej.

## Architektura docelowa

Dwie niezależnie zarządzane kopie poza hostem, jedna z retencją chronioną przed nadpisaniem. Osobne konta i klucze z procedurą utraty operatora. Dziennik ograniczeń replikowany synchronicznie w trzech domenach przez sprawdzony mechanizm konsensusu. Potwierdzenie większości, odczyt liniowy aktualnego stanu, zmiana epoki odcinająca starych piszących. Poza nimi niezależny niecofalny punkt kontrolny. Samo głosowanie dwóch starych plików nie wystarcza. Przed ponownym użyciem dowodów wymagane odcięcie poprzednich piszących. Konflikt w tej samej pozycji oznacza incydent.

Zapisywać minimalne identyfikatory instalacji, organizacji, nieużywanego ponownie konta i wersji relacji, zakres, numer zdarzenia i status blokady. Bez treści rozmów i diagnoz. Utrzymać możliwość odtworzenia zakazów przez cały czas dostępności kopii. Gdy polityka prywatności tego zabrania, skrócić życie kopii, usuwać klucze danych i wykluczyć stare zestawy. Nie wydłużać mechanicznie retencji danych medycznych. Monitorować opóźnienie repliki, zaległe operacje, odchylenie czasu, wiek ostatniej zweryfikowanej kopii i próby odtworzenia.

## Próba i wycofanie

Linux, Node 24.12.0, Git, Python 3, loopback i /dev/full. Uruchomić z katalogu narzędzi w jednorazowym laboratorium z dostępnym obiektem Git. Macierz natywna wymaga dodatkowo age, age-keygen i rsync w PATH.

```bash
set -eu
umask 077
lab=$(mktemp -d)
git worktree add --detach "$lab/dev" 515c0c2f4291f4a95d9103363ea2800776ed4265
node --no-warnings run.mjs "$lab/dev"
(cd "$lab/dev" && node --no-warnings --test one/kop01-kopia.test.mjs one/ochrona-trwala.test.mjs one/hosting-kopie.test.mjs one/hosting-zdrowie.test.mjs)
python3 model.py
git worktree remove "$lab/dev"
rmdir "$lab"
```

Pliki gate.mjs, kill.mjs, offline.mjs, run.mjs, model.py i niniejsza instrukcja są niezależne od produktu. Wycofanie polega na pominięciu narzędzi. Po przerwaniu próby zniszczyć jej jednorazowe środowisko. Nie przełączać na pozostały katalog offline.

**Granice testu.** Dwa źródła odpowiedzi na losowe wyzwanie, niezależny minimalny numer i czas odniesienia są symulowane w jednym procesie. Minimalny numer musi być wiarygodny i pochodzić spoza odtwarzanego zestawu. Utraty albo wspólnego cofnięcia wszystkich źródeł prawdy nie da się naprawić z samego archiwum. Bez wiarygodnej historii nie wolno przywracać dawnych danych osobowych nawet po ponownej zgodzie. Kod nie wystawia zgody na start. Rzeczywista replikacja, niezależny czas, szyfrowanie archiwum, przełączenie i odbiór przez drugiego operatora pozostają do wykonania.
