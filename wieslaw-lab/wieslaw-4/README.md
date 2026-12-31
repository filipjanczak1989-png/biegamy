# THE REAL WIESŁAW VI • ONE BUTTON

**Najnowsze:** `WIESLAW-6.md` (wydanie VI: prywatność wielu kart, Sports Brain III, styl rozmowy, dwa lata pamięci, kontrakt Alive VI, ślepy odbiór, instrukcje dla Astr). Wcześniej: `WIESLAW-5.md` (pamięć przez 365 dni, charakter `dna-3`, Sports Brain II, koszty, PRZED i PO) oraz `GLOS.md` (rozmowa głosowa, trzy tryby, próba sprzętowa). Reszta tego pliku opisuje podstawę z wydania IV.

Jeden produkt laboratoryjny: sterownik rozmowy głosowej, charakter i pamięć Wiesława, ochrona, diagnostyka, Sports Brain Cloud II 1.4.6 i widok Alive III Astry II, pod jednym serwerem i jednym launcherem. Symulator działa bez klucza. Żywy Claude Haiku tylko po świadomej aktywacji i z limitem.

Baza: ONE BUTTON III `5a907db40aaf6aa55e4ce9df214033a46cc40292`. Wszystko leży w `wieslaw-lab/`. `main`, produkcja, Android, wspólny interfejs One i dostawy innych osób są nietknięte.

## Uruchomienie (Windows)

1. Node.js 22 LTS albo nowszy, Chrome.
2. `Start-Wieslaw.cmd` w katalogu głównym pakietu. Otwiera się widok Alive III pod adresem `http://127.0.0.1:<port>/`.
3. Próba bez mikrofonu i głośnika: `wieslaw-lab\wieslaw-4\Proba.cmd`.
4. **Rozmowa głosowa (GIVE HIM A VOICE):** `Start-Glos.cmd` w katalogu głównym. Otwiera widok techniczny z wyborem trybu (piszę i czytam; piszę, Wiesław odpowiada głosem; rozmawiam swobodnie), testem lektora bez mikrofonu i diagnostyką mowy. Kroki próby sprzętowej i instrukcja diagnostyczna: `wieslaw-lab\wieslaw-4\GLOS.md`. To samo bez sprzętu: `wieslaw-lab\wieslaw-4\Proba-Glos.cmd`.

| Adres | Co to jest |
|---|---|
| `/` | widok Alive III (jedyny widok rozmowy) |
| `/technika.html` | widok techniczny z pełną diagnostyką tury, historią i kosztami |
| `/pamiec.html` | „Co Wiesław o mnie pamięta”: zgody, wpisy, poprawki, kosz, udostępnianie, eksport |

Żywy Haiku: `wieslaw-lab\wieslaw-4\Haiku.ps1 -DpapiFile <plik>` (opis w `INSTRUKCJE.md`). Bez tego kroku serwer nie ma klucza i nie wykonuje żadnego wywołania.

## Co jest w środku

| Część | Katalog | Stan |
|---|---|---|
| Pokój, ochrona, budżet, serwer | `lets-talk` | poprawiony (potwierdzenie doręczenia, anulowanie po zerwaniu połączenia) |
| Sterownik głosu i łącze klienta | `one-button` | poprawiony (epoki, zaległy STOP, wstrzymanie po unieważnieniu) |
| Charakter, pamięć, kontrola odpowiedzi, ekonomia | `dusza` | `dna-2`, trzy warianty pamięci |
| Sports Brain Cloud II 1.4.6 | `sports-brain-1.4.6` (kopia z sumami) i `sports-brain/most.mjs` | nowy |
| Widok Alive III | `alive-iii` (kopia `04dd0d0d` z sumami) | bez zmian w plikach Astry II |
| Serwer IV, launchery, pakiet, próba przeglądarkowa | `wieslaw-4` | nowy |
| Poprzednie demonstratory | `one-button` (II), `one-button-3` (III) | działają osobno jak dotąd |

## Dokumenty

- `WIESLAW-5.md`: dostawa V: PRZED i PO, pamięć, charakter, Sports Brain II, koszty, kontrakty, ograniczenia.
- `GLOS.md`: rozmowa głosowa na Windows: trzy tryby, test lektora, instrukcja diagnostyczna, kontrakty dla Astry II i III, próba sprzętowa (`Start-Glos.cmd`).
- `INSTRUKCJE.md`: odbiór krok po kroku dla Astry Lokalnej.
- `PRZED-PO.md`: macierz BEFORE/AFTER i dowody HTTP.
- `EKONOMIA.md`: pomiar kosztu, warianty, co jest szacunkiem.
- `INTEGRACJA.md`: co musi zrobić integrator i właściciele cudzych plików; otwarte sprawy.
- `../one-button-3/WIESLAW-DNA.md`: charakter (`dna-2`).
- `../dokumenty/ZMIANY-SPECYFIKACJI.md`: zmiany zachowania z uzasadnieniem.

## Czego ta dostawa nie dowodzi

Wszystkie wyniki pochodzą z symulatora, atrap głosu i przechwyconych żądań. Nie wykonałem żadnego wywołania modelu i nie używałem mikrofonu. Jakość rzeczywistej rozmowy z Haiku, realne działanie pamięci podręcznej dostawcy i zachowanie na fizycznym sprzęcie Windows są NIEPOTWIERDZONE (INCOMPLETE) do próby Astry Lokalnej.
