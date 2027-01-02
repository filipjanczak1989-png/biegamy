# Astra Lokalna · Oracle z Wiesławem

[Paczka startowa](BiegaMy-LIVE-Oracle-411-Wieslaw.tar.gz) · [SHA-256](BiegaMy-LIVE-Oracle-411-Wieslaw.sha256) · [Procedura](../README.md)

Wersja One 1.4.11, sekwencja 28, opcjonalny Wiesław tekstowy. Archiwum zawiera katalog Live411-Wieslaw. Przed rozpakowaniem porównaj SHA-256 z wartością przekazaną przez Filipa, po rozpakowaniu sprawdź SHA256SUMS. Na Windows pobieraj archiwum jako plik binarny i nie zmieniaj końców linii skryptów.

Wymagana jest wydzielona instancja Linux z systemd, /usr/bin/node w wersji 24 z node:sqlite i prywatnym HTTPS przez Tailscale Serve. Sam dostęp SSH do współdzielonego serwera nie wystarcza. Nie zastępuj systemowego Node 22 na maszynie z usługami produkcyjnymi. Nie twórz płatnych zasobów. Jeżeli nie ma właściwej instancji, zakończ na weryfikacji paczki i ustaleniu zasobów. Przeprowadź niezależną próbę odtworzenia przed dopuszczeniem rzeczywistych danych.

To pakiet pierwszej instalacji. Jego opublikowanie nie uruchamia serwera ani kanału aktualizacji. Nie wywołuj publish.sh w celu pierwszej instalacji.
