# PA3-01 · obsługa niezależnej bramki

Kwalifikacja Janusza zakończyła się przed tą serią. Kod III jest zamrożony na 341d44ec58f9e180d382851d226665978372a0a2. Zapis kwalifikacji c7cbb00e6da9bb58a48b3f6879443b807a180c0b pozostał nietknięty. Nowe skrypty są w janusz/pa3. Starsze numery występują tylko jako punkt startu testu aktualizacji. Z żadnego nie przeniesiono odbioru.

## Astra Lokalna

Na osobnym checkout Janusza otwórz janusz. Przygotuj narzędzia i wyłącznie syntetyczny JANUSZ_SEED według ../iii/README.md. ONE ma wskazywać czysty ea8fa7f424daedb1ae213eaa5b138ef66a346fa4, PREV na osobny dacf4d5c570be938074902d90e1e5195750438e3 z zainstalowanymi zależnościami. W OUT trzymaj nowy katalog poza checkoutami. Odbiór zablokowany jest domyślnie. Skrypty nie wdrażają aplikacji. Uruchamiaj po jednym, zwłaszcza na komputerze z małą ilością pamięci.

~~~bash
python pa3/gate.py "$ONE" "$OUT/tests" tests
python pa3/gate.py "$ONE" "$OUT/talk" talk
python pa3/jan003.py "$ONE" "$OUT/jan"
python iii/chaos.py "$ONE" "$OUT/chaos" 27 21 22 9 2 6 4 14 28 23
python pa3/desktop.py "$ONE" "$OUT/desktop"
python pa3/update.py "$ONE" "$OUT/auto" "$PREV"
TEST=$PWD/pa3
(cd "$ONE" && node "$TEST/week.mjs" "$OUT/observe.json")
(cd "$ONE" && node --test one/zywe-tydzien.test.mjs)
(cd "$ONE" && node --test --test-concurrency=1 one/{akcje,beta-prawda,heritage-akcje,heritage-universe,heritage-vii,convergence-beta23,czeslaw-egzamin}.test.mjs)
~~~

Pierwsza wersja próby aktualizacji jest w 181705e3666aaed6c3f512cfe1cab3a8ce9f796d. Używała ręcznego sprawdzenia i szukała samego dystansu. Właściwa kontrola rozróżnia niezależne biegi po pełnym zapisie i identyfikatorze, czeka na automatyczną ofertę, wymaga świadomej instalacji i ponownego odczytu po restarcie. Port 8191 musi być wolny. Dwie niezależne osoby powinny jeszcze sprawdzić instalację, aktualizację, przerwanie, powrót, trwałość danych i odsłuch na fizycznych telefonach. Osobno pozostają Windows i urządzenie sportowe.

## Kryteria

* Zamiast nieistniejącego przełącznika ochrony w private i recovery uruchom jan003.py. Wymaga automatycznej kopii bez działania użytkownika. Porównuje słownik wartości kontrolek, po zalogowaniu Filipa sprawdza ekran i pusty formularz, a po restarcie odczytuje obie historie. Pole wyboru sprawdzania nagród jest opcją interfejsu. Nie jest polem rekordu aktywności.
* Dla journey uruchom desktop.py. Czeka na gotowy główny ekran i działa według widocznych nazw. Pora dnia, kolejność i tekst powitania nie są kryterium. Oblicza tempo i czas z historii. Samo otwarcie widoku nie wystarcza.
* Skrypty rozmów zapisują wszystkie pytania i odpowiedzi. Każde i w obrębie jednego pliku to odrębna historia, n to kolejność od zera. Brak wymaganej reakcji lub bezwarunkowy powrót do planu po alarmie zatrzymuje odbiór. Ocena kliniczna pozostaje poza uprawnieniami testera.
* Wynik wcześniejszy zachowaj wraz z logiem. Nigdy nie zastępuj niepowodzenia ostatnim powodzeniem. Brak dokumentu, urwany test albo samo zakończenie procesu nie uprawniają do PASS.

## Astra Cloud I

Przed uruchomieniem porównaj SHA z polem kandydat w rejestrze na czubku integracji. Łącz tylko dowody z jednej nominacji. Zachowuj manifest, pliki JSON, pełne rozmowy, czasy i logi oraz wszystkie próby negatywne. Publikuj osobno stan każdego z ośmiu zakresów. Przekazuj wyłącznie wyniki syntetyczne. Zaniechaj promocji przy BLOCK, INCOMPLETE lub NOT TESTED dla wymaganego zakresu. Nie włączono harmonogramu ani usługi. Do cofnięcia integracji wystarczy odpiąć wywołanie pa3. Nie jest wymagana zmiana One ani rejestru.

## Dodatkowe kontrole

Uruchom python pa3/preferences.py "$ONE" "$OUT/prefs", aby sprawdzić odznaczone pole nagród, sekundy i rodzaj biegu. Pierwszą próbę pasywnego oczekiwania na ofertę odtwarza wersja 254ab0616263edacde06c72dd4444c819fd36038. Obecny update.py wymusza utratę i powrót sieci. To inny bodziec i osobna próba. Zmiana została wprowadzona wyłącznie w skrypcie Janusza. Punkt startowy 1.2.4 nie ma timera kontroli numeru co 20 sekund obecnego w kliencie 1.3.0. Nie rozstrzygamy aktualizacji z 1.3.0 bez kolejnego prawdziwego wydania.
