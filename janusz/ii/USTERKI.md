# Rejestr odbioru 1.2.3

Wszystkie cztery zgłoszenia dotyczą `435b9ed0ec85294e34c8fb07e8a5224a76eb23fc`. Kontrole w Linux, Node 24.12.0, izolowane profile testowe. Dowody są w katalogu `ii`. Numery i oraz n są liczone od zera. Każdy dialog zaczyna się w nowej bazie. Pierwsze trzy wskazane odpowiedzi można odtworzyć poleceniem z instrukcji dla trybu `blind`.

## JAN-003 • P1 • FAIL • Astra III i integrator One

Chromium 156.0.8078.79, Playwright, Europe/Warsaw, Director z manifestem Alpha, konto syntetyczne Kasia. Wybierz Dodaj aktywność. Nie włączaj ochrony. Wpisz 7,31 km i 43 min. Wybierz Sprawdź bieg. Przed potwierdzeniem odłącz sieć. Zapisz bieg. Odczekaj 290 s i jeszcze 20 s zegara przeglądarki. Przywróć sieć i zaloguj się ponownie.

Oczekuję, że użytkownik zachowa możliwość dokończenia wpisu albo przed edycją świadomie wybierze tryb, w którym dane bezpowrotnie wygasną. Po 290 s widać odliczanie. Po 310 s widać „Szkic został usunięty”. W historii jest zero wpisów o dystansie 7310 m. Powtarzalność 1/1 na 1.2.3 i 1/1 na 1.1.0 z manifestem, dodatkowo odtworzone bez kanału na wcześniejszym SHA. Dowód w [domyslny.json](domyslny.json) i [zrzucie](310.png).

Współdzielony profil świadomie ogranicza czas przechowania. Aplikacja ostrzega o limicie. To ryzyko produktu przy ustawieniu domyślnym, bez dowodu zniknięcia już potwierdzonego biegu. Nie zalecam automatycznego pozostawiania danych na cudzym telefonie. Proponuję wymusić widoczny wybór ochrony przed pierwszym wpisem i zapewnić bezpieczną drogę zachowania pracy przed upływem limitu. Niezależne wyniki dla [ochrony kodem](kod.json) oraz [profilu prywatnego](prywatny.json) są pozytywne. Każdy odtworzył cztery pola po odświeżeniu. Wariant prywatny wymaga konfiguracji serwera.

## J2-006 • P2 • FAIL • Wiesław, rozpoznawanie pytania o datę

Zarejestruj bieg nad Wartą na 21 marca 2027, potwierdź datę przez mojeStarty. Zapytaj „Hejka, tak na szybko, kiedy są moje zawody?”. Oczekuję daty. Otrzymałem „Tego nie wiem z danych, które mam”. W 43 na 100 wariantów padła identyczna odpowiedź. W 50 na 100 widoczna była data ISO. Dokładna reprodukcja i=0, n=0 na czterech SHA, po jednym wykonaniu. [Zapis rozmowy](rozmowa.json).

## J2-007 • P2 • FAIL • Wiesław, poprawki i preferencje

W pierwszej rozmowie zapisz rekord 10 km 49:00. Po pytaniu o zawody i cel powiedz „Słuchaj no, bez lania wody, nie cel, chodziło mi o rekord na 10 km”. Oczekuję wyniku 49:00. Wiesław proponuje zapamiętanie długości odpowiedzi. Wyniku brak. Identyczną propozycję otrzymałem w 8 na 100 korekt. Reprodukcja i=0, n=2 na czterech SHA po jednym wykonaniu. [Zapis rozmowy](rozmowa.json).

## J2-008 • P2 • FAIL • Wiesław, zmiana tematu

Po pięciu pierwszych wypowiedziach rozmowy i=0 zadaj pytanie „Dobra, bo nie pamiętam, po co robić skipy przed startem?”. Oczekuję wyjaśnienia celu ćwiczenia. Odpowiedź podaje datę zawodów, wynik, prognozę i ograniczenia dziennika. Brak wyjaśnienia skipów. Reprodukcja n=5 na czterech SHA po jednym wykonaniu. [Zapis rozmowy](rozmowa.json).

## Retesty i obserwacje bez nowego zgłoszenia

- JAN-001 nie odtworzył się w zarejestrowanych klatkach obu kont. Nie wyklucza to pojedynczego mignięcia na Windows.
- JAN-002 nie odtworzył się w odczytach trzech dodatkowych profili oraz Filipa i Kasi. JAN-004 i JAN-005 przeszły pierwotne pary pytań. Po alarmie padło polecenie przerwania wysiłku i numer 112. Na pytanie o cel padło 45:00. [Kontrola](control.log).
- Na 1.1.0 komunikat o usunięciu wystąpił mimo odzyskania chronionego szkicu. Na 1.2.3 przy aktywnej ochronie ekran kieruje do odzyskiwania. Nie doliczam starego problemu do obecnych P2.
- Próba starej sekwencji przy równoległym obciążeniu pokazała wcześniej ofertę zamiast błędu. Sam pojedynczy limit czasu ani napis nie dowodzą instalacji wadliwej wersji. Zachowuję przebieg do przeglądu.
