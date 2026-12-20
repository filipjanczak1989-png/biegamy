# Głos w próbie lokalnej

Uruchom START-BIEGAMY.cmd w katalogu one. Zaloguj się na konto demo. Wybierz właściciela, Podcast Studio i Odsłuch. Lista zmienia się po załadowaniu głosów Chrome. Wybieramy wyłącznie głosy oznaczone przez przeglądarkę jako lokalne i polskie. Bez nich działają napisy. Użycie głosu systemowego do publicznej transmisji wymaga odrębnej kontroli warunków dostawcy.

## Czesław spotyka Czesława

Gościem próby jest fikcyjny trener z klubu. Nie wpisuj danych osób. Realizator otwiera okno OBS, w OBS wybiera przechwytywanie tego okna i sprawdza kadr. Dźwięk pochodzi tylko z panelu. Program OBS i ścieżka audio nie były testowane. Nie uruchamiaj transmisji.

1. Wybierz profil. Zatwierdź próbę napisów. Zatwierdź osobno lokalny odsłuch na czas wizyty w panelu. Zgody próbne nie są zgodą na utrwalanie głosu, wizerunku czy publikację.
2. Zatwierdź intro o gwizdku. Następne pytanie pobiera pierwszy zatwierdzony element na początku kolejki. Mów wybiera konkretną pozycję. Pokaż napis daje samą planszę. Emisja przenosi kwestię do dziennika także przy braku syntezy.
3. Po pytaniu o rozgrzewkę daj gościowi przestrzeń. Wybierz Słuchanie i Pokaż reakcję. Po drugim pytaniu o wspólny bieg zakończ kwestią o dwóch czapkach. Nowa kolejka zawiera cztery wpisy. W starszym zapisie dodaj zakończenie ręcznie. Zmiana tekstu wymaga ponownego zatwierdzenia.
4. Pauza i Wznów sterują bieżącą mową. Przerwij, Stop i wyciszenie kończą wypowiedź. Cofnij zgodę przed wyjściem. Pliki tekstowe dotyczą scenariusza wyemitowanych plansz. VTT używa umownych sześciu sekund na wpis. Dziennik nie jest dowodem odsłuchu. Nie powstaje nagranie ani jego transkrypcja.

W Moich wizytach aktywnego zawodnika wybierz Włącz prowadzenie. Rozgrzewka, pierwszy ruch, przerwa, druga seria i koniec dostają wskazówki. Stop wyłącza prowadzenie. Przerwij i zachowaj postęp wraca do wizyt. Kamera pozostaje wyłączona.

## Piper

Wersja domyślna nie uruchamia serwera syntezy, nie pobiera modeli i nie dołącza silnika. Adapter wymaga osobnego, zweryfikowanego [lokalnego serwera Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/API_HTTP.md) z POST /synthesize na 127.0.0.1 port 5000, bez przekierowań i rejestrowania treści. Nie wystawiać serwera w sieci. Po zatwierdzeniu konkretnego artefaktu i uruchomieniu takiej usługi ustaw BM_PIPER na listę zatwierdzonych nazw oddzielonych przecinkiem przed uruchomieniem One. Nie ustawiaj jej w ciemno. Nazwa nie potwierdza wersji wag. W trybie automatycznym po braku dźwięku Piper następuje próba lokalnej syntezy systemowej. Ręcznie wybrany model przy awarii pozostawia napisy.

| Profil | Dowód i decyzja |
| --- | --- |
| [pl_PL-darkman-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/darkman/medium/MODEL_CARD) | Karta wariantu rdh podaje CC0 zbioru i bazy. Kandydat po weryfikacji pochodzenia konkretnej kopii |
| [pl_PL-mc_speech-medium](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/mc_speech/medium/MODEL_CARD) | Analogiczny wariant rdh, CC0 obu zbiorów. Karta wymaga Piper od 1.5 |
| [pl_PL-bass-high](https://huggingface.co/blackbartblues/piper-pl-bass-high) | Deklaracja Apache 2.0 przy repozytorium autora. Brak potwierdzenia pełnego łańcucha nagrań w wykazie Piper. Wyłączony |

[Zestawienie projektu](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) potwierdza możliwość komercyjnego wykorzystania zbiorów dla pierwszych dwóch wariantów. Starsze kopie pod tymi samymi nazwami mogą mieć inną bazę. Przed włączeniem zapisz rewizję, sumy modelu i konfiguracji, potwierdzenie praw do wag oraz zakres użycia głosu. Oddzielnie oceń dystrybucję [silnika GPL](https://github.com/OHF-Voice/piper1-gpl). Nie udzielono zgody na wdrożenie komercyjne.

Pamięć podręczna obejmuje do sześciu zdekodowanych publicznych kwestii w RAM do wyjścia. Ruch ust Piper wykorzystuje RMS próbek audio. Synteza systemowa korzysta z granic słów. To przybliżenie bez fonemów. Zegar liczy od startu odtwarzania bez ręcznych pauz. Nie mierzy opóźnienia głośnika. Brak fizycznej próby CPU, pamięci, głośników i OBS.

## Kolejka i uprawnienia

Pole klasa jest lokalną decyzją aplikacji. Priorytety maleją w kolejności bezpieczenstwo, awaria, trener, sesja, komentarz i promocja. Bez klasy obowiązuje sesja. Nieznana klasa jest odrzucana. Pilna wypowiedź przerywa bieżącą i usuwa zaległe polecenia. W obrębie klasy dodaj zachowuje kolejność, a mow zastępuje komunikat ręcznie. Do 20 oczekujących. Stop unieważnia zdarzenia adaptera. Sześć publicznych buforów po najwyżej 2 MB zdekodowanych próbek. Treść z numerem wersji planu odcinka podlega sprawdzeniu zgody także przy zgodności ze stałą kwestią treningową. Cofnięcie zgody w innej sesji tego realizatora na tym samym serwerze zmienia rewizję i wyłącza podgląd. Nie usuwa kopii wcześniej wyeksportowanych. Systemowy ruch ust jest przybliżony na podstawie granic słów.
