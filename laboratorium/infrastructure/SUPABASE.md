# Supabase • pilne sprawdzenie Free

**INCOMPLETE.** Bez wglądu do panelu i powiadomień nie da się ustalić daty ograniczenia lub przyczyny wzrostu. Dokładne pomiary organizacji pozostają poza repozytorium.

|Wskaźnik|Free i interpretacja|
|---|---|
|Logs Ingest|1 GB na cykl. Usunięcie starych logów nie cofa bajtów przyjętych w cyklu.|
|Storage|1 GB, miara uśredniana. Zweryfikować wzrost zdjęć.|
|Database|500 MB na projekt.|
|Egress|5 GB zwykłego transferu. Rozdzielić ruch z cache i bez cache.|

[Logs Ingest](https://supabase.com/docs/guides/platform/manage-your-usage/logs-ingest) z 18.12.2026 podaje okres przejściowy do początku 2027 przed rozpoczęciem naliczania. Brak ścisłego dnia i gwarancji terminu egzekwowania Free. Free ma oznaczenie „Not billed”, stawka 0,50 USD/GB dotyczy rozliczanych nadwyżek. **Przekroczenie samo w sobie nie dowodzi rachunku ani awarii.** Sprawdzić dziś e-mail właściciela rozliczeń, baner i koniec cyklu w Upcoming Invoice.

[Billing FAQ i Fair Use](https://supabase.com/docs/guides/platform/billing-faq#fair-use-policy) przewidują powiadomienie i okres ochronny. Po jego wykorzystaniu kolejne przekroczenie może ograniczyć usługi od razu. Ostrzeżenie może pozostać przez kilka cykli. Możliwe 402, read-only, pauza, blokada nowych projektów, zwykle dla całej organizacji. Ograniczenia zużycia zwykle ustępują po odnowieniu limitu z możliwym opóźnieniem. Nie zakładać automatycznej blokady w konkretnej dacie.

[Limity planów](https://supabase.com/docs/guides/platform/billing-on-supabase) • Usage domyślnie agreguje projekty. Wstrzymany projekt nie zajmuje jednego z dwóch aktywnych miejsc, wcześniejszy ruch w cyklu może pozostać. Liczą się też inne organizacje właścicieli i administratorów. Nie wznawiać wstrzymanego projektu. Dla nowego Auth rozważyć izolowaną organizację Free, dopiero po weryfikacji uprawnień i limitów. Nie obchodzić limitów. Wspólny plan zwiększa ryzyko dla produkcji.

## Dowody w kodzie main z AUDYT.md

* profil.html:3879–3903 oraz zawodnik.html:12421–12482 odpytują peer_messages co 4 s przy otwartym wątku, po maks. 200 ostatnich wiadomości. To do ok. 900 odczytów na godzinę na aktywną kartę, bez uwzględnienia throttlingu przeglądarki. Automatyczne wpisy API i transfer mogą rosnąć nawet w cichym wątku.
* js/wyniki-biegu.mjs:75–131 odświeża widoczną kartę co minutę, z paginacją. Sprawdzić ruch w dniach wydarzeń. supabase/functions/czeslaw/index.ts:123 i czeslaw-glos/index.ts:106 mają logowanie zdarzeń. Samo występowanie console.log, zwłaszcza w self-testach lub po stronie przeglądarki, nie dowodzi kosztu ingest.
* Postgres (log_statement, niski próg wolnych zapytań, pgAudit), API Gateway, Auth, Realtime, Storage i Edge generują odrębne wpisy. Bez liczby i rozmiaru wpisów według źródeł nie da się przypisać przyczyny.

## Kolejność na dziś

1. W Usage wybrać ten sam cykl dla organizacji i każdego projektu. Spisać dzień przekroczenia, przyrost GB/dobę, historię grace period i prognozę. W Logs Explorer w dostępnym oknie zebrać zagregowane liczby według usługi, godziny, znormalizowanej trasy i klasy statusu. Nie eksportować treści, IP, tokenów ani zapytań użytkowników.
2. Porównać liczbę wywołań peer_messages, funkcji głosu i wyników, serie 401/429/5xx oraz powtarzane połączenia. Liczba zdarzeń nie jest miarą bajtów. W Query Performance sprawdzić liczbę wywołań bez udostępniania parametrów. Przy nierozstrzygniętym terminie poprosić Support o potwierdzenie dla organizacji.
3. Po potwierdzeniu dominującego ruchu przekazać zespołowi próbę na kopii z zatrzymaniem pollingu w tle, deduplikacją, pobieraniem różnic i backoffem. Dla funkcji agregować udane zdarzenia techniczne. Dla SQL ocenić próg diagnostyki wolnych zapytań. Zachować zdarzenia bezpieczeństwa, audyt, błędy i odmowy. Porównać GB/dobę po 24 i 48 h przy podobnym ruchu. Bez zmian w produkcji w tym etapie.
