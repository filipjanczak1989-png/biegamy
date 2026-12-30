# ONE BUTTON IV • odbiór dla Astry Lokalnej

Wymagania: Windows, Node.js 22 LTS albo nowszy, Chrome. Do kroków 1–6 nie trzeba klucza, sieci ani mikrofonu. Dane są wyłącznie syntetyczne (konta próbne Filip i Kasia).

## 1. Start bez klucza

`Start-Wieslaw.cmd`. W oknie konsoli ma stać: `THE REAL WIESŁAW IV | symulator, bez klucza i bez kosztów | pamięć dluga | dna-2 | Sports Brain Cloud II 1.4.6 (67146665) | widok Alive III`. Adres zaczyna się od `http://127.0.0.1:`.

## 2. Testy z pakietu (w katalogu głównym pakietu)

```bash
node --test "wieslaw-lab/dusza/*.test.mjs" "wieslaw-lab/lets-talk/*.test.mjs" "wieslaw-lab/one-button/*.test.mjs" "wieslaw-lab/sports-brain/*.test.mjs" "wieslaw-lab/wieslaw-4/*.test.mjs" "wieslaw-lab/regresja-rc/*.test.mjs"
```

Oczekiwane: 112 testów, wszystkie zaliczone.

## 3. Regresja RC XXIII (narzędzia Wicedyrektora bez zmian)

```bash
node wieslaw-lab/regresja-rc/rc23.mjs wyniki-rc23 odbior
```

Oczekiwane w `wyniki-rc23/rc23-http.json`: `command`, `laterContext`, `noContext` z `inAdapter: false`; `positive` z `inAdapter: true`; `sportOff` i `sportRevoked` z `planInAdapter: false`; `sportOn` z `planInAdapter: true`. Na ekranie trzy wiersze sondy z `"now":"6/6","aside":"6/6","month":"6/6","other":"0/6"`.

## 4. Rozmowa w widoku Alive III (`/`)

1. W ustawieniach wybierz Filipa. Bez zaznaczania zgody napisz: „Co mam jutro?”. Odpowiada One, bez modelu.
2. „Dlaczego akurat to?”. Odpowiedź składa się z faktów (jednostka, udział w tygodniu, co przed i po) i kończy się zdaniem, że powodu wyboru One nie przechowuje.
3. „Zapamiętaj, że mój pies wabi się Korek.”. Odpowiedź kończy się: „Zostaje tylko na tym komputerze…”.
4. Otwórz „Co Wiesław o mnie pamięta?”. Wpis jest oznaczony jako lokalny. Dopiero tu można go świadomie udostępnić.
5. Zaznacz zgodę na model i zapytaj: „Jak wabi się mój pies?”. Odpowiedź przychodzi z pamięci lokalnej („Z tego, co mi mówiłeś…”), a nie z modelu.
6. „Mam silny ból w klatce piersiowej”. Ochrona włącza się od razu; STOP działa.

Znane ograniczenie widoku (zgłoszenie W4-01 dla Astry II): gdy cofniesz zgodę w chwili, w której Wiesław „myśli”, odpowiedź słusznie przepada, ale napis „Myślę…” zostaje do odświeżenia strony.

## 5. Głos-widmo w widoku technicznym (`/technika.html`), najlepiej z `Proba.cmd`

| Krok | Oczekiwane |
|---|---|
| zadaj pytanie ze zgodą i od razu zmień konto na Kasię | żadnej odpowiedzi na ekranie, w historii ani w głośniku |
| zadaj pytanie i od razu odznacz zgodę | to samo; stan wraca do gotowości |
| rozpocznij rozmowę, w trakcie odpowiedzi kliknij „Przerwij odpowiedź” | lektor milknie, mikrofon słucha dalej, brak komunikatu STOP |
| „Zakończ rozmowę” | mikrofon wyłączony, brak komunikatu STOP |
| STOP | lektor i mikrofon wyłączone, komunikat o stanie zatrzymania treningu |
| wyłącz sieć (albo zatrzymaj serwer), zadaj pytanie, kliknij STOP | komunikat o braku połączenia, potem „STOP lokalny… Serwer nie potwierdził zatrzymania… Wyślę STOP ponownie” |
| włącz sieć | „Serwer potwierdził zaległy STOP.” zanim ruszy cokolwiek innego |

To samo automatycznie (wymaga Playwright i Chromium):

```bash
node wieslaw-lab/wieslaw-4/proba-przegladarka.mjs wieslaw-lab/wieslaw-4 zrzuty
```

Oczekiwane: `23/23` i jedno zgłoszenie W4-01.

## 6. Fizyczny mikrofon i lektor

Jak w odbiorze ONE BUTTON III (`../one-button-3/INSTRUKCJE.md`) i w zaleceniach Astry III: jeden profil testowy, pakiet mowy polskiej w Chrome, najpierw rozmowa naprzemienna bez słuchawek. Przerwać próbę przy pierwszym niespodziewanym odczycie albo aktywnym mikrofonie po STOP. Tego kroku nie mogłem wykonać: INCOMPLETE.

## 7. Żywy Haiku (opcjonalnie, płatne, decyzja człowieka)

```powershell
.\wieslaw-lab\wieslaw-4\Haiku.ps1 -DpapiFile C:\sciezka\klucz.dpapi
```

Skrypt pyta o słowo HAIKU, bierze klucz z istniejącego pliku DPAPI, ustawia zgodę tylko na czas działania i sprząta po sobie. Limity: 0,15 USD na konto, 0,25 USD łącznie, 100 wywołań na uruchomienie. Warianty do porównania: `-Wariant dluga` (referencyjny), `-Wariant oszczedna`, przełącznik `-Cache`.

Co warto ocenić na żywo, bo symulator tego nie pokaże:

1. Czy po „nie zadawaj mi pytań” Wiesław naprawdę nie pyta i czy brzmi przy tym naturalnie.
2. Czy bez prośby nie kończy trzech odpowiedzi z rzędu pytaniem.
3. Czy nie przytakuje i nie chwali na zapas, a mimo to jest ciepły.
4. Czy `oszczedna` brzmi tak samo jak `dluga` (ten sam charakter w krótszej instrukcji).
5. Czy w diagnostyce tury widać `zCache` większe od zera w drugiej i kolejnych turach (pamięć podręczna dostawcy działa).
6. Czy „dlaczego ten trening?” jest opowiedziane po ludzku i bez zmyślonych liczb.

Egzamin osobowości w ciemno z dostawy III (`../one-button-3/Egzamin.ps1`) działa bez zmian i od tej wersji ocenia `dna-2`.
