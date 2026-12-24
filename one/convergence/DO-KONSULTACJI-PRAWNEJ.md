# BiegaMy One: pytania do konsultacji prawnej

> Robocze, z 24.12.2026. Dotyczy wyłącznie BiegaMy One, które nie ma jeszcze prawdziwych użytkowników. To lista pytań, nie opinia prawna.

## 1. Notatki trenera o zawodniku

Stan w kodzie:

- Trener zapisuje własne notatki o podopiecznym. Zawodnik nie widzi ich na ekranie.
- Notatki trafiają do kopii danych zawodnika, bo dotyczą jego osoby. Trener jest w niej opisany umownie („trener 1”), bez numeru konta.
- Te same notatki trafiają do kopii danych trenera, a zawodnik jest w niej opisany umownie („zawodnik 1”).
- Nad polem notatki trener czyta: „Zawodnik nie widzi notatek na ekranie. Ma jednak prawo dostępu do danych o sobie, więc może je otrzymać: trafiają do kopii jego danych. Nie zapisuj tu informacji o zdrowiu ani danych innych osób.”
- Usunięcie konta zawodnika usuwa notatki o nim. Usunięcie konta trenera usuwa jego notatki.

Pytania:

1. Czy notatka trenera o zawodniku w całości podlega prawu dostępu zawodnika, czy trener albo organizacja mogą w określonych sytuacjach odmówić wydania jej części (ochrona praw i wolności innych osób, tajemnica przedsiębiorstwa)?
2. Notatka to wolny tekst. Trener może w niej wspomnieć inną osobę, na przykład innego zawodnika z grupy. One nie potrafi tego wykryć. Czy wystarcza ostrzeżenie nad polem, czy przed wydaniem kopii potrzebny jest przegląd przez człowieka? Kto miałby go robić: trener, właściciel organizacji, administrator?
3. Kto jest administratorem notatek: trener, organizacja (studio, klub), czy operator One? Od tego zależy, do kogo zawodnik kieruje żądanie i kto odpowiada za jego wykonanie.
4. Czy trener powinien dostać w swojej kopii notatki o zawodniku, który cofnął zgody albo odszedł od trenera? Dziś dostaje, dopóki zawodnik nie usunie konta.
5. Czy po zmianie trenera notatki poprzedniego trenera mają zostać (dziś zostają u autora i w kopii zawodnika, nowy trener ich nie widzi), czy mieć termin przechowywania?
6. Ostrzeżenie mówi „nie zapisuj informacji o zdrowiu”. Kod tego nie pilnuje. Czy potrzebna jest osobna podstawa na wypadek, gdy trener mimo to coś takiego zapisze?

## 2. Zgody na dane o zdrowiu i zakresy dla trenera

Projekt tekstów: `PROJEKT-ZGODY-FAZA2.md`. Do sprawdzenia: brzmienie zgody na Regenerację (sen, HRV, tętno spoczynkowe), zdanie o trenerze w części wspólnej, sposób ponownego pytania po zmianie tekstu.

## 3. Modele AI

Obowiązujący tekst mówi, że danych nie przekazujemy modelom AI. Zanim to się zmieni: wybór dostawcy, miejsce przetwarzania, umowa powierzenia, ocena skutków dla ochrony danych, brzmienie zgody dla każdego celu z osobna, oznaczanie treści wygenerowanych, zasady dla danych osób niepełnoletnich.

## 4. Akcje charytatywne

Po usunięciu konta w trakcie akcji zostaje jedna suma metrów na akcję, bez osoby, dat i pojedynczych biegów. Pytanie: czy przy bardzo małej liczbie uczestników (jedna albo dwie osoby) taka suma nadal jest anonimowa, czy trzeba wtedy postąpić inaczej, na przykład zaokrąglać albo zachować ją dopiero od określonej liczby uczestników.

## 5. Co zostaje po usunięciu konta

Stan w kodzie:

- Dane osoby znikają z baz i z kopii zapasowych. Sprawdzone co do bajtu.
- W historii organizacji w Genesis zostaje numer konta z rolą i datami: kiedy konto dołączyło i kiedy odeszło. Bez nazwy, adresu i treści. Właściciel organizacji widzi ten wpis.
- Rozmowa dwóch zawodników znika w całości, także słowa drugiej osoby.
- Odpowiedzi trenera na oceny zawodnika znikają razem z ocenami.

Pytania:

1. Czy numer konta z rolą i datami członkostwa, pozostawiony po usunięciu, jest jeszcze daną osobową, skoro właściciel organizacji pamięta, kogo zapraszał? Jeśli tak, jaki jest cel i termin przechowywania?
2. Czy usunięcie konta jednej osoby może kasować wiadomości, które napisała druga osoba? Druga osoba traci własne słowa bez swojej decyzji. Wariant przeciwny: jej wiadomości zostają bez wskazania rozmówcy.
3. Po zmianie trenera zawodnik nie widzi już w aplikacji rozmowy z poprzednim trenerem, ale dostaje ją w kopii danych. Czy to wystarcza jako dostęp do własnych danych?
