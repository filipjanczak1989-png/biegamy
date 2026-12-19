# Decyzje

- Baza integracji to pobrany commit 08ee2340. Lokalna referencja origin/main była starsza. Własne pliki wyłącznie w one. Nie scalono eksperymentalnych gałęzi.
- Odrębny serwer pętli lokalnej i dane w pamięci umożliwiają test uprawnień bez operacji produkcyjnych. Sterowanie widocznością w przeglądarce nie decyduje o prawach. Tymczasowy wybór syntetycznej tożsamości nie jest uwierzytelnieniem.
- Przy 10 000 dodatkowych profili zamieniono wyszukiwanie konta oraz profilu na dwa indeksy. Profil wyszukiwany dopiero w wybranej organizacji. Zachowano kontrole zgody i roli. Koszt inicjalizacji sprawdzić osobno.
- Przyjmuje się pięć docelowych zakładek zawodnika. Dzień udostępnia jedzenie, trening prowadzi do planów i historii, Czesław do Studio, społeczność do Miasta i wyzwań, profil do celów i odznak. Menu demonstratora obsługuje wyłącznie działające role.
- Proces sprzedaży wymaga osobnego przeglądu umów, finansów i prywatności. Nie wdrażamy funkcji objętych tymi decyzjami.

Przyjmujemy czas źródłowy zamiast strefy urządzenia oglądającego raport. Podejrzenie duplikatu trafia do kolejki. Ponowna autoryzacja karty nie przesyła danych innych trenerów. Rewizja jest prywatna dla sesji trenera. Symulacja World pozostaje na osobnej gałęzi od 550a5f73.
