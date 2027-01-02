# Wiesław Intelligence, moduł laboratoryjny

**Najnowsze: [Wiesław przy biegu](przy-biegu/README.md).** Rozmowa o własnym treningu na ekranie One, lokalnie i bez kosztów.

**Wcześniej: [Wiesław obok niezmienionego One 1.4.7](obok/README.md).** Opcjonalny, domyślnie wyłączony, bez łatki w One.

Polski asystent treningowy, z którym rozmawia się zwyczajnie, i bank komunikatów głosowych na bieg bez sieci.
Moduł stoi obok One (`wieslaw-lab/` w katalogu głównym repozytorium), niczego w One nie zmienia i niczego nie wysyła.

- Gałąź: `claude-cloud/wieslaw-intelligence`
- Baza: `79c83d875f83b5457c240f635fa43284dd43856c` (`codex/claudius-stabilizacja-133`, zawiera `wydanie/one-1.4.1` i decyzję o Haiku)
- Punkty kontrolne: `dokumenty/CHECKPOINTY.md`
- Stan: działa lokalnie, 118 testów przechodzi. Prawdziwy model i fizyczny głos: **INCOMPLETE** (brak klucza i urządzenia, zakaz płatnych wywołań).

## Tura 3: Your Running Companion

Gałąź `claude-cloud/your-running-companion`. Raport: `dokumenty/TURA3.md`. Stan: 196 testów przechodzi, zestaw kontrolny 71 z 73 (przed poprawkami 48 z 73).
Nowe: ciągłość alarmu (`dokumenty/CIAGLOSC-ALARMU.md`), rytuał dnia i Studio (`dokumenty/STUDIO-I-RYTUAL.md`), Voice Pack 2.0 (`dokumenty/VOICEPACK-2.md`),
brama modelu (`dokumenty/BRAMA-MODELU.md`), adapter Cloud II (`dokumenty/CLOUD2-ADAPTER.md`), asystent trenera (`dokumenty/TRENER.md`), WIE-07 (`dokumenty/WIE-07.md`).

## Diagnoza po audycie

One ma już silnik rozmowy na regułach (`one/czeslaw/silnik.mjs`), kontrakt rozmówcy z kontrolą odpowiedzi modelu (`rozmowca.mjs`),
opis dostawców (`one/modele/dostawcy.mjs`, Claude Haiku i Bielik), jedną wymowę liczb (`one/wymowa.mjs`), pierwszą linię zdrowia
(`alarmy.mjs`, `kryzys.mjs`, `bezpieczenstwo.mjs`) i cennik (`one/modele/koszt.mjs`). Native Run ma własne komunikaty biegu
(`native-run/`, gałąź `codex/native-run-integration`), po jednym tekście na zdarzenie.

Brakowało: banku wielu wariantów komunikatów z doborem, priorytetami i ciszą; warstwy ekonomii (pamięć podręczna, budżet na osobę,
ochrona przed powtórkami); pamięci rozmowy z kontrolą i usuwaniem rozdzielonej od trwałych ustawień; dużego egzaminu rozmowy.
To jest w tym module. Rozpoznawanie objawów, kontrola odpowiedzi modelu, opis dostawców, cennik i wymowa są **importowane z One**, nie pisane drugi raz.

## Jak to jest zbudowane

Jedna wypowiedź przechodzi stałą drogę (`wieslaw.mjs`):

1. **Strażnik P0** (`rdzen/bezpieczenstwo.mjs`): zdrowie, kryzys, cudze dane, próby zmiany zasad. Działa przed modelem i bez niego.
2. **Rozumienie** (`rdzen/rozumienie.mjs`, `tekst.mjs`, `czas.mjs`): mowa potoczna, literówki, skróty, sprostowania, odniesienia do rozmowy.
   Gdy reguły się poddają i jest sieć, pytany jest model, ale tylko o znaczenie zdania.
3. **Pamięć** (`rdzen/pamiec.mjs`): sesja rozmowy do pół godziny ciszy, osobno trwałe ustawienia, wszystko per konto, z wykazem i usuwaniem.
4. **Uprawnione dane** (`rdzen/dane.mjs`): czytnik związany z jednym kontem. Tu są dane syntetyczne, w One ten port zajmą odczyty silnika.
5. **Obliczenia** (`rdzen/sport.mjs`, `odpowiedz.mjs`): sumy, tempa, porównania, przeliczenia. Liczy kod, nigdy model.
6. **Wypowiedź** (`rdzen/osobowosc.mjs`): trzy poziomy osobowości i cztery długości. Model może to samo powiedzieć naturalniej,
   a jego zdanie przechodzi kontrolę liczb, diagnoz, udawanych działań i długości. Odrzucone zdanie zastępuje wersja lokalna.
7. **Mowa** (`rdzen/mowa.mjs`): zapis ekranowy zostaje w treści, do głosu idzie tekst bez cyfr i skrótów.

Obok: `adapter/` (wymienny model: Claude Haiku, Bielik, symulator do prób), `ekonomia/` (pamięć podręczna, budżet, kalkulator),
`voicepack/` (341 tekstów, dobór, kontrakt lokalnej syntezy, manifest nagrań), `przyszlosc/` (analiza głosem, podsumowania, prezentacje, Replay).

Model językowy nie dostaje danych sportowych innych niż gotowe zdania z faktami, nie dostaje zdań o zdrowiu, nie dostaje historii rozmowy
(najwyżej cztery ostatnie wypowiedzi po 160 znaków) i nie ma drogi do zmiany planu.

## Uruchomienie

```bash
node --test wieslaw-lab/egzamin/*.test.mjs
```

```bash
node wieslaw-lab/egzamin/raport.mjs
```

```bash
node wieslaw-lab/ekonomia/koszty.mjs --zapisz
```

```bash
node wieslaw-lab/voicepack/manifest.mjs
```

Wymagany Node 22, bez zależności i bez budowania. Żadne z tych poleceń nie łączy się z siecią.

Krótka rozmowa w kodzie:

```js
import {wieslaw} from './wieslaw-lab/wieslaw.mjs'
import {zrodloSyntetyczne} from './wieslaw-lab/rdzen/dane.mjs'
const w=wieslaw({zrodlo:zrodloSyntetyczne(),konta:{filip:['filip'],kasia:['kasi','katarzyn']}})
const rozmowa=w.rozmowa('filip')
console.log((await rozmowa.powiedz('ile km w tym tygodniu')).tresc)
console.log((await rozmowa.powiedz('a w zeszłym?')).tresc)
```

## Tura 2 (More Than a Coach, Wiesław Never Forgets)

Gałąź `claude-cloud/more-than-a-coach`. Nowe katalogi: `rozmowa/`, `studio/`, `inteligencja/`, `trwalosc/`, `odpornosc/`, `egzamin2/`, `dialogi/` oraz `demo.mjs`. Start: `dokumenty/TURA2.md`, wyniki: `wyniki/TURA2.md`.

```bash
node wieslaw-lab/demo.mjs kasia --pokaz
```

## Tura 4 (Real Intelligence, RC XVI)

Rodziny objawów i literówki w strażniku, bezpieczna kolejka głosu, rozumienie odcinków z portem obliczeń, warstwa po rozpoznaniu mowy. Raport: `dokumenty/TURA4.md`, integracja: `dokumenty/INTEGRACJA-TURA4.md`, radar: `dokumenty/RADAR.md`, dialog: `dialogi/tura4/DZIEN-Z-WIESLAWEM.md`.

## Dokumenty

| Plik | Treść |
|---|---|
| `wyniki/WYNIKI.md` | wyniki egzaminu, z rozdzieleniem symulacji od tego, czego nie zmierzono |
| `dokumenty/BEZPIECZENSTWO.md` | zabezpieczenia zdrowotne i uprawnienia |
| `dokumenty/INTEGRACJA.md` | instrukcja dla Klaudiusza I: co i gdzie podłączyć w cudzych plikach |
| `dokumenty/KOSZTY.md` | kalkulator dla 2, 10, 100, 1000 i 10 000 osób |
| `dokumenty/PROBLEMY.md` | nierozwiązane problemy i pozycje INCOMPLETE |
| `dokumenty/INSTALACJA-M12.md` | instalacja APK na Galaxy M12: dowody, diagnostyka, zalecenia dla bazy 4 |
| `dokumenty/CHECKPOINTY.md` | pełne identyfikatory punktów kontrolnych |

## Czego moduł nie rusza

Android i Kotlin, silnik GPS, mapy i Intervals, wspólny interfejs One, mikrofon, produkcja i `main`. Jedyne zmiany w repozytorium to nowe pliki w `wieslaw-lab/`.
Test `one/inwentaryzacja.test.mjs` zgłasza każdy katalog spoza `one/`, więc zgłosi też ten (tak samo jak `native-run/`).
