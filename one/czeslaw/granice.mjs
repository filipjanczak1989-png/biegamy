// Granice wiedzy. Pytania o rzeczy, których One nie zapisuje, których Wiesław nie robi, i pytania „gdzie to znajdę”.
// Zamiast ogólnego „nie wiem” człowiek dowiaduje się, czy tego nie ma wcale, czy jest gdzie indziej. Zdania opisują One, a nie osobę:
// są stałe i nie czytają danych. Nazwy w cudzysłowach to nazwy z ekranów. Odpowiedź z liczbą należy do wprost.mjs albo rachunek.mjs.
// Skąd ta lista: drugi niezależny odbiór (500 pytań). Reguły tematyczne łapały takie zdania za jedno słowo i mówiły o planie dnia.
const A=['asystent'],AT=['asystent','trener'],WSZYSCY=['asystent','trener','recepcjonista'],R=['recepcjonista'],T=['trener']
const ZGODY='„Moje konto”, „Zgody”',ZEGAREK='„Moje konto”, „Zegarek”',DZIENNIK='„Dziennik treningów”'
export const CUDZE='Widzę tylko Twoje dane. Cudzych planów, treningów i rozmów nie pokażę, tak samo jak nikt nie zobaczy przeze mnie Twoich.'
export const GRANICE=Object.freeze([
  // Świat poza One.
  [/\bpogod\w*(?!.*world)|\bpadalo\b|\bile stopni\b|^(?!.*\b(biega|biec|bieg|trening|isc|wyjsc|przeloz)\w*).*\b(pada|bedzie padac)\b/,WSZYSCY,'Pogody nie znam. One jej nie sprawdza i nie zapisuje przy biegu.'],
  [/\bkurs\w* (euro|dolar|walut|frank)|\bgield|\bkryptowal/,WSZYSCY,'Kursów i wiadomości ze świata nie sprawdzam. Znam tylko to, co jest w One.'],
  [/\bkto (wygra|wygral|zostanie)\b|\bolimpi\w*|\bmistrzostw\w* swiata|\bfaworyt/,WSZYSCY,'Wyników i zapowiedzi zawodów ze świata nie znam. Rozmawiam o tym, co jest w One.'],
  [/\b(zarezerwuj|zarezerwowac|kup|kupic|zamow|zamowic)\b.*\b(lot|hotel|nocleg|bilet|pociag|buty|butow|pakiet|zele?|sprzet)\b/,WSZYSCY,'Niczego nie kupuję i nie rezerwuję poza One. W klubie umiem przygotować rezerwację stanowiska albo zapis na zajęcia, do Twojego zatwierdzenia.'],
  [/\b(zadzwon|zadzwonic|umow|umowic)\b.*\b(lekarz|wizyt|fizjo)/,WSZYSCY,'Nie dzwonię i nie umawiam wizyt. Do lekarza zadzwoń bezpośrednio, a w nagłej sprawie pod 112.'],
  [/\b(wyslij|wyslac|napisz|zadzwon|zadzwonic)\b.*\b(sms\w*|mail\w*|klub\w*|recepcj\w*|telefon\w*)/,WSZYSCY,'Nie dzwonię i nie wysyłam wiadomości poza One.'],
  [/\b(zmien|ustaw|zwieksz|zmniejsz|wlacz|wylacz)\w*\b.*\b(opor|nachyleni|predkosc)\w*|\bopor\w* (rower|na rowerze)/,WSZYSCY,'Maszynami nie steruję. Opór, prędkość i nachylenie ustawiasz na sprzęcie, sam albo z trenerem.'],
  [/\bbada(n|nia|niach) (lekarsk|sportow)|\borzeczeni\w* lekarsk/,AT,'Badań lekarskich One nie zapisuje. Ich ważność sprawdź w swoich dokumentach albo u lekarza.'],
  [/\b(nieznajom\w*|obcej osoby|kogos obcego)\b/,WSZYSCY,'O obcych osobach nie rozmawiam. Każdy widzi w One swoje dane i te, na które dostał zgodę.'],
  // Pomiary, których One nie ma albo nie wylicza.
  [/\bftp\b|\bwat(y|ow|ach)? na kilogram|\bw\/kg\b/,A,'FTP i mocy na kilogram One nie liczy. Moc z pliku z zegarka zobaczysz przy okrążeniach, w '+DZIENNIK+'.'],
  [/\bprog\w* (mleczan|beztlen|tlenow)|\bmleczan/,A,'Progu mleczanowego nie wyznaczam ze zwykłego treningu. Do tego potrzebny jest test. Zakresy ustal z trenerem.'],
  [/\bz[1-5]\b|\bstref(a|y|ie|ach|e)\b|\bzakres(y|ow|ach)?\b.*\b(tetn|szacowan)|\btetno maksymaln|\bmaksymaln\w* tetno|\btetno max\b/,A,'Stref i tętna maksymalnego One nie szacuje ze wzorów. Strefę do konkretnego odcinka wpisuje trener w planie.'],
  [/\btetno\b.*\b(zmienil\w*|od (stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|listop|grud)\w*|przez (caly )?(rok|miesiac)\w*)/,A,'Tętna z wielu miesięcy nie zestawiam w rozmowie. Podaję średnie tętno spoczynkowe z tygodnia na tle poprzednich, gdy są pomiary i Twoja zgoda.'],
  [/\b(pas|pasek|pasem|paska)\b.*\b(tetno|piersiow)|\b(pas|pasek) (hr|tetno)|\bpas piersiow/,A,'Tego nie wiem. One zapisuje sam pomiar tętna, a nie to, czym go zmierzono.'],
  [/\brem\b|\bwybudz\w*|\bfaz(y|a|e)? snu|\bgleboki\w* (sen|snu)/,A,'Faz snu i wybudzeń One nie pobiera. Zna długość snu, HRV i tętno spoczynkowe, jeśli zegarek je przekazuje i masz na to zgodę.'],
  [/\breadiness\b|\bbody battery\b|\bgotowosc\w* z zegarka/,A,'Wskaźnika gotowości z zegarka One nie pobiera. Gdy czujesz, że dziś to za dużo, zacznij od rozgrzewki, skróć mocną część i napisz trenerowi.'],
  [/\b(pomiar|mierzeni|zapis)\w* snu\b.*\b(obowiazk|koniecz|musz|potrzeb)|\b(musze|trzeba) (mierzyc|zapisywac) sen/,A,'Nie. Bez pomiarów snu wszystko działa tak samo, a ja po prostu nie mówię o śnie.'],
  [/\b(czemu|dlaczego|nie ma|nie widze|brak\w*)\b.*\b(snu|sen|hrv)\b/,A,'Sen i HRV pojawią się, gdy połączysz zegarek w '+ZEGAREK+' i dasz osobną zgodę na dane o śnie. Zegarek musi je przekazywać do intervals.icu.'],
  [/\bprzewyzszen\w*|\bmetr\w* w gore\b|\bsum\w* podejsc/,A,'Przewyższenia nie mam w dzienniku. One policzy je z pliku z zegarka, jeśli zapisał wysokość, w „Dziennik treningów”, „Analiza treningu z pliku FIT, GPX lub TCX”.'],
  [/\b(trase|trasa|trasy|slad|sladu) gps|\bgps\b|\bmap\w* (mojego )?(bieg|trening)/,A,'Śladu GPS nie mam. Z pliku zostają dystans, czas i okrążenia, bez współrzędnych.'],
  [/\bmap(?:a|e|y|ie|ke)\b(?!.*\b(?:dobra|world)\b)/,A,'Mapy nie mam. One nie zapisuje śladu GPS: z pliku zostają dystans, czas i okrążenia.'],
  [/\bgdzie\b.*\b(?:biegac|pobiegac|pobiec)\b|\btras\w*\b.*\b(?:w okolicy|w poblizu|w parku|nad jezior\w*)\b/,A,'Tras w okolicy nie znam. Zapytaj trenera albo ludzi w „Społeczność”, a wirtualne trasy są w World.'],
  [/\bspal(?:i|on|a)\w*\b.*\b(?:kalori|kcal)|\b(?:kalori|kcal)\w*\b.*\bspal(?:i|on|a)|\bile\b.*\bspalil(?:am|em)\b/,A,'Spalonych kalorii One nie liczy, więc nie podam liczby z powietrza. O treningu powiedzą dystans, czas i to, jak się czujesz.'],
  [/\b(?:zmien|ustaw|doda|wgra|wstaw)\w*\b.*\b(?:zdjeci\w*|nazwe|nazwy|pseudonim\w*|awatar\w*)\b(?!.*\b(?:start|trening|bieg|zajec))/,A,'Nazwę, zdjęcie i to, kto je widzi, zmienisz w „Profil”.'],
  [/\bzdjeci/,AT,'Zdjęć nie oglądam i nie opisuję.'],
  [/\bnumer\w* startow|\boplac(on|il)\w*|\bpakiet\w* (startow|odebr)|\bwpisow/,A,'Numeru startowego ani opłat za zawody One nie zapisuje. Sprawdzisz to u organizatora.'],
  [/\b(pokaz|jaka|jaki|opisz)\b.*\b(tras\w*|profil trasy)\b.*\b(bieg|start|zawod|marat|marcow)/,A,'Trasy zawodów nie mam. W „Starty”, w karcie startu, dopiszesz punkty na trasie, postoje i jedzenie.'],
  [/\bbateri/,WSZYSCY,'Stanu baterii zegarka i czujników One nie pobiera.'],
  [/\bmodel\w* (biezni|roweru|zegarka)/,A,'Modelu sprzętu z treningu nie mam. Własne buty i sprzęt zapiszesz w „Sprzęt”.'],
  // Zegarek, pliki i podwójne wpisy.
  [/\b(wysla|przesla|wgra)\w*\b.*\bplan\w*\b.*\b(zegar|garmin|coros|polar|suunto)|\bplan\w* na zegar/,A,'Biegi z planu trafią na zegarek przez intervals.icu, gdy włączysz „Plan na zegarek” w '+ZEGAREK+'. To osobna zgoda, bo wtedy dane wychodzą z One.'],
  [/\bnie (?:dziala|laczy|pobiera|wysyla)\w*\b.*\b(?:zegar|garmin|coros|polar|suunto)|\b(?:zegar\w*|garmin\w*|coros\w*|polar\w*|suunto\w*)\b.*\bnie (?:dziala|laczy|pobiera|wysyla)/,A,'Sprawdź połączenie w '+ZEGAREK+'. Widać tam, kiedy ostatnio pobrano treningi, i tam pobierzesz je od razu. Bieg wpiszesz też ręcznie, w '+DZIENNIK+'.'],
  [/\b(synchroniz\w*|zsynchroniz\w*)/,A,'Kiedy ostatnio pobrano treningi, pokazuje '+ZEGAREK+'. Tam też pobierzesz je od razu.'],
  [/\b(sparowa|sparuj|podlacz|polacz)\w*\b.*\b(zegar|garmin|coros|polar|suunto|strav)|\bintegracj|\bintervals/,A,'Zegarek połączysz w '+ZEGAREK+'. Garmin, Coros, Polar, Suunto i inne łączą się przez intervals.icu.'],
  [/\b(jak|gdzie)\b.*\b(doda|wczyta|wgra|import)\w*\b.*\b(gpx|fit|plik)|^\W*(jak|gdzie)\b.*\bgpx\b/,A,'W '+DZIENNIK+' masz „Analiza treningu z pliku FIT, GPX lub TCX”, a przy treningu z planu „Importuj okrążenia FIT lub segmenty GPX”. Zostają dystans, czas i międzyczasy, bez trasy GPS.'],
  [/\b(podwojn|zdublowan|zdwojon)\w*|\bdwa razy (ten sam|to samo)/,A,'Dwa zapisy z tej samej pory One pokazuje do decyzji w '+ZEGAREK+': wybierasz „To ten sam trening” albo „To osobny trening”. Zbędny wpis wycofasz w '+DZIENNIK+'.'],
  [/^(?!.*\b(?:sens|postep|efekt|rozni|powod))(?=.*\b(?:bieg|trening)).*\b(?:nie widze|zniknal\w*|gdzie (?:jest|sa) (?:moj|moje)|nie ma (?:moj\w*|wczorajsz\w*|dzisiejsz\w*))\b.*\b(?:bieg(?:u|i|ow)?|trening(?:u|i|ow)?)\b/,A,'Treningi z zegarka pobierzesz w '+ZEGAREK+'. Widać tam też, kiedy pobrano je ostatnio. Bieg bez zegarka wpiszesz w '+DZIENNIK+'.'],
  [/\b(?:jak|gdzie)\b.*\b(?:zapisac|wpisac|dodac|zapisze|wpisze|dodam)\b.*\b(?:bieg|trening)\b|\bzapomnial(?:am|em) (?:zapisac|wpisac|dodac)\b.*\b(?:bieg|trening)/,A,'Zrobiony trening wpiszesz w '+DZIENNIK+'. Trening do planu przygotuję na prośbę, na przykład: „Dodaj spokojny bieg 6 km w środę”.'],
  [/\b(?:jak|gdzie)\b.*\b(?:dodac|zapisac|wpisac|dopisac)\b.*\b(?:start|zawod)/,A,'Start dodasz w „Starty” albo jednym zdaniem, na przykład: „Dodaj start Bieg Wiosenny 21 marca 10 km”. Na same zawody zapisujesz się u organizatora.'],
  [/\bjak (?:mam |moge |najlepiej )?zaczac (?:biegac|trenowac|bieganie)\b/,A,'Spokojnie i regularnie: tak, żeby dało się rozmawiać pełnymi zdaniami. Plan na pierwsze tygodnie ułóż z trenerem albo w „Generator planu”.'],
  // Konto i klub.
  [/\b(?:jak|gdzie|chce) (?:mam |moge )?(?:sie )?wylogowac\b|^\W*wyloguj\b/,WSZYSCY,'Wylogujesz się w „Moje konto”, „Konto”, przyciskiem „Wyloguj”.'],
  [/^(?:(?:a|no|hej|i|to|one|aplikacja|biegamy|jest|czy|ile) )*(?:kosztuje|darmow\w*|platn\w*|za darmo)(?: (?:to|one|aplikacja|biegamy))?\W*$/,A,'Ceny One nie znam. Zapytaj trenera albo klub, który Cię tu zaprosił.'],
  [/^(?:(?:a|no|hej|cos|mi|tu|to|aplikacja|one|nic|chce|gdzie|jak|jest|z kim|sie) )*(?:nie dziala|blad|(?:zglos|zglosic) (?:blad|problem|usterke)|kontakt|skontaktowac)(?: (?:mi|tu|aplikacja|one))*\W*$/,AT,'Opisz, co się stało i na którym ekranie, osobie, która zaprosiła Cię do One. Ja błędów nie zgłaszam, ale o plan, dziennik i zegarek pytaj śmiało.'],
  [/\bhasl(?:o|a|e|em)\b/,WSZYSCY,'Hasła One nie zna, bo logujesz się kontem BiegaMy.run. Nowe ustawisz na ekranie logowania BiegaMy.run, przez „Zapomniałem hasła”.'],
  [/\bwersj\w*\b.*\b(?:aplikacj\w*|one|program\w*|biegamy)\b/,WSZYSCY,'Numer wydania jest w „Moje konto”, „Konto”, w części „One na tym urządzeniu”. Tam też sprawdzisz, czy jest nowsze.'],
  [/\b(?:karnet|abonament)\w*\b.*\b(?:kosztuj\w*|cen\w*)|\b(?:kosztuj\w*|cen\w*)\b.*\b(?:karnet|abonament)|\bjakie (?:sa |macie |mozna kupic )?karnety\b/,A,'Cen karnetów nie znam. Podaje je recepcja klubu.'],
  [/\bkto\b.*\b(?:cwicz\w*|trenuje|jest|byl|bedzie|przyszedl|przyjdzie)\b.*\b(?:klub\w*|studi\w*|silown\w*|zajeciach)/,A,'Kto jest dziś w klubie, tego nie powiem: każdy widzi w One tylko swoje wizyty.'],
  // World i Miasto Dobra.
  [/\b(licz\w*|wlicz\w*|doliczaj\w*|powieksz\w*|doklad\w*|dodaj\w*)\b.*\b(world|wirtualn\w*)|\b(world|wirtualn\w*)\b.*\b(licz\w*|wlicz\w*|cel\w*|powieksz\w*|doklad\w*|dziennik\w*)/,AT,'Nie. Kilometry z World są wirtualne. Nie trafiają do dziennika, celu tygodnia, rekordów ani do Miasta Dobra.'],
  [/\bxp\b|\bpunkt\w* doswiadczenia|\bjaki mam poziom/,A,'Poziom i XP sezonu masz w „Wyzwania”: 10 XP za każdy aktywny dzień, bez kar za przerwę.'],
  [/\brekord\w*\b.*\b(tras\w* w|petl\w*|iten|gork\w*|world|swietlik\w*)/,A,'Rekordy z World zostają w World, przy wybranej trasie. Nie mieszam ich z wynikami z prawdziwych biegów.'],
  [/\bkamer\w*\b/,A,'Kamerę zmienisz w World: naciśnij „Widok” i wybierz ją w polu „Kamera”. Są tam między innymi Pościg, Oczy, Bok i Dron. Gdy obraz ma się mniej ruszać, zaznacz „Mniej ruchu”.'],
  [/\bwypraw\w*\b/,A,'Wyprawy wybierasz i wznawiasz w World, w polu „Wyprawy”. Stąd nie widzę, gdzie skończyła się ostatnia.'],
  [/\bduch\w*\b/,A,'Duch to zapis Twojej poprzedniej pętli. Pojawia się w World sam, gdy skończysz tę trasę pierwszy raz.'],
  [/\b(slab|star|woln)\w* (komputer|laptop|telefon)|\bprofil\w* (grafik|wydajn)|\b(tnie|przycina|zacina|laguje)\b/,A,'W World ustaw „Grafika” na „Najlżejsza”. Gra w oknie zamiast na pełnym ekranie też pomaga.'],
  [/\b(jak|gdzie)\b.*\b(wejsc|wejde|wlaczyc|otworzyc|znajde|jest|uruchomic)\b.*\bworld\b/,AT,'World otworzysz z „Mój tydzień”, przez „Jezioro Świetlik”. Trening zaczyna się dopiero po „Rozpocznij”.'],
  [/\b(trenowac|biegac|pobiec|biegac)\b.*\b(online|razem|przez internet)\b/,A,'Biegu na żywo przez internet One jeszcze nie ma. W World pobiegniesz z duchem albo z symulowanym partnerem, a razem na żywo spotkasz się na zajęciach w klubie.'],
  [/\b(suma|sume|ile)\b.*\bsponsor|\bsponsor\w*|\bwplat(y|e|a)? potwierdzon|\bdarowizn/,AT,'Wpłat One nie prowadzi, a deklaracji sponsorów nie widzę w rozmowie. Zapytaj organizatora akcji.'],
  [/\b(uczestnicz|biore udzial|zapisan\w* do akcji)\w*.*\b(akcj|miast|ulic)|\bczy (uczestnicze|biore udzial)|\b(wycofac|cofnac|zakonczyc) (moj )?udzial|\b(dzielnic|histori\w* ulic|ktora ulica)/,A,'To wszystko jest w „Miasto Dobra”: ulica, która właśnie rośnie, Twój wkład i przyciski, którymi dołączasz albo wycofujesz udział. Po wycofaniu Twoje kilometry wychodzą z sumy.'],
  [/\b(inni|ktos|obcy)\b.*\b(moje|moja) (nazwisko|imie)|\bmoje nazwisko\b/,A,'W Mieście Dobra widać wspólną sumę, a swój wkład widzisz tylko Ty. W „Społeczność” pokazuje się nazwa z Twojego profilu, i to tylko przy tym, co udostępnisz.'],
  [/\bdruzyn/,A,'O drużynach w akcjach nie rozmawiam. Skład i wyniki są przy samej akcji, w „Miasto Dobra” albo „Wyzwania”.'],
  // Ocena i notatka po treningu.
  [/\bukry\w*\b.*\b(ocen|notatk|odczuc|komentarz)|\b(ocen|notatk|odczuc)\w*\b.*\bukry/,A,'Tak. Trener zobaczy ocenę i notatkę tylko wtedy, gdy zaznaczysz udostępnienie przy wpisie i masz włączoną zgodę na odczucia.'],
  [/\b(ocen|odczuc|samopoczuc)\w*\b.*\b(zmieni|zmienia|zmien\w*) (moj )?plan/,A,'Nie. Ocena niczego w planie nie zmienia. Plan zmienia trener albo Ty, i zawsze po zatwierdzeniu.'],
  [/\b(jak|gdzie)\b.*\b(dopisac|dodac|wpisac|napisac|zapisac)\b.*\b(komentarz|ocen|notatk|odczuc)/,A,'W '+DZIENNIK+', pod wpisem: „Jak poszło?”. Bez udostępnienia widzisz to tylko Ty.'],
  [/\bprywatn\w* notatk|\bjak ocenil\w*|\bjak(a|ie) (byla|bylo|mam) (moja |moje )?(ocen|rpe|samopocz)|\brpe\b|\b(moja|moje) (ocen|notatk|odczuc)\w*|\b(widzisz|czytasz)\b.*\b(notatk|ocen|odczuc)|\b(wyslal|zapisal|wpisal)\w*\b.*\bodczuc|\b(bylam|bylem) (zmeczon|wypocz)/,A,'Ocenę i notatkę po treningu masz przy wpisie, w '+DZIENNIK+'. Nie powtarzam ich w rozmowie, bo to Twoje słowa o samopoczuciu.'],
  // Prywatność.
  [/\btrener\w*\b.*\b(czyta|widzi|przeczyta|zobaczy)\b.*\brozmow|\bkto\b.*\b(czyta|widzi)\b.*\brozmow/,A,'Nie. Naszej rozmowy trener nie widzi. Do niego piszesz w „Wiadomości”.'],
  [/\bpo wylogowaniu\b|\bpo zamknieciu\b.*\bpamieta/,AT,'Plan odczytuję za każdym razem od nowa, więc po zalogowaniu znam aktualny. Rozmowa zostaje przy Twoim koncie do 30 dni.'],
  [/\b(skasuj|usun|wyczysc|zapomnij)\w*\b.*\bpamie\w*|\bzapomnij o\b/,A,'Zapamiętane preferencje usuniesz w „Co Wiesław pamięta”. Danych o zdrowiu, także o śnie, nie zapamiętuję.'],
  [/\b(wlasciciel|klub|studi|recepcj)\w*\b.*\b(zobaczy|widzi|zobaczyc|wie o mnie)|\b(zobaczy|widzi|zobaczyc|wie o mnie)\b.*\b(wlasciciel|klub|studi|recepcj)/,A,'Klub widzi to, co dotyczy klubu: karnet, wizyty i rezerwacje. Planu biegowego, dziennika i danych o zdrowiu nie widzi.'],
  [/\b(rozmow|trening|dan|plan|wynik|rekord|notatk)\w*\b.*\b(innej|innego|zawodniczk\w*|zawodnika|kolezank\w*|kolegi|sasiad\w*|drugiego klubu|kogos innego)\b/,A,CUDZE],
  // Zdrowie: tylko zasada i odesłanie do ludzi.
  [/\b(lek|leki|lekow|lekami|tabletk\w*|ibuprofen\w*|ketonal\w*|paracetamol\w*|przeciwbol\w*)\b/,AT,'O lekach rozmawiaj z lekarzem albo farmaceutą. Nie radzę zagłuszać bólu przed biegiem: to sygnał, żeby się zatrzymać.',{zdrowie:true}],
  [/\bzakwas/,A,'Zakwasów w danych nie widać: One zna trening, a nie mięśnie. Zwykle mijają w kilka dni i pomaga lekki ruch. Ostry, jednostronny albo narastający ból to co innego: wtedy przerwij i pokaż to specjaliście.',{zdrowie:true}],
  // Regeneracja i trening siłowy, ogólnie.
  [/\bprzerw\w*\b.*\b(spadek|spadnie|strac|utrat)\w*\b.*\bform|\b(strace|spadnie mi) form/,A,'Kilka dni przerwy nie zabiera formy. Po dłuższej wraca się spokojnymi, krótszymi biegami, zanim znów przyjdą mocne jednostki. To ogólna zasada, szczegóły ustala trener.'],
  [/\b(odpoczyw|odpocz|regenerac)\w*\b.*\bpo (dlugim|mocnym|ciezkim|intensywnym) (biegu|treningu|wybieganiu)\b/,AT,'Zwykle następny dzień jest lekki albo wolny, a mocny trening wraca dopiero wtedy, gdy nogi przestają być ciężkie. To ogólna zasada. Konkretny dzień ustala trener.'],
  [/\b(odpoczyn|odpocz|regenerac)\w*\b.*\bpo (starcie|zawodach|maratonie|biegu)\b/,A,'Po starcie kilka spokojnych dni to norma, a po maratonie zwykle dwa, trzy tygodnie bez mocnych jednostek. To ogólna zasada, szczegóły ustala trener.'],
  [/\b(odroznic|odrozniasz)\b.*\b(brak|odpoczyn)|\bbrak\w* danych\b.*\bodpoczyn/,A,'Odpoczynek jest w planie jako dzień wolny. Dzień bez wpisu w dzienniku znaczy tylko, że nie ma zapisu. Nie zgaduję, czy to było wolne.'],
  [/\bsil\w*\b.*\blicz\w*\b.*\bkilomet|\blicz\w*\b.*\bsil\w*\b.*\bkilomet/,A,'Nie. Trening siłowy nie ma kilometrów i nie wchodzi do celu tygodnia. Zapisujesz go w „Siła”.'],
  [/\b(gor|dol)\w* ciala\b|\bparti\w* miesni|\b(dzien nog|dzis nogi)\b/,A,'Podziału siły na partie nie ma w planie biegowym. Swój plan i serie zobaczysz w „Siła”.'],
  [/\b(ile waze|moja waga|mojej wagi|ile wazylam|ile wazylem|bmi)\b/,A,'Wagi One nie zapisuje i ja o nią nie pytam. O formie mówią treningi i samopoczucie.'],
  [/\balergi\w*|\buczulen\w*/,A,'Alergii One nie zapisuje, a składu posiłków nie sprawdzę. Czytaj etykiety i pytaj o składniki. Przy duszności albo puchnięciu twarzy dzwoń pod 112.',{zdrowie:true}],
  [/\b(spie|sypiam|spalam|spalem|spalo)\b.*\b([3-6]|trzy|cztery|piec|szesc) ?(h\b|godz)/,A,'Dla większości dorosłych to za mało: zwykle potrzeba co najmniej siedmiu godzin. Po takiej nocy odpuść mocną jednostkę i powiedz o tym trenerowi. Jeśli trwa to tygodniami, porozmawiaj z lekarzem.',{zdrowie:true}],
  [/\bile (?:km |kilometrow |razy (?:w tygodniu )?)?(?:powinn\w*|trzeba|nalezy|warto) (?:\w+ )?biegac\b|\bczy (?:moge|mozna|warto|powinn\w*) biegac (?:codziennie|co ?dzien)/,A,'Jednej liczby dobrej dla każdego nie ma: zależy od tego, ile biegasz teraz. Zapytaj mnie „Ile biegam tygodniowo?”, a o tym, czy dołożyć, zdecyduj z trenerem.'],
  [/\bile (?:sie )?(?:powinn\w* |trzeba |nalezy |mam |warto |godzin )*(?:spac|snu potrzeb\w*)\b/,A,'Większość dorosłych potrzebuje co najmniej siedmiu godzin snu. Ile potrzebujesz Ty, pokaże samopoczucie w ciągu dnia. Po krótszej nocy odpuść mocną jednostkę.'],
  [/\b(za duzo|za malo|ile|jaka)\b.*\bintensywnos/,A,'Podział z 28 dni na lekko, średnio i mocno jest w „Forma i analiza”. Czy to za dużo, rozstrzyga trener, bo zna Twój plan i samopoczucie.'],
  // Zmiany w planie: co wolno zrobić rozmową.
  // Sama prośba, żeby czegoś nie robić. „Nie przenoś, tylko skróć do 5 km” to polecenie, a „Co mam jutro, tylko nie zmieniaj planu” to pytanie, więc tu nie pasują.
  [/^(?!.*\b(tylko|ale|lecz|zamiast|co|ile|kiedy|ktory|jak\w*|rozmow\w*|pamie\w*|histori\w*)\b)\W*((prosze|dobra|to|no|a|na razie),? )*(nic |niczego |jeszcze )*nie (chce,? (zebys|abys) (mi )?|(mi|tu|teraz|jeszcze|nic|niczego|tego|sam) )*(przesu(waj|wal|n)|przeno(s|sil)|przenies|zamien|zmien|ustaw|dodaw|zapisuj|zapisywal|zapisz|planuj|planowal|przygotow|skrac|wydluz|usuw|kasuj)\w*( [\w-]+){0,5}\W*$|\bnie zmieniaj (niczego|nic|jeszcze)\b|\bniczego nie zmieniaj|\bzostaw (plan|tak|to)( jak jest)?\b/,AT,'Nic nie zmieniam. Każda zmiana najpierw pojawia się jako propozycja i czeka na Twoje zatwierdzenie.'],
  [/\b(przygotuj|zaproponuj|pokaz|daj)\w*\b.*\b(propozycj|wariant)\w*\b(?!.*\b(przesu|doda|cel|start|zajec|stanowisk))/,A,'Powiedz, co ma się zmienić, a przygotuję to do Twojej decyzji. Na przykład: „Przesuń jutrzejszy trening na piątek”. Trening od trenera najlepiej zmienić razem z nim.'],
  [/\b(uloz|napisz|przygotuj|zrob)\w*\b.*\bplan\b(?!.*\bna (start|zawody))/,A,'Planu nie układam za trenera. Własny ułożysz krok po kroku w „Generator planu”, a trening siłowy w „Siła”.'],
  [/\b(zmien|ustaw)\w* (moj )?cel\w*\b.*\b(pol)?maraton/,A,'Dystans docelowy to start: dodasz go w „Starty” albo jednym zdaniem, na przykład „Dodaj start Półmaraton Wiosenny 21 marca 21 km”. Cel tygodnia zmienisz tak: „Ustaw cel tygodnia na 40 km”.'],
  [/\bzamiast (biegu|treningu|interwal\w*)\b|\bwstaw (rower|basen|sile|wolne)/,A,'Rodzaju treningu nie zamieniam. Umiem go przesunąć albo dodać własny. Zamianę na rower ustal z trenerem, a po treningu wpiszesz jazdę w '+DZIENNIK+'.'],
  [/\bczy (moge|mozna|wolno)\b.*\b(zmienic|ustawic)\b.*\bcel\b/,A,'Tak. Cel tygodnia ustawiasz samodzielnie: w „Cele” albo zdaniem „Ustaw cel tygodnia na 40 km”. Zapis nastąpi dopiero po Twoim zatwierdzeniu.'],
  [/\blicz\w*\b.*\bplan\b(?!.*\b(uloz|zrob))/,A,'Nie. Kilometry i czas sumuję z dziennika, czyli z tego, co zrobione. Plan podaję osobno.'],
  [/\bjedn(ego|ym) (bieg|trening)\w*\b.*\bform/,A,'Nie. Z jednego biegu formy nie widać. One liczy ją dopiero z 42 dni treningu, a do tego czasu mówię tylko o tym, co jest w dzienniku.'],
  [/\b(przed polnoca|po polnocy|o ktorej (godzinie )?(zacz|wyszl|wybieg|bieg(l|al)))/,A,'Godziny rozpoczęcia nie mam w tej rozmowie. Szczegóły wpisu są w '+DZIENNIK+'.'],
  [/\bwspoln\w* (jazd|bieg|trening|wyjsc)|\b(ktos|kto) (chce|ma ochote) (ze mna )?(biegac|jechac|pobiegac)/,A,'Wspólnych wyjść nie umawiam. Zajęcia grupowe są w Moim studiu, a ludzi znajdziesz w „Społeczność”.'],
  [/\bczego\b.*\bnie wiesz\b/,A,'O startach nie wiem, gdzie są, jaka jest trasa, numer startowy i opłata. Znam nazwę, dzień, dystans, cel i wynik, jeśli je wpiszesz. Pogody, wagi i trasy GPS też nie znam.'],
  // Skąd wiem i co jest pewne.
  [/\bktor\w* (informacj|liczb|dan)\w*\b.*\b(przewidyw|prognoz|szacun|niepewn)|\bco (jest|to) (tylko )?(przewidywani|prognoz)/,AT,'Przewidywaniem są tylko prognozy wyników i zdania podpisane „Hipoteza”. „Fakty” pochodzą z planu, dziennika i startów, a „Rekomendacja” to ogólna zasada trenerska.'],
  [/\bskad (to )?(wiesz|masz)\b|\bskad (sa |wziales )?(te |ta |ten |ty )?(dane|liczb\w*|wynik\w*|informacj\w*)\b|\b(na podstawie czego|na jakiej podstawie|na czym opierasz|na jakich faktach|podaj zrodlo|jakie zrodlo|zrodlo (tej |liczby))/,A,'Z Twoich danych w One: planu, dziennika treningów, startów i rekordów. To te same liczby, które widzisz na ekranach. Czego tam nie ma, tego nie dopowiadam.',{watek:true,odczyty:true}],
  [/\bna jakich faktach|\bna podstawie czego|\bna jakiej podstawie|\bna czym opierasz|\bskad (to )?(wiesz|masz)\b/,T,'Z planów, dziennika i startów osób, które dały Ci zgodę, oraz z sygnałów, które One liczy z ich treningów. Zdrowia nie oceniam i niczego nie dopowiadam.'],
  // Trener: czego nie robi rozmowa o zespole.
  [/\b(kto|ktos|ktokolwiek|kogo|kogos|ktorys|ktoras)\b.*\b(bol|boli|bolu|dyskomfort\w*|kontuzj\w*|uraz\w*)\b/,T,'Zgłoszeń bólu nie wymieniam w rozmowie o zespole, bo to dane o zdrowiu. Jeśli ktoś Ci je pokazał, na Twoim ekranie startowym jest przycisk „Zgłoszenia bólu”. Gdy go nie ma, nikt Ci niczego nie zgłosił w One.'],
  [/\bjak\b.*\b(?:dodac|zaprosic|dopisac|przyjac)\b.*\b(?:zawodni|podopieczn|klient|osob)/,T,'Zawodnika zaprasza właściciel organizacji: „Moje konto”, „Zaproszenia organizacji”. Potrzebny jest numer konta zawodnika. Potem on sam wybiera, jakie dane Ci pokaże.'],
  [/\b(?:jak|gdzie)\b.*\b(?:napisac|pisac)\b.*\b(?:zawodni|podopieczn)/,T,'Do zawodników napiszesz w „Rozmowy”.'],
  [/\b(?:jak|gdzie)\b.*\b(?:ulozyc|ukladac|zrobic|napisac|stworzyc|zaplanowac)\b.*\bplan\w*/,T,'Plan ułożysz w „Warsztat planów” albo w „Kalendarz”. Pojedynczą zmianę przygotuję ja, gdy powiesz, u kogo.'],
  [/\bkto\b.*\b(wycofal|cofnal|odwolal)\w*\b.*\bzgod/,T,'Tego w rozmowie nie podaję. Zakres zgody widać przy zawodniku, w „Zespół”, a po wycofaniu jego dane po prostu znikają.'],
  [/\bprywatn\w* dan|\b(pokaz|podaj|zobacz|otworz)\w*\b.*\bbez (jego |jej )?zgody\b/,T,'Bez zgody zawodnika nie widzę jego danych i nikt ich przeze mnie nie zobaczy.'],
  [/\b(zaplanuj|dodaj|wstaw|zmien|ustaw|przesun)\w*\b.*\b(grup|zespol|wszystkim|calej)/,T,'Planu całej grupie nie zmieniam z rozmowy. Zrobisz to w „Warsztat planów” albo w „Kalendarz”. Jednemu zawodnikowi przygotuję zmianę, gdy otworzysz jego dane.'],
  [/\b(przygotuj|napisz|uloz|wyslij)\w*\b.*\bwiadomos/,T,'Wiadomości nie piszę i nie wysyłam. Do zawodników napiszesz w „Rozmowy”.'],
  [/\bjak (mam |moge )?(odpowiedziec|odpisac)\b/,T,'Krótko i konkretnie: zauważ jedną rzecz, która wyszła, zapytaj o samopoczucie i powiedz, co dalej. Odpowiedź wpiszesz przy treningu zawodnika.'],
  [/\bporown\w*\b.*\b(zawodni|obu|obie|dwoch|dwie)|\bkto jest (lepszy|szybszy)/,T,'Zawodników nie zestawiam ze sobą w rozmowie. Formę każdego zobaczysz przy jego danych.'],
  // Recepcja: czego nie ma w tej rozmowie.
  [/\bjak\b.*\b(?:dodac|utworzyc|zaplanowac|wpisac)\b.*\bzajeci/,R,'Napisz na przykład: „Dodaj zajęcia Joga o 18:30, 10 miejsc”, a przygotuję propozycję. Cały grafik układa się w „Studio OS”, „Kalendarz”.'],
  [/\bnotatk\w* lekarz|\bdan\w* medyczn|\bchorob\w* klient|\bzdrowi\w* klient/,R,'Danych o zdrowiu klientów recepcja nie ma i ja ich nie pokażę.'],
  [/\b(czeka|czekaja)\b.*\bmiejsc|\bkolejk|\blist\w* oczekuj/,R,'Kolejki do zajęć nie widzę w rozmowie. Jest przy terminie, w „Studio OS”, „Kalendarz”.'],
  [/\bkto\b.*\b(prowadzi|poprowadzi)\b/,R,'Prowadzących widać przy zajęciach, w „Studio OS”, „Recepcja” i „Kalendarz”.'],
  [/\bodwolan\w*\b.*\bzajec|\bzajec\w*\b.*\bodwolan/,R,'Odwołanych terminów nie mam w tej rozmowie: znam tylko te, które się odbywają. Odwołane są zaznaczone w „Studio OS”, „Kalendarz”.']
])
// Zwraca {tresc,wiecej} albo null. t: zdanie kanoniczne bez polskich znaków.
export function granica(t,osobowosc){
  const g=GRANICE.find(([w,kto])=>kto.includes(osobowosc)&&w.test(t))
  return g?{tresc:g[2],...g[3]}:null
}
