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

## 6. Rozmowy, zdjęcia w rozmowach i zgłoszenia (dodane w finalizacji, 24.12.2026)

Stan w kodzie, sprawdzony próbami (`privacy-odbior.test.mjs`, odbiór 11):

- Zdjęcie wysłane w rozmowie widzi autor i adresat, a w rozmowie z trenerem trener tej osoby. Nikt inny, także po numerze zdjęcia.
- Serwer przepisuje zdjęcie przed zapisem. Miejsce wykonania i dane urządzenia z pliku nie trafiają do bazy, do adresata ani do kopii danych.
- Zdjęcie jest w kopii danych autora. Po usunięciu konta autora albo adresata znika z baz co do bajtu.
- Zgłoszenie wiadomości zapisuje, kto zgłosił, powód i decyzję moderatora. Znika z kontem zgłaszającego i z kontem autora zgłoszonej wiadomości.

Pytania:

1. Zdjęcie, na którym jest inna osoba niż autor i adresat: czy wystarczy zdanie w regulaminie, czy potrzebne jest ostrzeżenie przy wysyłaniu?
2. Adresat usuwa konto i razem z nim znika zdjęcie autora oraz cała rozmowa. Autor traci własne słowa i zdjęcia bez uprzedzenia. Czy to dopuszczalne, czy rozmowa powinna zostać u drugiej osoby bez danych usuniętej?
3. Zgłoszenie po usunięciu konta zgłaszającego znika razem z decyzją moderatora. Czy organizacja ma obowiązek albo prawo zachować sam fakt decyzji (bez osoby), na przykład przy powtarzających się naruszeniach?
4. Jak długo przechowywać zgłoszenia rozstrzygnięte i wiadomości wycofane przez autora? Dziś nie ma terminu.
5. Powiadomienia na telefon są nieaktywne. Tabela urządzeń (adres usługi powiadomień i klucze przeglądarki) jest w mapie danych i znika z kontem. Przed włączeniem: czy treść powiadomienia może zawierać imię nadawcy i początek wiadomości, skoro przechodzi przez usługę producenta przeglądarki?

## 7. Zgody na AI: komplet projektów

Projekt siedmiu zgód, po jednej na cel: `PROJEKT-ZGODY-AI.md`. Do sprawdzenia w każdym rozdziale: nazwa i kraj dostawcy, okres przechowywania u dostawcy, zdanie o braku porady lekarskiej i dietetycznej, zgoda właściciela studia składana w imieniu organizacji, zdjęcia z innymi osobami. Osobno: czy zgoda na AI osoby niepełnoletniej w ogóle wchodzi w grę i kto ją składa.

## 8. Plan biegów wysyłany do intervals.icu (zegarek)

Stan w kodzie (`convergence/plan-zegarka.mjs`, praca Klaudiusza III, bez mojego odbioru treści): po osobnej zgodzie osoby One zapisuje w jej kalendarzu intervals.icu biegi z planu na 14 dni: dzień, rodzaj, dystans albo czas, odcinki i opis od trenera. Tekst ujawnienia (`intervals-plan-1`) jest w kodzie i działa. Nie przechodził konsultacji.

Pytania:

1. Czy tekst ujawnienia wystarcza jako podstawa przekazania danych do intervals.icu i czy potrzebna jest umowa albo wpis w polityce prywatności o tym odbiorcy?
2. Opis treningu pisze trener i może w nim wspomnieć o zdrowiu zawodnika. Czy zgoda zawodnika obejmuje takie treści i czy trener powinien dostać ostrzeżenie przy polu opisu, tak jak przy notatkach?
3. Po wyłączeniu przyszłe treningi znikają z intervals.icu. Co z treningami, które już minęły i tam zostały?

## 9. Strona bez połączenia i plan na urządzeniu (dodane 25.12.2026)

Stan w kodzie (`convergence/PWA.md`, sprawdzony próbami `pwa.test.mjs` i `hosting/proba-offline.py`):

- One zapisuje w przeglądarce stronę, którą osoba zobaczy bez połączenia. Nie ma na niej danych osoby.
- „Plan bez internetu” włącza sama osoba, tylko gdy zaznaczyła „Zapamiętaj mnie”. Na urządzeniu leży wtedy jej plan na dwa tygodnie, bez wyników, ocen, pomiarów, wiadomości i słów trenera.
- W planie może być zadana strefa tętna, na przykład „strefa tętna 4”. To polecenie trenera, a nie pomiar.
- Projekt opisu jest w polityce prywatności, część 11.

Pytania:

1. Czy opis w części 11 i tekst przy przycisku wystarczają, czy potrzebna jest osobna, zapisana zgoda na przechowywanie planu na urządzeniu?
2. Czy zadana strefa tętna w planie jest daną o zdrowiu? Jeśli tak, usuniemy ją z planu na urządzeniu.
3. Czy strona zapasowa bez danych osoby mieści się w pamięci niezbędnej do działania usługi, której nie trzeba osobno potwierdzać?

## 10. Studio OS: kartoteki, karnety i wejścia (dodane 25.12.2026)

Stan w kodzie (`dokumenty/STUDIO-OS.md`, projekt opisu w polityce prywatności, część 14):

- Studio prowadzi w One kartoteki klientów: etykiety i uwagę recepcji, karnety, rezerwacje, wejścia z godziną. Klient widzi całą swoją kartotekę.
- Uwaga jest zwykłym tekstem. Ekran prosi, żeby nie wpisywać zdrowia, ale system treści nie ocenia.
- „Opiekun powrotu” liczy z historii wejść, kogo dawno nie było. Działa od początku, a klient może go wyłączyć. System nic sam nie wysyła.
- Na zajęciach na żywo osoba jest numerem albo pseudonimem. W lidze między studiami wynik poniżej pięciu osób się nie pokazuje.
- Po odejściu ze studia kartoteka zostaje w bazie, ale studio jej nie widzi. Znika z kontem.

Pytania:

1. Kto jest administratorem kartoteki: studio czy BiegaMy? Jeśli studio, jaka umowa powierzenia jest potrzebna i czy regulamin ma ją zawierać dla każdej organizacji?
2. Czy „Opiekun powrotu” może działać od początku z możliwością wyłączenia, czy trzeba o niego zapytać?
3. Jak długo wolno trzymać wejścia i kartotekę po odejściu klienta ze studia?
4. Czy pracownik studia ma dostać osobną informację o tym, że właściciel widzi jego grafik i czynności w systemie?
