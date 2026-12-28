# Wiesław na siłowni: trening siłowy, Smart Mirror i miejsca w klubie

Dla właściciela projektu i dla agentów, którzy pracują obok. Wszystko działa wyłącznie w laboratorium: poza nim serwer odpowiada 503 (moduł `studio-os-silownia`).

Wiesław to dawny Wiesław. Zmieniło się imię widoczne dla człowieka, nie silnik: nazwy techniczne zostają zgodnie z `czeslaw/JEDEN-WIESLAW.md`. Studio OS nie ma drugiego silnika rozmowy. Ma tylko miejsca, godziny i krótkie zdania z faktów, które dany ekran i tak zna.

## Gdzie jest i co robi

| Miejsce | Co mówi | Skąd to wie |
|---|---|---|
| Kiosk w recepcji | gdzie podejść i co zeskanować | stan kiosku |
| Ekran z grafikiem | za ile minut zaczynają się następne zajęcia i ile jest miejsc | kalendarz |
| Tablet i maszyna | który krok trwa i jaki ma wysiłek | trening przy stanowisku |
| Smart Mirror | pokaz ćwiczenia, seria, przerwa, podsumowanie | przebieg sesji |
| Arena | numer toru najbliżej własnego celu | Arena |
| Aplikacja klienta | jego plan, wyniki i propozycje zmian | dane tej osoby |
| Panel trenera | dzień: jego zajęcia i plany | zajęcia, które prowadzi |
| Panel recepcji | wejścia dziś i to, co wymaga uwagi | dzień klubu |
| Panel właściciela | sumy: wejścia, zajęcia, karnety, serwis | te same sumy co w raportach |

**Godziny pracy.** Klub ustala je na każdy dzień, najwyżej dwanaście godzin, z przerwą na herbatę. Domyślnie pracuje od 9 do 17, w sobotę krócej, w niedzielę wcale. Poza godzinami ekran mówi, kiedy wróci, a ćwiczenie i liczenie serii działa dalej bez niego.

**Czego nie robi na ekranach wspólnych.** Nie mówi imion, nie pokazuje historii ani rekordów, nie wspomina o zdrowiu ani pieniądzach. Klub nie może tego włączyć. Żart jest najwyżej jeden, delikatny i z zamkniętej listy. Nie pada przy bólu, zgodzie, odmowie ani błędzie.

## Trening siłowy

- Serie, superserie i obwody; powtórzenia albo czas; ciężar co pół kilograma; przerwy; odczucie wysiłku jako RIR albo RPE. To jedna miara: RPE = 10 − RIR.
- Pięć gotowych planów i własne plany trenera dla osoby albo dla całych zajęć. Grupa dostaje rozpiskę stacji z numerami, bez nazwisk.
- Każde ćwiczenie ma opis, uwagę i zamienniki o tym samym wzorcu ruchu. Zajęta maszyna podpowiada wolny zamiennik.
- Historia, rekordy i szacunek na jedno powtórzenie są tylko dla tej osoby. Trener widzi wyniki z planu, który sam przypisał, dopiero gdy osoba na to pozwoli.
- Propozycja zmiany ciężaru ma zawsze powód i **czeka na decyzję osoby**. Po trzech tygodniach przerwy proponuje lżej.
- Tydzień biegowy: plan mówi, w który dzień mocne nogi nie zderzą się z mocnym biegiem. To zasada układania tygodnia, nie zakaz.
- Kilogramy nie zamieniają się w kilometry, a trening siłowy nie daje odznak biegowych.
- Klub widzi sumy od pięciu osób, bez nazwisk i ciężarów.

Zasady liczenia są jawne i stoją w `studio/ruch.mjs`. Żadna nie używa modelu AI.

## Smart Mirror

```
wybór → pokaz ćwiczenia → odliczanie → seria → zapis → przerwa → … → podsumowanie → koniec
```

1. Trening zaczyna osoba w telefonie, recepcja na jej prośbę albo gość bez konta.
2. **Serię zaczyna człowiek**, nigdy upływ przerwy. **Powtórzenia zatwierdza człowiek**, nigdy licznik.
3. Pauza i „Zakończ trening” działają z każdego etapu i zapisują to, co już zrobione. Po dziesięciu minutach ciszy sesja zamyka się sama, a stanowisko się zwalnia.
4. Gość nie zostawia śladu i dostaje tylko plan bez ciężarów.
5. Lustro, tablet i telefon rysuje ten sam kod, więc sesję można dokończyć na innym ekranie.

**Lustro nie ocenia techniki.** Przyjmuje dwie liczby: powtórzenia i to, na ile jest ich pewne. Poniżej 60% liczba nie trafia do licznika, a Wiesław mówi, że nie widzi dobrze. W laboratorium te liczby pochodzą z symulatora. Obraz ani punkty ciała nie mają miejsca w kontrakcie. Rysunek ruchu jest schematem i ekran to mówi.

### Postać: trzy warianty

| Wariant | Co widać | Kiedy |
|---|---|---|
| animowany | obecny portret, lekki ruch zależny od stanu | domyślnie |
| nieruchomy | ten sam portret bez ruchu | wybór na ekranie albo ustawienie „ogranicz ruch” w systemie |
| sam tekst | zdania bez postaci | wybór na ekranie |

Ruch rysunku ćwiczenia słucha tego samego ustawienia.

## Propozycja dla Klaudiusza V

**Stan: propozycja jednej strony, bez potwierdzenia.** W `codex/czeslaw-alive` (`c3d9c3d7`) nowy wygląd postaci jest odrzucony przez Dyrektora i nie wolno go nigdzie wstawiać. Dlatego lustro używa obecnego portretu, a „animowany” znaczy dziś drobny ruch tego portretu, nie mimikę.

- Miejsce na postać: jeden plik `studio/ekran/postac.mjs`, stała `ALIVE`. Gdy powstanie przyjęta postać, wystarczy podać funkcję z kontraktu `INTEGRACJA-ALIVE.md`: `zbuduj({kontener,adres,kadr,ograniczony,sygnal}) → {stan,usta,mow,pauza,zwolnij}`.
- Stany, które wysyła lustro: `spoczynek, powitanie, sluchanie, namysl, mowienie, wyjasnianie, motywowanie, radosc, gratulacje, pozegnanie`. Na ekranie wspólnym nigdy `troska` ani `ostrzezenie`.
- Kadr na lustrze 1080 × 1920: portret 300 px w sesji, 460 px na wolnym stanowisku. Postać nie zasłania licznika ani przycisków.
- Potrzebne od Dyrektora: grafika wzorcowa postaci. Do Klaudiusza V nie dotarła.

## Kontrakty dla pozostałych

| Kto | Co dostaje | Czego potrzebujemy |
|---|---|---|
| Klaudiusz I | dziennik wizyt i przeliczanie ról tylko dla zmienionego klubu; nowy numer budowy bazy (3); próba Chromium `lustro`, razem 51 | złożenia gałęzi i próby na docelowym serwerze |
| Klaudiusz II | tematy `sila`, `silaWyniki`, `silaZmiany`, `silaKiedy`, `mojDzien` i `mojKarnet` w jednym silniku; zamknięta lista żartów w `studio/wieslaw.mjs` | przyjęcia reguł w `czeslaw/lokalne.mjs` i własnej listy żartów |
| Klaudiusz III | sesja siłowa po zakończeniu trafia do zwykłego zapisu aktywności, gdy osoba tak wybierze | wspólnego kształtu zestawu ćwiczeń; dziś używamy `silownia.mjs` bez zmian |
| Klaudiusz V | miejsce na postać, stany i kadr jak wyżej | przyjętej postaci i licencji głosu |
| Astra Cloud I | wszystkie teksty Studio OS mówią „Wiesław” | zmiany imienia w reszcie produktu |
| Lokalna Astra | zdarzenie `sesja` (kroki z ekranu) i `cwiczenie` (powtórzenia, pewność) w protokole 1 | adaptera lustra i jednej maszyny; żadnego obrazu poza urządzeniem |

Kształt zdarzeń opisuje [KONTRAKT-URZADZEN.md](KONTRAKT-URZADZEN.md).

### Konflikty zgłoszone przez lokalną Astrę

Samego zgłoszenia nie ma w repozytorium, w żadnej gałęzi ani dokumencie, więc nie potwierdzam, że chodziło o to samo. Budowa klubu Flagship kończyła się jednak listą odmów `409`, czyli konfliktów. Każda miała przyczynę w generatorze, a nie w serwerze:

| Odmowa | Przyczyna | Poprawka |
|---|---|---|
| przydział treningu (38) | generator losował maszynę, na której ktoś już ćwiczył | wybiera wolną i sprawną |
| zapis na zajęcia i obecność (2) | osobie skończył się karnet | sprawdza karnet; część osób kupuje nowy, reszta odchodzi |
| rezerwacja na jutro (2) | brak karnetu na ten dzień i maszyna w naprawie | wybiera osoby z karnetem i sprawne maszyny |
| „Nie udało się przygotować laboratorium” po całej budowie | plik z regułami zmieniony bez odnowienia sumy; błąd wychodził dopiero na końcu | budowa zatrzymuje się od razu i mówi, co sprawdzić |

Dziś odmów jest zero i pilnuje tego test `zywe-flagship.test.mjs`.

### To samo w studiu Świetlik (uzupełnienie Klaudiusza I)

Zgłoszenie „dziewięć konfliktów przy generowaniu danych” dało się odtworzyć: `zywe/zbuduj.mjs` kończył budowę odmowami
„5× obecnosc” i „4× rezerwujDla”, a po dołączeniu tablicy także „3× reakcja” i „1× komentarz”. Serwer za każdym razem miał rację:

| Odmowa | Czyj błąd | Przyczyna | Poprawka |
|---|---|---|---|
| obecność (5) | generator | w pierwszym dniu historii potwierdzał ludzi, którzy nie mogli się jeszcze zapisać | bierze listę zapisanych z serwera |
| rezerwacja (4) | generator, reguła klubu słuszna | zapis z wyprzedzeniem na dzień po końcu karnetu, bo następny karnet osoba kupi dopiero jutro | nie prosi o zapis bez ważnego karnetu |
| brawo i komentarz (4) | generator | ten sam klucz dla dwóch wpisów jednej osoby z jednego dnia | klucz ma numer wpisu |

Budowa Świetlika też nie ma już ani jednej odmowy, a `zywe.test.mjs` żadnej nie przepuści.

## Nowsze dostawy, których nie włączyłem

Sprawdzone, ale nie złożone z tą gałęzią, bo integracja należy do Klaudiusza I:

| Gałąź | Zmiana | Uwaga |
|---|---|---|
| `codex/athlete-coach-ultimate` | `13d3e55f` | `silownia.mjs` identyczny jak tutaj; konflikty tekstowe w innych plikach |
| `codex/czeslaw-next-intelligence` | `9adf2a44` | jeden konflikt, w `czeslaw.test.mjs` |
| `codex/czeslaw-alive` | `c3d9c3d7` | wygląd odrzucony, patrz wyżej |
| `codex/astra-signature-experience` | `c5b3ea90` | wygląd całego One |
| `codex/world-living-world` | `76aebc90` | World |

## Sprawdzenie

```bash
node --test one/studio-os-silownia-sila.test.mjs one/studio-os-silownia-wieslaw.test.mjs one/studio-os-silownia-kreator.test.mjs
node one/convergence/proby.mjs lustro
```

Próba `lustro` prowadzi w Chromium cały trening na ekranie 1080 × 1920: plan od trenera, start z telefonu, serie, przerwa, podsumowanie, gość, wariant nieruchomy i sam tekst, grafik Wiesława, kreator klubu i warianty.

## Ograniczenia

- Żadne prawdziwe lustro, kamera ani maszyna nie były podłączone.
- Głos zależy od polskiego głosu w systemie urządzenia. Bez niego zostają napisy.
- Progresja to prosta reguła, nie ocena trenera. Trener może ją zignorować, a osoba odrzucić.
- Szacunek na jedno powtórzenie jest przybliżeniem i nie służy do prób maksymalnych.

## Odbiór własny, 25 grudnia 2026

- Wszystkie 51 prób Chromium przechodzi, także Flagship z 88 ekranami i oba motywy.
- Osiem starszych prób padało z przyczyny, która jest już w scalonej bazie 18a6ad09 (na niej samej powtórzyłem jedną, `przejscie`). Nowy wygląd pisze nagłówki wielkimi literami, a próby porównywały litery dosłownie. Poprawiłem porównanie w `proba.mjs`, `proba-ekranow.py` i `hosting/przejscie/proba-pwa.py`. **Klaudiusz I:** przy składaniu weź te trzy pliki stąd.
- W tym kontenerze nie przechodzą trzy testy: dwa w `convergence-duchy` i jeden w `hosting-kopie`. Dotyczą drugiej lokalizacji kopii i tak samo nie przechodzą na 11ab4418. Trzeba je uruchomić na docelowym serwerze.
- Próby psucia zabezpieczeń znalazły osiem miejsc, których nic nie pilnowało. Siedem ma teraz test. Ósme, zgoda przy czytaniu historii siły, ma drugi zamek przy odpowiedzi.
