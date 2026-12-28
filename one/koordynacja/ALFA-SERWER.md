# Prywatna Alfa na serwerze: rekomendacja

Dla Dyrektora. Stan na 28 grudnia 2026. **Nic nie jest kupione, założone ani wdrożone.** Zakup i wdrożenie wymagają osobnego „tak”.

## Rekomendacja

Jeden mały serwer w Unii Europejskiej, tylko dla Filipa i Kasi, z danymi wpisywanymi od zera. Kupić dopiero wtedy, gdy będą spełnione cztery warunki z końca tej strony. Dziś są niespełnione, więc zakup w tym tygodniu nic by nie przyspieszył.

## Dlaczego nie domowy komputer

| | Domowy komputer | Mały serwer |
|---|---|---|
| Telefon na treningu | nie działa poza domową siecią | działa wszędzie |
| Komputer musi być włączony | tak | nie |
| Zmiana adresu w sieci | certyfikat przestaje pasować, co właśnie się stało | nie dotyczy |
| Certyfikat | własny, instalowany ręcznie na telefonie | zwykły, odnawia się sam |
| Pamięć | 4 GB wspólne z Windows, wolne spadało do 112 MB | 4 GB tylko dla One |
| Kopie | na tym samym dysku | na serwerze i zaszyfrowane u drugiego dostawcy |

Prywatny tunel z telefonów do domowego komputera rozwiązuje pierwszy i czwarty wiersz, a reszty nie. Usługi, które usypiają aplikację albo nie mają trwałego dysku, odpadają, bo One trzyma dane w plikach.

## Koszt miesięczny

| Pozycja | Cena | Źródło i zastrzeżenie |
|---|---|---|
| Serwer: 2 rdzenie, 4 GB | od 20,07 zł brutto | [OVHcloud VPS-1](https://www.ovhcloud.com/pl/vps/), strona z 27.12.2026. „Od” może oznaczać dłuższą umowę, sprawdzić w koszyku |
| Druga lokalizacja kopii, 1 TB | 3,20 EUR netto | [Hetzner Storage Box BX11](https://www.hetzner.com/storage/storage-box/bx11/), bez minimalnego okresu. Tańsze miejsce wystarczy, potrzeba kilku gigabajtów |
| Logowanie: pusty projekt Supabase | 0 zł | [Plan darmowy](https://supabase.com/pricing): dwa aktywne projekty, wstrzymanie po tygodniu małej aktywności. Jeśli masz już dwa, trzeba wstrzymać stary testowy |
| Adres w domenie biegamy.run | 0 zł | domena już jest |
| **Razem** | **około 35 do 40 zł brutto** | z VAT, kurs euro przyjęty na oko |

Płatny plan logowania (od 25 USD miesięcznie) nie jest potrzebny dla dwóch osób.

## Dwie rzeczy do sprawdzenia przed zakupem

1. **Kopia dostawcy.** OVHcloud dolicza dziś w cenie cotygodniową kopię całego serwera. Leży ona poza naszym usuwaniem konta, a my obiecujemy, że usunięte dane znikają. Trzeba ją wyłączyć albo uczciwie wpisać do polityki, że dane znikają z kopii dostawcy później. Jeśli wyłączyć się nie da, wybieramy innego dostawcę.
2. **Wstrzymanie logowania.** Darmowy projekt zasypia po tygodniu bez ruchu. Przy dwóch osobach to możliwe. One musi wtedy powiedzieć „logowanie chwilowo nie działa”, a nie wylogować. Sprawdzę to w PA3-04a.

## Bezpieczeństwo

Gotowe i sprawdzone na komputerze próbnym, nigdy na prawdziwym serwerze:

- logowanie do serwera tylko kluczem, zapora z trzema portami, automatyczne poprawki systemu, osobne konto usługi,
- HTTPS odnawiany sam, zapis tylko z własnego adresu, dziennik bez adresów IP i nazw,
- kopia co 6 godzin i przed każdą aktualizacją, co godzinę wysyłana zaszyfrowana do drugiej lokalizacji. Klucz do otwarcia kopii ma tylko Filip, poza serwerem,
- aktualizacja sprawdzana na kopii danych i automatyczny powrót, gdy nowe wydanie nie wstanie.

Do dodania dla Alfy (PA3-04a, sam kod):

- osobny tryb `alfa` z własnym zamkiem `ALFA_DOZWOLONA`, dokładnie dwa miejsca, oba na jednorazowe zaproszenie. Zamek Bety zostaje zamknięty,
- odmowa startu z produkcyjnym projektem Supabase, tak jak w trybie testowym,
- strony zamknięte dla wyszukiwarek, tak jak dziś poza Betą. Sam adres i tak będzie publicznie widoczny w rejestrach certyfikatów, więc chroni logowanie, a nie nieznajomość adresu.

Zasady dla ludzi: klucze i hasła nie trafiają do repozytorium, czatu ani do agentów. Agenci przygotowują polecenia, a na serwerze wykonuje je Filip, ewentualnie z pomocą Astry Lokalnej przy jego komputerze. Zestaw awaryjny leży w menedżerze haseł.

## Dane

- Bez importu z BiegaMy.run. Pierwsza aplikacja działa dalej i nadal liczy kilometry dla Fabianka. Przez czas Alfy biegi wpisuje się w dwóch miejscach albo tylko w One, bez zegarka.
- Tętno, odczucia i żywienie to dane o zdrowiu. Filip i Kasia przechodzą te same trzy zgody co późniejsi testerzy, każde osobno.
- Czy dla dwóch domowników potrzebne są zatwierdzone dokumenty, powie prawnik. Nie jestem prawnikiem i tego nie rozstrzygam.
- Zdania Wiesława o zdrowiu nie były czytane przez lekarza. Do tego czasu obowiązuje ostrożność z 1.3.0.

## Cztery warunki przed zakupem

1. PASS Astry Cloud IV na kandydacie (PA3-01).
2. Ten sam produkt w laboratorium i na serwerze, przećwiczony instalatorem na serwerze próbnym (PA3-04a).
3. Plan widoczny bez sieci (PA3-05).
4. Zgoda Dyrektora na zakup, adres i prawdziwe dane obu osób.

## Rezygnacja

Każda osoba pobiera swoje dane z Konta, potem usuwa konto, a na końcu Filip kasuje serwer, drugą lokalizację i projekt logowania. Pierwsza aplikacja przez cały czas zostaje nietknięta, więc powrót nic nie kosztuje.

## Decyzje Dyrektora

| Decyzja | Polecam |
|---|---|
| Serwer i limit miesięczny | tak, do 50 zł, po spełnieniu warunków |
| Adres | `alfa.one.biegamy.run`, żeby `one.biegamy.run` został wolny dla Bety |
| Kto ma dostęp administratora | tylko Filip |
| Zegarek w Alfie | później, najpierw tydzień ręcznych wpisów |
