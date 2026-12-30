# Ruszamy.fun • etap II | Astra Cloud V

30.12.2026 · Laboratorium infrastruktury i kosztów · niezależnie od integracji 1.4.5

1. [Oracle i decyzja o współdzieleniu](ORACLE.md) — przed decyzją potwierdzić pulę rozliczeniową. [Kalkulator OCI i odpytywania](kalkulator.html) działa lokalnie po pobraniu, bez połączenia.
2. [Audyt pierwszego BiegaMy](SUPABASE.md) i [zadania cykliczne, pliki, logi](ZAPLECZE.md) — priorytet to odprawa, nieaktywne rozmowy i pomiar rzeczywistych źródeł.
3. [Instrukcja odczytu Logs Ingest](LOGI.md) i [lokalny licznik próbek](logi.py).

Bazą infrastruktury jest 62e78f6b. Źródła aplikacji analizowano oddzielnie na 13e0ae07174c6005f5bb66aed90b5f3e225a3784. Pliki patch są propozycjami do tego konkretnego drzewa. Nie stosować na produkcji ani automatycznie do innej wersji. Brak migracji i wdrożeń. Bez dostępów do kont i zmian DNS. Raporty nie zawierają eksportów użytkowników.

## Odtwarzanie w laboratorium

Potrzebne są Git, Bash, tar, Python 3, Node 24 (próba 24.22.3), dostępny w ścieżce modułów @babel/parser 7.28.5 i lokalne repozytorium z badanym obiektem Git. W katalogu tego pakietu wykonywać tylko polecenia lokalne.

```sh
bash check.sh ../../..
python3 -B kontrola.py
node kalkulator-test.cjs
```

Dla wersji ZIP zastąpić ../../.. ścieżką repozytorium. check.sh tworzy tymczasową kopię, porównuje indeksy [kodu](kod.tsv), [cron](cron.tsv) i [SQL](raise.tsv), uruchamia osiem wybranych plików regresji przed zmianami, sprawdza i nakłada cztery łatki wyłącznie w kopii. Uruchamia ponownie regresje oraz [próby laboratoryjne](proby.cjs). Wynik 89/89 przed i 96/96 po. Dodatkowo sprawdzono kalkulator i grupowanie JSON, JSONL, CSV. Testy nie wymagają uruchamiania serwera.

## Warunki dalszych prób

- **poranek.patch** — porównać powiadomienia i daty na danych syntetycznych ponad limit strony, sprawdzić wiosenną lukę czasu.
- **rozmowy.patch** — wstrzymuje jedynie automatyczne odczyty peer i listy w tle. Zachowuje wysyłanie, odświeża po powrocie i nie dubluje trwającego cyklu. Sprawdzić w dwóch przeglądarkach i na telefonie widoczność sterowaną CSS, zmianę rozmówcy w trakcie odpowiedzi, powrót po utracie sieci, wiele kart, licznik, przeczytanie, 201 wiadomości, aktywną rozmowę z trenerem i push. Test zegara z atrapą DOM nie potwierdza pełnego działania UI.
- **pogoda.patch i minimalizacja.patch** — sprawdzić diagnostykę przy błędach HTTP i modelu, brak treści prywatnych i zachowanie korelacji. Próby lokalne nie zastępują kontroli typów Deno ani wykonania na środowisku testowym.
- **lista-trenera.sql** — odrębny szkic odczytu bez wykonania. Przed RPC sprawdzić schemat, porządek przy identycznym czasie, brak wiadomości, dwa różne konta trenera, RLS, uprawnienia i plan wykonania. Wyłącznie SECURITY INVOKER. Nie używać service_role.
- Jeśli pogarsza się czas wykrycia bólu lub dostarczenia wiadomości, zmieniają się uprawnienia lub ginie zdarzenie, odrzucić daną poprawkę. Każdą weryfikować osobno. Wycofanie w laboratorium polega na powrocie do czystej kopii wskazanego SHA.
