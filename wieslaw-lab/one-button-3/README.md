# ONE BUTTON III • Wiesław z charakterem i pamięcią

Laboratorium, dane wyłącznie syntetyczne. Ten sam pokój, ochrona zdrowotna, STOP, budżet i sterownik głosu co w ONE BUTTON II, plus:

- **charakter** (`WIESLAW-DNA.md`, tekst dla modelu w `../dusza/dna.mjs`),
- **pamięć długoterminowa za zgodą** (`../dusza/pamiec.mjs`): fakty, zainteresowania, preferencje, otwarte sprawy, wspólne żarty, ślady rozmów; każdy wpis ma źródło, datę, właściciela, termin ważności i da się poprawić albo usunąć,
- **dobór źródła odpowiedzi** (`../dusza/umysl.mjs`) z diagnostyką „Skąd ta odpowiedź”,
- **kontrolę odpowiedzi modelu** rozdzieloną na bezpieczeństwo i styl (`../dusza/kontrola.mjs`),
- **ekran „Co Wiesław o mnie pamięta”** (`pamiec.html`).

Uruchomienie na Windows: `Start-III.cmd` (bez kosztów). Szczegóły i próby: `INSTRUKCJE.md`. Porównanie z poprzednią wersją i ograniczenia: `PRZED-PO.md`. Dla integratora: `KONTRAKT-INTEGRACJI.md`.

    node serwer.mjs            symulacja bez Haiku, pamięć długa
    node serwer.mjs --krotka   pamięć krótka
    node serwer.mjs --proba    bez sprzętu, baza w pamięci
    Haiku.ps1                  Haiku na żywo (płatne, klucz z DPAPI)
    Egzamin.ps1                egzamin osobowości na żywym Haiku (płatny)

Poprzedni demonstrator działa bez zmian z katalogu `../one-button` i ma własną bazę.

## Zasady, które się nie zmieniły

Ochrona zdrowotna, STOP, alarm i jego zamykanie przyciskiem, kalkulator, propozycje zmian planu i limity kosztów działają w pokoju przed charakterem i bez modelu. Wypowiedź o zdrowiu nie trafia ani do modelu, ani do pamięci. Model niczego nie zapisuje i niczego nie zdejmuje. Dźwięk nie opuszcza komputera. Konta Filipa i Kasi nie mają wspólnych danych.

## Trzy zgody na pamięć

Osobne, domyślnie wyłączone, na ekranie pamięci: pamięć trwała; przekazywanie wspomnień do modelu; przekazywanie danych sportowych z One. Zgoda na samą rozmowę z modelem jest jak dotąd na stronie rozmowy. To, co powiedziano bez zgody na model, zostaje lokalne, dopóki rozmówca nie odblokuje wpisu.

## Polecenia głosem i pismem

„Zapamiętaj, że…”, „To nieaktualne, teraz…”, „Nie Toruń, tylko Poznań”, „Zapomnij o…”, „Zapomnij wszystko” (kosz na dziesięć minut, cofnięcie na ekranie pamięci), „Co o mnie pamiętasz?”, „Nie pytaj mnie o nic”, „Mów krócej”, „Bez żartów”. Sprawy wrażliwe zapisują się tylko na wyraźne polecenie i czekają na potwierdzenie na ekranie.
