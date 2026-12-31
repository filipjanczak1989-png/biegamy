// Uwagi i propozycje do audytu odznak. To materiał do decyzji Dyrektora, nie nowe zasady: żaden kod produktu tego nie czyta.
const wielu=(ids,t)=>Object.fromEntries(ids.split(' ').map(id=>[id,t]))
const podlacz=t=>'Podłączyć dane w One, reguła bez zmian. '+t
// Podział 31 odznak bez reguły.
export const GRUPY={
  powtorka:'2000km_total wczesny_ptak sowa'.split(' '),
  zPomiaru:'maratonczyk poranek_5 noc_marathon ultra_mindset'.split(' '),
  doPodlaczenia:'nie_ma_wymowek deszcz lodowy_biegacz mroz upal snieg negative_split tempo_negatyw nowy_rekord pb_run pierwszy_post 10_postow pierwsza_wiad gadula motywator wsparcie 5_startow'.split(' '),
  bezDefinicji:'plan_ukonczony silna_glowa lider cytat_dnia pierwsze_wyzwanie 5_wyzwan 10_wyzwan'.split(' '),
}
// „Bieg” w opisie albo próg tempa, a stara reguła nie sprawdza, czy to był bieg.
export const ROWER='gorace_tempo sub_25 sub_50 sub_4 maszyna_biegania mr_13 pi_day rakieta dzien_kobiet walentynki_solo urodzinowy_run swiety_mikolaj dzien_biegacza'.split(' ')
const TEN_SAM={'3_dni_pod_rzad':'3_z_rzedu','7_dni_challenge':'streak_7',bez_dnia_przerwy:'streak_30','30_dni_challenge':'streak_30','4_w_tygodniu':'forma_rosnie'}
export const UWAGI={
  ...Object.fromEntries(Object.entries(TEN_SAM).map(([a,b])=>[a,'Ten sam warunek co „'+b+'”.'])),
  ...Object.fromEntries(ROWER.map(id=>[id,'Stara aplikacja daje ją też za rower. One liczy tylko biegi.'])),
  sub_25:'Stara aplikacja daje ją też za rower. Liczy się tylko trening od 5 do 5,99 km: 10 km w 40 minut jej nie da.',
  sub_50:'Stara aplikacja daje ją też za rower. Liczy się tylko trening od 10 do 10,99 km.',
  sub_2:'Liczy się tylko bieg od 21 do 22,09 km.',sub_4:'Stara aplikacja daje ją też za rower. Liczy się tylko trening od 42 do 43,69 km.',
  po_kontuzji:'Opis mówi o 30 dniach przerwy, reguła daje ją po 29 dniach bez treningu.',
  nocny_wojownik:'Liczy się od 22:00 do 1:59. Trening o 0:30 daje też „early_bird”.',early_bird:'Liczy się od północy. Trening o 0:30 daje też „nocny_wojownik”.',
  setka_dokladna:'Tylko gdy otworzysz aplikację przy sumie od 99,5 do 100,5 km. Kto przeskoczy, nie dostanie jej nigdy.',
  tylko_jeden:'Opis mówi „dokładnie”, reguła przyjmuje od 0,95 do 1,05 km.',
  pierwszy_fan:'Nazwa sugeruje, że ktoś obserwuje Ciebie. Reguła daje ją, gdy Ty obserwujesz kogoś.',
  coach_whisperer:'Opis mówi o wiadomościach do trenera, reguła liczy całą rozmowę, także odpowiedzi trenera.',
  pierwsza_z_pierwszych:'Przyznana jednorazowo w bazie starej aplikacji.',pionier_biegamy:'Przyznana jednorazowo w bazie starej aplikacji. Brak grafiki.',
  '2000km_total':'Ten sam warunek co działająca „dystans_2000”.',wczesny_ptak:'Ten sam warunek co działająca „early_bird”.',sowa:'Ten sam warunek co działająca „nocny_wojownik”.',
  maratonczyk:'Zatrzymana świadomie z powodu braku grafiki i polskiego znaku w dawnym id. Id już poprawiono.',
  poranek_5:'Godzina jest pewna tylko z zegarka. Wpis ręczny dostaje umowną godzinę.',noc_marathon:'Godzina jest pewna tylko z zegarka. Nazwa mówi „maratończyk”, warunek dotyczy 10 treningów.',
  ultra_mindset:'Opis podaje dwa warunki: 6 godzin albo ultra. Ultra ma już własną odznakę.',
  ...wielu('nie_ma_wymowek deszcz','Obie mają ten sam warunek. One ma pogodę wpisaną przez zawodnika przy treningu.'),
  ...wielu('lodowy_biegacz mroz','Obie mają ten sam warunek. One ma temperaturę wpisaną przy treningu.'),
  upal:'One ma temperaturę wpisaną przy treningu.',snieg:'One ma pogodę wpisaną przy treningu.',
  ...wielu('negative_split tempo_negatyw','Obie mają ten sam warunek. One zna przebieg biegu tylko z pliku zegarka.'),
  ...wielu('nowy_rekord pb_run','Obie mają ten sam warunek. One ma rekordy z podziałem na zawody, trening i bieżnię.'),
  ...wielu('pierwszy_post 10_postow','One ma wpisy w społeczności.'),...wielu('pierwsza_wiad gadula','One ma rozmowy z trenerem.'),
  ...wielu('motywator wsparcie','One ma jeden rodzaj reakcji: brawo. Różni je tylko próg 10 i 20.'),
  '5_startow':'Stara aplikacja znała tylko zapisy. One ma stan „ukończenie” dla startów z historii.',
  plan_ukonczony:'Nie ustalono, kiedy plan jest ukończony.',silna_glowa:'Nie ustalono, czym jest „mimo zmęczenia”.',lider:'Nie ustalono, w czym i wśród kogo. One nie ma tygodniowego rankingu.',
  cytat_dnia:'One nie ma cytatów dodawanych przez zawodnika.',...wielu('pierwsze_wyzwanie 5_wyzwan 10_wyzwan','One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono.'),
}
const JEDNA=(a)=>'Uruchomić najwyżej jedną z pary, najlepiej „'+a+'”; drugą zostawić w archiwum.'
export const PROPOZYCJE={
  ...Object.fromEntries(Object.keys(TEN_SAM).map(id=>[id,'Zostawić zdobyte. Do decyzji, czy w One pokazywać obie.'])),
  ...Object.fromEntries(ROWER.map(id=>[id,'W starej aplikacji ograniczyć regułę do biegów.'])),
  sub_25:'Ograniczyć do biegów. Do decyzji, czy liczyć 5 km wewnątrz dłuższego biegu.',sub_50:'Ograniczyć do biegów. Do decyzji, czy liczyć 10 km wewnątrz dłuższego biegu.',
  po_kontuzji:'Poprawić opis albo próg.',...wielu('nocny_wojownik early_bird','Do decyzji, czy trening o 0:30 ma dawać obie.'),
  setka_dokladna:'Do decyzji: zostawić jako rzadką albo sprawdzać całą historię.',tylko_jeden:'Poprawić opis: około 1 km.',pierwszy_fan:'Poprawić opis: zacznij kogoś obserwować.',
  pierwszy_koment:podlacz('Najpierw ustalić, co w One jest komentarzem do treningu.'),kiepski_dzien:podlacz('Odczucie zostaje prywatne.'),'7_usmiechow':podlacz('Odczucie zostaje prywatne.'),wieczny_optymista:podlacz('Odczucie zostaje prywatne.'),
  pierwszy_start:podlacz('Źródło: starty zawodnika.'),stary_druh:podlacz('One zna datę znajomości.'),pliszka:podlacz('One zna przyjęte zaproszenia.'),
  coach_whisperer:podlacz('Liczyć tylko własne wiadomości albo poprawić opis.'),spam_friend:podlacz('Sama liczba, bez treści.'),
  urodzinowy_run:'One nie zna daty urodzin. Nie zbierać jej tylko dla odznaki: zostawić zdobyte.',easter_egg:'One celowo odrzuca to polecenie. Zostawić zdobyte.',
  ...wielu(GRUPY.powtorka.join(' '),'Nie uruchamiać. Zostawić w archiwum.'),
  maratonczyk:'Najprostsza do uruchomienia: bieg od 42 km albo 42,195 km, do wyboru. Potrzebna grafika.',poranek_5:'Można uruchomić z godziny zegarka.',noc_marathon:'Można uruchomić z godziny zegarka.',ultra_mindset:'Można uruchomić jako bieg od 6 godzin.',
  ...wielu('nie_ma_wymowek deszcz',JEDNA('deszcz')),...wielu('lodowy_biegacz mroz',JEDNA('mroz')),snieg:'Można uruchomić z pogody wpisanej przez zawodnika.',
  upal:'Raczej nie uruchamiać: zachęca do biegu w upale.',silna_glowa:'Raczej nie uruchamiać: zachęca do biegu mimo zmęczenia.',
  ...wielu('negative_split tempo_negatyw',JEDNA('negative_split')+' Tylko biegi z przebiegiem z zegarka.'),...wielu('nowy_rekord pb_run',JEDNA('nowy_rekord')+' Ustalić, czy tylko zawody. Pierwszy wynik nie jest poprawą.'),
  ...wielu('pierwszy_post 10_postow','Można uruchomić po podłączeniu wpisów.'),...wielu('pierwsza_wiad gadula','Można uruchomić po podłączeniu liczby własnych wiadomości, bez treści.'),
  ...wielu('motywator wsparcie','Można uruchomić po podłączeniu liczby braw od innych.'),'5_startow':'Można uruchomić dla startów z potwierdzonym ukończeniem.',
  plan_ukonczony:'Najpierw ustalić, jaka część planu wystarcza.',lider:'Najpierw ustalić ranking albo zostawić w archiwum.',cytat_dnia:'Zostawić w archiwum.',
  ...wielu('pierwsze_wyzwanie 5_wyzwan 10_wyzwan','Najpierw zapis ukończonych wyzwań, potem reguła.'),
}
