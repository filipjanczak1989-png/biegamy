# Migracja i wycofanie

Ścieżka migracji aplikacji nie wykonuje SQL. Opcjonalny zapis ćwiczeń i decyzji używa odrębnych lokalnych plików SQLite wyłącznie dla syntetycznej próby. Skrypt one/migracja.mjs przyjmuje wyłącznie obiekt testowy z pamięci. Dziewięć relacji i dziesięć rekordów sprawdza mechanizm kontroli, nie odzwierciedla całej bazy.

1. Porównać w osobnym środowisku kontrakty starego API, definicje, polityki kolumn, funkcje, wyzwalacze i widoki ze spisem. Nie odtwarzać zbiorczo migracji. Ustalić właścicieli obiektów i zgodność identyfikatorów. Niejednoznacznych członkostw nie przydzielać automatycznie.
2. Wymagać decyzji właściciela oraz potwierdzonego odtworzenia szyfrowanej kopii danych, metadanych i plików. Dostęp do kopii oddzielić od zwykłych ról. Nie przenosić danych produkcyjnych do demo.
3. Zbudować wersję równoległą z odczytem kontrolnym. Konta, role, relacje, plany, wpisy, odznaki i zdarzenia zachowują klucze. Nie interpretować ilości posiłku jako gramów bez jednostki. Nie wyzwalać ponownie nagród, powiadomień ani rozliczeń. Osobno zweryfikować status zamknięcia, linki, zasady, identyfikatory i historię każdej akcji.
4. Porównać liczbę wierszy w każdej grupie, unikalność, klucze powiązań i treść. Każda rozbieżność zatrzymuje przełączenie. Próba lokalna obejmuje zmianę statusu, utratę wiersza, osieroconą relację i duplikat.
5. Włączać odczyty per organizacja po audycie. Przed pojedynczym przełączeniem zapisu zebrać wersje i dziennik zmian. W razie awarii wstrzymać nowe zapisy, zachować kolejkę, uzgodnić potwierdzone operacje, przywrócić poprzedni odczyt i zapis. Ponowić kontrolę liczności i uprawnień. Nie przywracać ślepo starszej kopii na nowsze dane.
