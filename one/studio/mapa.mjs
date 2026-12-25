// Dane osobowe Studio OS dla wspólnej mapy danych One: co znika z kontem, co trafia do kopii i co zostaje bez wskazania osoby.
const j=x=>{if(x===null||x===undefined)return null;try{return JSON.parse(x)}catch{return x}}
const zwykla=(etykieta,pomin=[],json=[])=>({etykieta,gdzie:'konto=:k',wiersz:r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['org','konto',...pomin].includes(k)).map(([k,v])=>[k,json.includes(k)?j(v):v]))})
// Wpis organizacji zostaje, a numer osoby, która go zrobiła, znika.
const bezOsoby=(t,...k)=>`UPDATE ${t} SET ${k.map(x=>`${x}=CASE WHEN ${x}=:k THEN NULL ELSE ${x} END`).join()} WHERE ${k.map(x=>x+'=:k').join(' OR ')}`
const obiektu=(kolumny,powod)=>({kolumny,osobowe:false,powod})
export const MAPA_STUDIA={
  studio_lokalizacje:obiektu('org,id,nazwa,adres,otwarte,zamknieta,wersja','Adresy i godziny obiektu, bez danych osób'),
  studio_sale:obiektu('org,id,lokalizacja,nazwa,pojemnosc,zamknieta,wersja','Sale obiektu, bez danych osób'),
  studio_stanowiska:obiektu('org,id,lokalizacja,sala,nazwa,rodzaj,wycofane,wersja','Stanowiska w sali, bez danych osób'),
  studio_sprzet:obiektu('org,id,lokalizacja,stanowisko,nazwa,rodzaj,numer,stan,przeglad_dni,przeglad_godzin,ostatni,wersja','Wyposażenie obiektu, bez danych osób'),
  studio_zgloszenia:{kolumny:'org,id,lokalizacja,sprzet,stanowisko,rodzaj,pilnosc,opis,stan,wylacza,zglosil,zrodlo,przyjal,czas,zamknieto,wynik,wersja',zamien:bezOsoby('studio_zgloszenia','zglosil','przyjal'),
    kopia:{etykieta:'Zgłoszenia awarii w studiu',gdzie:'zglosil=:k',wiersz:r=>({opis:r.opis,pilnosc:r.pilnosc,stan:r.stan,czas:r.czas,wynik:r.wynik})}},
  studio_personel:{kolumny:'org,konto,funkcja,lokalizacje,wersja',usun:'konto=:k',kopia:zwykla('Twoja funkcja w studiu',[],['lokalizacje'])},
  studio_zmiany:{kolumny:'org,id,konto,lokalizacja,dzien,od,do',usun:'konto=:k',kopia:zwykla('Twój grafik pracy',['id'])},
  studio_kartoteki:{kolumny:'org,konto,lokalizacja,etykiety,uwaga,opieka,wita,wersja,zapisano',usun:'konto=:k',kopia:zwykla('Kartoteka klienta w studiu',[],['etykiety'])},
  studio_produkty:obiektu('org,id,nazwa,typ,dni,wejscia,obejmuje,lokalizacje,cena,opis,aktywny,wersja','Oferta studia, bez danych osób'),
  studio_karnety:{kolumny:'org,id,konto,produkt,nazwa,typ,obejmuje,lokalizacje,od,do,wejscia,pauza_od,pauza_do,anulowany,wydal,czas,wersja',usun:'konto=:k',zamien:bezOsoby('studio_karnety','wydal'),kopia:zwykla('Karnety',['id','wydal'],['lokalizacje'])},
  studio_zajecia:{kolumny:'org,zajecia,rodzaj,prowadzacy,sala,minuty,scenariusz,opis,wersja',zamien:bezOsoby('studio_zajecia','prowadzacy'),
    kopia:{etykieta:'Zajęcia, które prowadzisz',gdzie:'prowadzacy=:k',wiersz:r=>({zajecia:r.zajecia,rodzaj:r.rodzaj,minuty:r.minuty,opis:r.opis})}},
  studio_rezerwacje:{kolumny:'org,id,stanowisko,konto,dzien,od,do,stan,karnet,czas',usun:'konto=:k',kopia:zwykla('Rezerwacje stanowisk',['id','karnet'])},
  studio_wejscia:{kolumny:'nr,org,konto,lokalizacja,czas,dzien,rodzaj,cel,karnet,sposob,cofniete',usun:'konto=:k',kopia:zwykla('Wejścia do studia',['nr','cel','karnet'])},
  studio_ustawienia:obiektu('org,dane,wersja','Ustawienia obiektu, bez danych osób'),
  studio_model:obiektu('org,dane,wersja','Założenia modelu na danych syntetycznych'),
  studio_scenariusze:obiektu('org,id,nazwa,rodzaj,poziom,opis,kroki,aktywny,wersja','Scenariusze treningowe studia, bez danych osób'),
  studio_urzadzenia:obiektu('org,id,rola,nazwa,lokalizacja,stanowisko,zeton,od,odwolane','Urządzenia obiektu i skróty ich żetonów, bez danych osób'),
  studio_przydzialy:{kolumny:'org,id,stanowisko,konto,zrodlo,nazwa,kroki,zlecil,stan,czas,start,koniec,krokow,sekundy,metry',usun:'konto=:k',zamien:bezOsoby('studio_przydzialy','zlecil'),kopia:zwykla('Treningi przydzielone na stanowiskach',['id','zlecil'],['kroki'])},
  studio_sesje:{kolumny:'org,id,termin,lokalizacja,nazwa,kroki,tryb,prowadzi,prowadzacy,stan,start,pauza_od,przesuniecie,koniec,podsumowanie',zamien:bezOsoby('studio_sesje','prowadzacy'),
    kopia:{etykieta:'Zajęcia na żywo, które prowadzisz',gdzie:'prowadzacy=:k',wiersz:r=>({nazwa:r.nazwa,start:r.start,koniec:r.koniec})}},
  studio_uczestnicy:{kolumny:'org,sesja,konto,miejsce,zdalnie,pseudonim,kroki,metry',usun:'konto=:k',kopia:zwykla('Udział w zajęciach na żywo',['sesja'],['kroki'])},
  studio_wyzwania:obiektu('org,id,nazwa,cel,od,do,aktywne','Wspólne wyzwania studia, bez danych osób'),
  studio_wyzwania_osoby:{kolumny:'org,wyzwanie,konto',usun:'konto=:k',kopia:zwykla('Udział w wyzwaniach studia')},
  studio_ligi:obiektu('id,nazwa,miara,od,do,org,kod','Ligi studiów, tylko organizacje'),
  studio_ligi_studia:obiektu('liga,org','Studia w lidze, tylko organizacje'),
  studio_marka:obiektu('org,kolor,powitanie,haslo,logo,wersja','Marka obiektu, bez danych osób'),
  studio_pakiety:obiektu('id,nazwa,funkcje,wersja','Pakiety funkcji platformy'),
  studio_organizacje:obiektu('org,pakiet,wersja','Pakiet funkcji organizacji'),
  studio_kontakty:{kolumny:'org,konto,czas,kto,wynik',usun:'konto=:k',zamien:bezOsoby('studio_kontakty','kto'),kopia:zwykla('Odnotowane rozmowy ze studiem',['kto'])},
  // Przed parami: powitanie niesie imię nowej osoby, więc znika razem z jej kontem.
  studio_komunikaty:{kolumny:'nr,org,konto,rodzaj,tekst,cel,czas,odczyt',usun:"konto=:k OR rodzaj='powitanie' AND EXISTS(SELECT 1 FROM studio_pary p WHERE p.org=studio_komunikaty.org AND p.termin=studio_komunikaty.cel AND p.wita=studio_komunikaty.konto AND p.nowy=:k)",kopia:{etykieta:'Komunikaty ze studia',gdzie:'konto=:k',wiersz:r=>({rodzaj:r.rodzaj,tekst:r.rodzaj==='powitanie'?'Prośba o przywitanie nowej osoby na zajęciach':r.tekst,czas:r.czas,odczyt:r.odczyt})}},
  studio_pary:{kolumny:'org,termin,nowy,wita,czas',usun:'nowy=:k OR wita=:k',kopia:{etykieta:'Powitania na pierwszych zajęciach',gdzie:'nowy=:k OR wita=:k',wiersz:r=>({termin:r.termin,czas:r.czas})}},
  studio_dziennik:{kolumny:'nr,org,czas,konto,czynnosc,cel',zamien:bezOsoby('studio_dziennik','konto','cel'),kopia:{etykieta:'Twoje czynności w Studio OS',gdzie:'konto=:k',wiersz:r=>({czas:r.czas,czynnosc:r.czynnosc})}}
}
