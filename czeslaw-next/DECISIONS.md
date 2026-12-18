# Decyzje

- Profilowanie przed rozbudową interfejsu pozwala oddzielić koszt sieci neuronowej od pracy widoku. Używamy istniejącego Studio, a serwer próby kieruje jeden import na adapter w pamięci. Pliki wcześniejszego etapu pozostają identyczne.
- MultiPose pozostaje przy kamerze. SinglePose Lightning mierzymy wyłącznie na sztucznym wzorcu, bo pojedynczy wynik nie wyklucza drugiej osoby. Profil lekki zmniejsza obraz przed utworzeniem tensora. Może pogorszyć widoczność małych stawów. Powrót do współrzędnych wejściowych zachowuje skalę geometryczną, nie przywraca szczegółów obrazu.
- W pierwszej kolejności rozwijamy moduły deterministyczne możliwe do uruchomienia bez sprzętu. Brak zestawu Android i niewystarczający FPS nie wstrzymują pozostałych prac.
