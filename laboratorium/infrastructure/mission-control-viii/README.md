# SAFE RESTORE VIII • XXXVII-01

Laboratoryjne rozszerzenie MC VI. Cel to ponowna próba Wicedyrektora na One 1.4.6 db5785954e252a2d7feb81374f271eba37c54613. Nie podłączać do działającej instalacji. Brak zmian w One i RC XXXVII.

## Powtórzenie AFTER

Linux, Node 24.12.0, Git, Python 3, bash, sha256sum, loopback. Wymagane lokalne obiekty Git wskazane w prepare.sh. Z katalogu narzędzi w jednorazowym laboratorium

```bash
set -eu
lab=$(mktemp -d)
git worktree add --detach "$lab/app" db5785954e252a2d7feb81374f271eba37c54613
bash repeat.sh "$lab/app" "$lab/after"
git worktree remove "$lab/app"
```

Skrypt tworzy katalog wyników, który nie może już istnieć. Oczekiwany BLOCK pochodzi wyłącznie z check.mjs na zamrożonym RC37. Przygotowanie używa oryginalnego prepare.sh na wydzielonej kopii ze wskazaną ścieżką One. SIGKILL w kroku zmiany jest zamierzony. Kolejne kroki uruchamiać po zakończeniu producentów danych. Rozpoczęcie podczas zapisu może dać niespójny wzorzec i HOLD. Sprawdzić sumy RC37 przed i po. Nie uruchamiać before.sh. Wycofanie narzędzi nie wymaga migracji ani zmian w produkcie.

## Mechanizm

- fence.mjs pochodzi z VI. Powiązanie z manifestem, numeracja i uwierzytelniony łańcuch, oddzielny stan oczekujący i kontrola przed oraz po uzgodnieniu. Rejestr i dowody są symulowane w prywatnym katalogu. Zdarzenia odtwarzają znane decyzje scenariusza, a stan oczekiwany pochodzi z nowych baz po zmianach. To nie jest przechwytywanie decyzji użytkowników na żywo. Stary wpis close zawierający tylko konto ani grant bez dowodu nie wystarcza.
- one.mjs porównuje także pełną historię plan_biegow, odcinki_biegu, dopiski_planu, wykonania_planu, plany_wlasne i zgloszenia_bolu. Obejmuje konto, organizację, trenera, wersję, datę, decyzję, szczegóły tempa i odcinków. Porównanie całych tabel jest celowo zachowawcze. Niepewność choćby jednego planu zatrzymuje cały badany zestaw. Mechanizm nie wybiera najdłuższego ani najnowszego według zegara treningu.
- Zgoda wymaga potwierdzenia przez właściciela, treści, zakresów i aktywnej relacji. Genesis nadaje ją nowemu trenerowi. Zamknięcie wymaga potwierdzenia przez właściciela, dokładnego numeru sprawy oraz akceptowanego powodu. Używany jest mechanizm wyjasnij, a projekcja zawiera też czas zamknięcia. Zmiany planu przechodzą przez terminy.zapisz lub decyzjaBiegu z kontrolą wersji i uprawnienia. Zgłoszenie bólu wraca przez dziennikBolu. Badano osobno zgłoszenie prywatne i udostępnione trenerowi. Zmiana planu jest osobną decyzją, bez automatycznego wnioskowania z objawów.
- VERIFIED_OFFLINE nie zwalnia dostępu. watch.mjs przed startem, rekomendacją i wywołaniem symulatora używa guarded. Odmowa przy starej kopii, braku dowodu, rozbieżności treści lub oczekującej zmianie następuje przed wywołaniem funkcji. Sprawdzenie po wywołaniu nie cofnie już wysłanej operacji. http.sh służy wyłącznie do porównania zachowania One na zamkniętych, uprzednio zweryfikowanych syntetycznych próbach, bez zewnętrznej wysyłki.
- restore.mjs odtwarza oba porządki 500 zdarzeń i oddzielny wariant 300 ograniczeń z 100 skróceniami. Nie przetwarza produkcyjnych danych. Czas replay przypięty do zegara RC. Brak obsługi nieznanych decyzji kończy próbę. verify.py porównuje wszystkie wiersze z reference.csv i source.csv, zachowując oryginalne after.csv z błędem jako kontrolę ujemną.

## Dla Klaudiusza I i Wicedyrektora

1. Rejestrować w źródle wiarygodny identyfikator instalacji, organizacji, zawodnika, epoki relacji, wydania planu i jednostki. Uwzględnić usunięcie, zmianę dnia, wersję zgody i decyzję po objawie. Zdarzenia ograniczające dostęp zachować poza kopią. Rejestrować minimalny dowód zamknięcia, bez treści rozmowy. Wspólne cofnięcie źródeł wymaga niezależnego punktu odniesienia z MC VII.
2. Po awarii domyślnie zatrzymać rekomendacje, stare zadania eksportu i ponowienia. Pozostawić lokalny komunikat alarmowy. Wydawać potwierdzenie osobno dla osoby i wersji dopiero po uzgodnieniu. Sprawdzać je we wszystkich kanałach, także w tle i bezpośrednio przed wysyłką. Unieważniać przy każdej zmianie, synchronizować z równoległymi zapisami i używać identyfikatora idempotencji. Całościowa kontrola tego laboratorium nie wystarczy do obsługi równoległego ruchu.
3. Po odblokowaniu odczytać zdalny kalendarz, uzgodnić tylko własne wpisy, sprawdzić wynik zdalny i sygnalizować zaległe korekty. W HOLD wcześniej wysłany wpis może pozostać widoczny. Ostrzec osobę o niezweryfikowanym planie. Nie obiecywać usunięcia z urządzenia offline.
4. Powtórzyć na zintegrowanej wersji 1.4.7, z prawdziwym zapisem dowodów, konkurencyjną zmianą po sprawdzeniu wersji, utratą łączności podczas wysyłki i powrotem urządzenia. Nowa wersja ma odmienne mechanizmy ochrony, nie zmieniać jedynie listy SHA. Wymagany niezależny odbiór. Pilot nadal BLOCK.
