# Polityka prywatności BiegaMy One, zamknięta Beta

> **PROJEKT z 22.12.2026, niezatwierdzony.** Opisuje to, co kod RC2 naprawdę robi. Miejsca do uzupełnienia są w nawiasach kwadratowych. Przed zaproszeniem pierwszej osoby tekst musi przeczytać prawnik albo inspektor ochrony danych i zatwierdzić Filip. Nie jest to deklaracja zgodności z prawem.

## 1. Kto odpowiada za Twoje dane

Administratorem jest Filip Jańczak, prowadzący projekt BiegaMy jako osoba fizyczna. W sprawach danych pisz na biegamy.run@gmail.com. [Czy przy tej skali potrzebny jest inspektor ochrony danych: do potwierdzenia.]

## 2. Czego dotyczy ten dokument

BiegaMy One to nowa aplikacja pod adresem one.biegamy.run. Logujesz się tym samym kontem co w BiegaMy.run, ale One ma osobny serwer i osobne dane. Konta i danych w BiegaMy.run dotyczy [polityka BiegaMy.run](https://biegamy.run/privacy.html). To jest zamknięta Beta: korzysta z niej najwyżej 20 zaproszonych osób.

## 3. Jakie dane mamy i po co

| Dane | Skąd | Po co |
|---|---|---|
| Nazwa, którą wybierasz, i losowy numer konta | od Ciebie, numer nadaje One | żeby trener i organizacja wiedzieli, kto jest kim |
| Skrót Twojego identyfikatora z BiegaMy.run | z logowania | żeby rozpoznać Cię przy następnym wejściu. Samego identyfikatora nie zapisujemy |
| Role, organizacje, trener, zgody i ich historia | od Ciebie i osób zarządzających organizacją | żeby każdy widział tylko to, do czego ma prawo |
| Treningi: data, godzina, dystans, czas, urządzenie | zegarek przez intervals.icu, plik FIT lub GPX, telefon, ręczny wpis | dziennik, porównanie z planem, odznaki |
| Okrążenia z pliku FIT, także tętno, moc i kadencja, jeśli plik je zawiera | plik, który sam dodajesz | analiza treningu |
| Plan, oceny, komentarze i wiadomości z trenerem | od Ciebie i trenera | współpraca z trenerem |
| Posiłki i ich wartości, samopoczucie po treningu | od Ciebie | jeśli chcesz je zapisywać |
| Rezerwacje i wizyty w studiu | od Ciebie i studia | zajęcia w studiu |
| Profil społeczności, wpisy, komentarze, zdjęcia, brawa, znajomi, pojedynki, odznaki | od Ciebie | społeczność |

**Czego One nie dostaje i nie zapisuje:** adresu e-mail, hasła, numeru telefonu, trasy ani położenia, snu, danych płatniczych. Hasło wpisujesz na stronie One, ale przeglądarka wysyła je wprost do logowania BiegaMy.run. Nasz serwer go nie widzi.

Nie ma reklam, śledzenia ani statystyk zewnętrznych firm. Serwer One nie wysyła Twoich danych do modeli sztucznej inteligencji.

## 4. Dane o zdrowiu

Tętno, samopoczucie i posiłki mogą mówić o Twoim zdrowiu. Podajesz je dobrowolnie. Bez nich reszta One działa normalnie. Przetwarzamy je wyłącznie za Twoją wyraźną zgodą, którą możesz w każdej chwili cofnąć. [Do zrobienia przed Betą: osobny ekran tej zgody. RC2 go jeszcze nie ma, patrz `RETENCJA.md`.]

One nie jest usługą medyczną i nie zastępuje lekarza.

## 5. Podstawy prawne

- Umowa o korzystanie z One (art. 6 ust. 1 lit. b RODO): konto, dziennik, plan, współpraca z trenerem, społeczność.
- Zgoda (art. 6 ust. 1 lit. a): połączenie z intervals.icu, udostępnienie danych trenerowi w wybranych zakresach.
- Wyraźna zgoda (art. 9 ust. 2 lit. a): dane o zdrowiu.
- Uzasadniony interes (art. 6 ust. 1 lit. f): bezpieczeństwo, kopie zapasowe, rejestr usuniętych kont, moderacja.

[Podstawy do potwierdzenia przez prawnika, zwłaszcza rola zgód dla trenera.]

## 6. Kto widzi Twoje dane

- **Trener** widzi tylko te zakresy, których mu udzielisz: plan, treningi, tętno, samopoczucie, żywienie, wizyty. Każdy osobno. Gdy cofniesz zgodę albo zmienisz trenera, traci dostęp od razu. Ponowna zgoda nie odsłania tego, co było przed jej cofnięciem.
- **Właściciel i administrator organizacji** widzą, kto do niej należy i w jakiej roli. Treningów nie widzą.
- **Studio** widzi Twoje rezerwacje i obecność.
- **Inne osoby z Twojej organizacji** widzą to, co sam publikujesz, w zakresie, który wybierzesz: prywatnie, znajomi albo wszyscy w organizacji.
- **Moderator** widzi zgłoszone treści, a wyznaczona osoba ocenia zdjęcia przed publikacją. Nie widzi treningów.
- **Operator** (obsługa serwera) ma techniczny dostęp do danych. Korzysta z niego tylko wtedy, gdy trzeba naprawić usterkę albo wykonać Twój wniosek.

## 7. Komu powierzamy dane

| Kto | Co |
|---|---|
| [Dostawca serwera, UE] | serwer One z bazami i kopiami z ostatnich dwóch tygodni |
| [Dostawca drugiej lokalizacji, UE] | te same kopie, zaszyfrowane. Dostawca nie ma klucza |
| Supabase (UE) | logowanie kontem BiegaMy.run |
| intervals.icu | tylko jeśli połączysz zegarek. My czytamy Twoje aktywności, niczego tam nie wysyłamy |

Umowy powierzenia z dostawcami serwera i kopii trzeba zawrzeć przed Betą. [Do uzupełnienia po wyborze.]

## 8. Jak długo

Dopóki masz konto. Dokładna tabela jest w `RETENCJA.md`. Najważniejsze:

- Po usunięciu konta dane znikają od razu z działającej aplikacji, z kopii na serwerze zwykle w kilka minut, a z zaszyfrowanych kopii w drugiej lokalizacji najpóźniej przy następnej wysyłce, czyli zwykle w ciągu godziny.
- Zostaje jedna rzecz: zaszyfrowany skrót losowego numeru i dzień usunięcia, przez [90] dni. Dzięki temu stara kopia zapasowa nie przywróci Twojego konta.
- Zostaje też historia ról i zgód pod losowym numerem, którego nic już nie łączy z Tobą. [Okres do ustalenia.]

## 9. Twoje prawa i jak z nich skorzystać

W zakładce **Moje dane** sam, bez pisania do nas:

- pobierzesz kopię wszystkich swoich danych, w wersji do czytania i do przeniesienia,
- usuniesz konto. To nieodwracalne, dlatego prosimy o hasło i wpisanie słów USUŃ KONTO.

Możesz też poprawić swoje dane, cofnąć każdą zgodę, sprzeciwić się przetwarzaniu, zażądać jego ograniczenia i złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych. Jeśli nie możesz się zalogować, napisz do nas.

**Usunięcie konta w BiegaMy.run nie usuwa profilu One i odwrotnie.** Najpierw usuń profil One. Jeśli konto BiegaMy.run już usunąłeś, napisz, a usuniemy profil One za Ciebie.

Twoje wpisy, komentarze i wiadomości znikają w całości, także u innych. Zostają: plan i oceny, które jako trener dałeś zawodnikom (bez Twojej nazwy), oraz zgłoszenia cudzych treści.

## 10. Zdjęcia

Z każdego zdjęcia usuwamy metadane, na przykład miejsce i model telefonu. Przed publikacją ogląda je moderator. Zobaczą je tylko osoby, które widzą Twój wpis. Jeśli zdjęcie zostanie odrzucone, zobaczysz powód i możesz się raz odwołać. Odwołanie rozpatruje inna osoba.

## 11. Pamięć przeglądarki

Nie używamy ciasteczek. Sesja jest zapisana w pamięci przeglądarki i znika po zamknięciu karty. Jeśli zaznaczysz „Zapamiętaj mnie", zostaje na tym urządzeniu do wylogowania. Nie zaznaczaj tego na wspólnym komputerze.

## 12. Bezpieczeństwo

Połączenie jest szyfrowane. Trenerzy, właściciele i obsługa logują się z drugim składnikiem. Serwer nie zapisuje dziennika odwiedzin ani adresów IP w dzienniku błędów. Kopie poza serwerem są zaszyfrowane kluczem, którego na serwerze nie ma. Jeśli dojdzie do naruszenia, które może Ci zaszkodzić, napiszemy do Ciebie.

## 13. Wiek i zmiany

Do Bety zapraszamy osoby, które ukończyły [16 / 18] lat. O zmianach tego dokumentu powiemy w aplikacji, zanim zaczną obowiązywać.
