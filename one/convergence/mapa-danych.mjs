// Mapa danych osobowych One i Heritage. Jedno miejsce, w którym zapisano, co dzieje się z każdą tabelą,
// gdy osoba prosi o kopię danych albo usuwa konto. Genesis (tożsamość) załatwia to u siebie.
//
//   kolumny   pełna lista. Nowa tabela lub kolumna bez decyzji zatrzymuje test i czyszczenie.
//   usun      warunek SQL wierszy, które znikają. :k to numer konta.
//   zostaje   kolumny, w których numer usuniętego konta może pozostać, z powodem. Sam numer nic nie mówi:
//             nazwa, powiązanie z logowaniem i treść osoby już nie istnieją.
//   kopia     co trafia do kopii danych: etykieta, warunek i przekształcenie wiersza. m(numer, rola) zamienia
//             numery innych osób na "trener 1", "zawodnik 2" itd. Niczyja nazwa nie wychodzi.
//   osobowe   false z powodem, gdy tabela nie dotyczy osób.
//   powstaje  tabela, której na starcie nie ma. Zakłada ją dopiero pierwszy zapis, więc bez niego poprzednie wydanie otworzy bazę.
import {bezTetna} from '../lapy.mjs'
import {ZGODY_AI} from '../genesis/zdarzenia.mjs'
import {MAPA_STUDIA} from '../studio/mapa.mjs'
export const WERSJA_MAPY=5

// Pole, które nie jest dokumentem, trafia do kopii takie, jakie jest.
const j=x=>{if(x===null||x===undefined)return null;try{return JSON.parse(x)}catch{return x}}
const bez=(o,...pola)=>Object.fromEntries(Object.entries(o).filter(([k])=>!pola.includes(k)))
// Wspólny kształt: organizacja, bez numeru właściciela wiersza, druga strona jako rola.
const zwykla=(etykieta,gdzie,{pomin=[],json=[],trener=[]}={})=>({etykieta,gdzie,wiersz:(r,m)=>({
  ...bez(r,'org','konto',...pomin,...json,...trener),
  ...Object.fromEntries(trener.filter(k=>r[k]!==null&&r[k]!==''&&r[k]!==undefined).map(k=>[k,m(r[k],'trener')])),
  ...Object.fromEntries(json.map(k=>[k,j(r[k])]))})})
const wpisOsoby=t=>`EXISTS(SELECT 1 FROM hv_wpisy w WHERE w.org=${t}.org AND w.autor=:k AND w.id=${t}.`
const PLAN='Plan i ocena należą do historii treningów zawodnika, który je otrzymał'
// Autor wpisu w dzienniku: sama rola albo rola i trener rozmowy ("zawodnik:k…", "trener:k…"). Własne słowa trenera to "Ty".
const autorWpisu=(a,m)=>{
  const [rola,trener]=a.split(':')
  return rola==='trener'&&trener?m(trener,'trener'):['zawodnik','trener','system'].includes(rola)?rola:rola.startsWith('etykieta/')?'system':m(a,'trener')
}

export const MAPA={
  klub:{
    zdarzenia:{kolumny:'nr,org,konto,rodzaj,data,autor,klucz,wartosc,tresc,watek,zapisano',usun:"konto=:k OR autor=:k OR json_extract(watek,'$[0]')=:k OR autor IN ('trener:'||:k,'zawodnik:'||:k)",
      kopia:{etykieta:'Dziennik: aktywności, posiłki, odznaki próbne, wiadomości',gdzie:"konto=:k OR autor=:k OR autor='trener:'||:k",
        // We własnym dzienniku drugą stroną jest trener, a w cudzym zawodnik, do którego trener pisał.
        wiersz:(r,m)=>({...bez(r,'org','konto','autor','watek'),...(m(r.konto,'zawodnik')==='Ty'?{}:{zawodnik:m(r.konto,'zawodnik')}),autor:autorWpisu(r.autor,m)})}},
    wyniki_world:{kolumny:'wpis,org,konto,kanal,nr,zrodlo,metry,punkty',usun:'konto=:k',kopia:zwykla('Wyniki World','konto=:k')},
    jadlospis:{kolumny:'org,konto,id,wersja,dzien,pora,nazwa,gramy,etykieta,skladniki,kupione,zapisano',usun:'konto=:k',kopia:zwykla('Zaplanowane posiłki','konto=:k',{json:['etykieta','skladniki','kupione']})},
    zakupy:{kolumny:'org,konto,wersja,dane,zapisano',usun:'konto=:k',kopia:zwykla('Lista zakupów','konto=:k',{json:['dane']})},
    prywatna_kuchnia:{kolumny:'org,konto,dane',usun:'konto=:k',kopia:zwykla('Prywatna kuchnia','konto=:k',{json:['dane']})},
    odcinki:{kolumny:'org,konto,dane',usun:'konto=:k',kopia:zwykla('Odcinek audio','konto=:k',{json:['dane']})},
    plan_biegow:{kolumny:'org,konto,trener,wersja,id,data,typ,metry,czas,decyzja',usun:'konto=:k',zostaje:{trener:PLAN},
      kopia:zwykla('Plan biegów','konto=:k',{trener:['trener']})},
    odcinki_biegu:{kolumny:'org,konto,trener,wersja,plan',usun:'konto=:k',zostaje:{trener:PLAN},kopia:zwykla('Odcinki w planie','konto=:k',{trener:['trener'],json:['plan']})},
    dopiski_planu:{kolumny:'org,konto,trener,wersja,z_dnia,odbiorca',usun:'konto=:k',zostaje:{trener:PLAN,odbiorca:PLAN},
      kopia:zwykla('Zmiany w planie zrobione przez zawodnika','konto=:k',{trener:['trener'],pomin:['odbiorca']})},
    wykonania_planu:{kolumny:'org,konto,trener,jednostka,plan,nr,stan,dostawca,wpis,odbiorca,zapisano',usun:'konto=:k',zostaje:{trener:PLAN,odbiorca:PLAN},
      kopia:zwykla('Co z planu zostało wykonane','konto=:k',{trener:['trener'],pomin:['odbiorca']})},
    warsztat_trenera:{kolumny:'org,trener,id,wersja,nazwa,zrodlo,start,jednostki,uwagi,aktywny,zapisano',usun:'trener=:k',
      kopia:{etykieta:'Szkice i szablony trenera',gdzie:'trener=:k',wiersz:r=>({...bez(r,'org','trener'),jednostki:j(r.jednostki),uwagi:j(r.uwagi)})}},
    wdrozenia_planu:{kolumny:'org,konto,trener,nr,klucz,podpis,nazwa,od_wersji,do_wersji,od,czas,cofnieto',usun:'konto=:k OR trener=:k',
      kopia:{etykieta:'Zatwierdzone plany (otrzymane i wysłane)',gdzie:'konto=:k OR trener=:k',
        wiersz:(r,m)=>({nr:r.nr,nazwa:r.nazwa,od:r.od,czas:r.czas,cofnieto:!!r.cofnieto,zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    grupy_trenera:{kolumny:'org,konto,trener,grupa',usun:'konto=:k OR trener=:k',
      kopia:{etykieta:'Grupy, do których trener przypisał zawodnika',gdzie:'konto=:k OR trener=:k',wiersz:(r,m)=>({grupa:r.grupa,zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    notatki_trenera:{kolumny:'org,konto,trener,id,wersja,tekst,dzien,zapisano',usun:'konto=:k OR trener=:k',
      kopia:{etykieta:'Notatki trenera o zawodniku',gdzie:'konto=:k OR trener=:k',wiersz:(r,m)=>({dzien:r.dzien,tekst:r.tekst,zapisano:r.zapisano,zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    konsultacje:{kolumny:'org,konto,trener,id,wersja,dzien,od,minuty,forma,odwolal,zapisano',usun:'konto=:k OR trener=:k',powstaje:'z pierwszą konsultacją',
      kopia:{etykieta:'Konsultacje: dzień, godzina i forma',gdzie:'konto=:k OR trener=:k',wiersz:(r,m)=>({dzien:r.dzien,od:r.od,minuty:r.minuty,forma:r.forma,odwolal:r.odwolal,zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    bloki_planu:{kolumny:'org,konto,trener,id,wersja,nazwa,rodzaj,od,do,metry_tygodnia,zapisano,cele_tygodni',usun:'konto=:k',zostaje:{trener:PLAN},
      kopia:zwykla('Bloki planu','konto=:k',{trener:['trener']})},
    rekordy_osobiste:{kolumny:'org,konto,dystans,wersja,czas,dzien,zapisano',usun:'konto=:k',kopia:zwykla('Rekordy wpisane przez zawodnika','konto=:k')},
    plany_wlasne:{kolumny:'org,konto,nr,klucz,podpis,nazwa,od_wersji,do_wersji,od,do,czas,cofnieto',usun:'konto=:k',kopia:zwykla('Plany ułożone przez zawodnika','konto=:k',{pomin:['klucz','podpis']})},
    zawody:{kolumny:'org,id,wersja,nazwa,dzien,miejsce,dystanse,strona,stan,zapisano',osobowe:false,powod:'Kalendarz zawodów organizacji, bez autora i bez uczestników'},
    starty_zawodnika:{kolumny:'org,konto,id,wersja,zawody,nazwa,dzien,metry,cel,stan,wynik,odbiorca,zapisano',usun:'konto=:k',zostaje:{odbiorca:PLAN},kopia:zwykla('Starty i cele startowe','konto=:k',{pomin:['odbiorca']})},
    teczka_osoby:{kolumny:'org,konto,rodzaj,id,wersja,dane,odbiorca,zapisano',usun:'konto=:k',zostaje:{odbiorca:PLAN},
      kopia:zwykla('Sprzęt, niedostępność, szczegóły treningów, plany startów, siła, nawodnienie i ustawienia','konto=:k',{json:['dane'],pomin:['odbiorca']})},
    // Przed wiadomościami: zgłoszenie rozpoznajemy po zgłoszonej wiadomości.
    zgloszenia_wiadomosci:{kolumny:'nr,org,wiadomosc,kto,powod,czas,decyzja,uzasadnienie,moderator',
      usun:'kto=:k OR EXISTS(SELECT 1 FROM wiadomosci_zawodnikow w WHERE w.org=zgloszenia_wiadomosci.org AND w.nr=zgloszenia_wiadomosci.wiadomosc AND w.autor=:k)',
      zostaje:{moderator:'Decyzja moderatora o cudzej treści jest częścią historii organizacji'},
      kopia:{etykieta:'Twoje zgłoszenia wiadomości i decyzje o Twoich',gdzie:'kto=:k OR decyzja IS NOT NULL AND EXISTS(SELECT 1 FROM wiadomosci_zawodnikow w WHERE w.org=zgloszenia_wiadomosci.org AND w.nr=zgloszenia_wiadomosci.wiadomosc AND w.autor=:k)',
        wiersz:(r,m)=>m(r.kto,'zawodnik')==='Ty'?{zgloszenie:'Twoje',powod:r.powod,czas:r.czas,decyzja:r.decyzja,uzasadnienie:r.uzasadnienie}:{zgloszenie:'Dotyczy Twojej wiadomości',decyzja:r.decyzja,uzasadnienie:r.uzasadnienie}}},
    wiadomosci_zawodnikow:{kolumny:'nr,org,autor,adresat,relacja,klucz,tekst,czas,odczyt,stan',usun:'autor=:k OR adresat=:k',
      kopia:{etykieta:'Wiadomości z innymi zawodnikami (wysłane)',gdzie:'autor=:k',wiersz:(r,m)=>({do:m(r.adresat,'zawodnik'),tekst:r.tekst,czas:r.czas,stan:r.stan})}},
    zdjecia_rozmow:{kolumny:'org,id,autor,adresat,rodzaj,watek,klucz,skrot,czas,szerokosc,wysokosc,obraz,mini',usun:'autor=:k OR adresat=:k',
      kopia:{etykieta:'Zdjęcia wysłane w rozmowach',gdzie:'autor=:k',wiersz:(r,m)=>({do:m(r.adresat,r.rodzaj==='trener'?'osoba':'zawodnik'),czas:r.czas,szerokosc:r.szerokosc,wysokosc:r.wysokosc,jpeg_base64:r.obraz?Buffer.from(r.obraz).toString('base64'):null})}},
    ustawienia_powiadomien:{kolumny:'org,konto,wersja,wyciszone,zapisano',usun:'konto=:k',kopia:zwykla('Ustawienia powiadomień','konto=:k',{json:['wyciszone']})},
    // Wiesław (laboratorium): rozmowa należy do jednej osoby. Propozycja trenera może dotyczyć zawodnika, więc znika także z jego kontem.
    // Retencja obu tabel Wiesława: serwer kasuje przeterminowane wiersze przed każdym żądaniem (most Wiesława), więc kopia ich nie zawiera.
    czeslaw_rozmowy:{kolumny:'nr,org,konto,osobowosc,kto,tekst,zrodlo,czas',usun:'konto=:k',kopia:zwykla('Rozmowy z Wiesławem','konto=:k',{pomin:['nr']})},
    czeslaw_propozycje:{kolumny:'org,konto,rola,id,narzedzie,typ,polecenie,opis,stan,utworzono,rozstrzygnieto,kod',usun:"konto=:k OR json_extract(polecenie,'$.cel')=:k",
      kopia:zwykla('Propozycje Wiesława','konto=:k',{pomin:['id','typ','polecenie','kod']})},
    // Preferencje zatwierdzone przez osobę (etap 8). Bez danych o zdrowiu: zapis ich nie przyjmuje.
    czeslaw_preferencje:{kolumny:'org,konto,rodzaj,wartosc,zrodlo,zapisano,potwierdzono',usun:'konto=:k',kopia:zwykla('Co Wiesław o Tobie pamięta','konto=:k')},
    // Żarty, które osoba już słyszała (osobowość Wiesława): same identyfikatory zdań, żeby się nie powtarzać.
    czeslaw_zarty:{kolumny:'org,konto,zart,czas',usun:'konto=:k',kopia:zwykla('Żarty Wiesława, które już padły','konto=:k')},
    // Ostrożność po objawie: sam poziom i godzina, bez słów. Trzyma ją serwer najwyżej trzydzieści dni albo do potwierdzenia przez osobę.
    // Każda sprawa osobno, a do tego połówki nagłego stanu („krwawię”, „ciąża”). Tabela niżej to skrót dla wydania 1.4.4.
    czeslaw_wyczyszczono:{kolumny:'konto,kiedy',usun:'konto=:k',kopia:zwykla('Kiedy ostatnio wyczyszczono rozmowę z Wiesławem','konto=:k')},
    czeslaw_alarmy:{kolumny:'konto,rodzaj,od',usun:'konto=:k',kopia:zwykla('Ostrożność Wiesława po Twoim objawie','konto=:k')},
    czeslaw_ostroznosc:{kolumny:'konto,poziom,waga,od',usun:'konto=:k',kopia:zwykla('Najcięższa z tych spraw','konto=:k',{pomin:['waga']})},
    // Decyzje o podpowiedziach Wiesława (etap 10): tylko klucz sytuacji i decyzja, bez treści i bez nazw innych osób.
    czeslaw_podpowiedzi:{kolumny:'org,konto,rola,klucz,rodzaj,stan,pokazano,rozstrzygnieto,odlozono_do',usun:'konto=:k',kopia:zwykla('Twoje decyzje o podpowiedziach Wiesława','konto=:k',{pomin:['klucz','odlozono_do']})},
    urzadzenia_push:{kolumny:'org,konto,id,skrot,adres,p256dh,auth,od,bledy',usun:'konto=:k',
      kopia:{etykieta:'Telefony z powiadomieniami',gdzie:'konto=:k',wiersz:r=>({od:r.od,serwer_przegladarki:new URL(r.adres).hostname})}},
    regeneracja:{kolumny:'org,konto,dzien,wersja,sen,hrv,tetno,zapisano',usun:'konto=:k',kopia:zwykla('Sen, HRV i tętno spoczynkowe','konto=:k')},
    zgody_porownan:{kolumny:'org,konto,wersja,kategorie,zapisano',usun:'konto=:k',kopia:zwykla('Co pokazujesz znajomym w porównywarce','konto=:k',{json:['kategorie']})},
    profile_sportowe:{kolumny:'org,konto,wersja,dane,zapisano',usun:'konto=:k',kopia:zwykla('Profil sportowy','konto=:k',{json:['dane']})},
    zgloszenia_bolu:{kolumny:'org,konto,id,wersja,dzien,miejsce,strona,nasilenie,wplyw,opis,stan,koniec,dla,odczyt,zapisano',usun:'konto=:k',zostaje:{dla:PLAN},kopia:zwykla('Zgłoszenia bólu i dyskomfortu','konto=:k',{pomin:['dla']})},
    kopie_planow:{kolumny:'nr,org,trener,zrodlo,parametry,cofnieto',usun:'trener=:k OR zrodlo=:k',zostaje:{parametry:'Lista odbiorców cudzej operacji trenera, same numery kont i wersji'},
      kopia:{etykieta:'Kopiowanie planów wykonane jako trener',gdzie:'trener=:k',wiersz:(r,m)=>({nr:r.nr,zrodlo:m(r.zrodlo,'zawodnik'),odbiorcow:j(r.parametry).doKogo.length,cofnieto:!!r.cofnieto})}},
    pomiary_biegu:{kolumny:'org,konto,trener,plan,nr,etap,raz,metry,sekundy,czas',usun:'konto=:k',zostaje:{trener:PLAN},kopia:zwykla('Pomiary biegów','konto=:k',{trener:['trener']})},
    oceny_biegu:{kolumny:'org,konto,trener,plan,wersja,feel,comment,dla,czas',usun:'konto=:k',zostaje:{trener:PLAN,dla:PLAN},kopia:zwykla('Oceny i komentarze po biegu','konto=:k',{trener:['trener'],pomin:['dla']})},
    uwagi_biegu:{kolumny:'org,konto,trener,plan,znacznik,nr,tekst,czas',usun:'konto=:k',zostaje:{trener:PLAN},
      kopia:{etykieta:'Uwagi trenera do biegów (otrzymane i napisane)',gdzie:'konto=:k OR trener=:k',
        wiersz:(r,m)=>({...bez(r,'org','konto','trener','znacznik'),zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    sygnaly_biegu:{kolumny:'nr,org,konto,trener,plan,odpowiedz,okres,ocena,czas,odczyt',usun:'konto=:k OR trener=:k',
      kopia:{etykieta:'Powiadomienia o ocenach biegów',gdzie:'konto=:k OR trener=:k',wiersz:(r,m)=>({plan:r.plan,ocena:r.ocena,czas:r.czas,odczyt:r.odczyt,zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    aktywnosci:{kolumny:'org,konto,id,wersja,rodzaj,dzien,czas,metry,zegarek,aktywna,odbiorca,zapisano',usun:'konto=:k',zostaje:{odbiorca:PLAN},
      kopia:zwykla('Rower, siła i pozostałe aktywności','konto=:k',{pomin:['odbiorca']})},
    rodzaje_biegow:{kolumny:'org,konto,dostawca,wpis,wersja,rodzaj,zapisano',usun:'konto=:k',kopia:zwykla('Rodzaje biegów podane przez zawodnika','konto=:k')},
    odczucia_treningu:{kolumny:'org,konto,dostawca,wpis,wersja,feel,comment,dla,czas',usun:'konto=:k',zostaje:{dla:PLAN},
      kopia:zwykla('Odczucia i notatki pod treningami','konto=:k',{pomin:['dla']})},
    odpowiedzi_treningu:{kolumny:'nr,org,konto,dostawca,wpis,wersja,trener,tekst,czas,odczyt',usun:'konto=:k',zostaje:{trener:PLAN},
      kopia:{etykieta:'Odpowiedzi trenera pod treningami (otrzymane i napisane)',gdzie:'konto=:k OR trener=:k',
        wiersz:(r,m)=>({...bez(r,'org','konto','trener','odczyt'),zawodnik:m(r.konto,'zawodnik'),trener:m(r.trener,'trener')})}},
    partie_fit:{kolumny:'org,konto,trener,plan,pierwszy,start,dane',usun:'konto=:k',zostaje:{trener:PLAN},kopia:zwykla('Pliki FIT przypisane do planu','konto=:k',{trener:['trener'],json:['dane']})},
    przyjete_importy:{kolumny:'nr,org,konto,dostawca,id,wersja,zapis',usun:'konto=:k',kopia:zwykla('Przyjęte importy','konto=:k',{json:['zapis']})},
    decyzje_fit:{kolumny:'org,konto,klucz,podpis,wynik',usun:'konto=:k',kopia:zwykla('Decyzje o importach','konto=:k',{pomin:['podpis'],json:['wynik']})},
    oceny_serii:{kolumny:'org,konto,seria,wersja,feel,comment,dla,czas',usun:'konto=:k',zostaje:{dla:PLAN},kopia:zwykla('Oceny serii','konto=:k',{pomin:['dla']})},
    // Token nie trafia do kopii danych. Przed usunięciem konta przechodzi do odwołań (odlozOdwolanie), już bez wskazania osoby.
    intervals_polaczenia:{kolumny:'konto,org,atleta,zeton,stan,ujawnienie,od,ostatnio,nastepna,historia,odmowa,blad,zakres,plan,plan_od,plan_ostatnio,plan_nastepna,plan_odcisk,plan_przejecie,plan_blad',usun:'konto=:k',
      kopia:{etykieta:'Połączenie z zegarkiem (intervals.icu)',gdzie:'konto=:k',wiersz:r=>({konto_w_intervals:r.atleta,stan:r.stan,polaczono:r.od,ostatnie_pobranie:r.ostatnio,informacja_o_danych:r.ujawnienie,...(r.plan?{plan_na_zegarek_od:r.plan_od,plan_ostatnio_wyslany:r.plan_ostatnio,informacja_o_planie:r.plan}:{})})}},
    intervals_plan:{kolumny:'konto,numer,dzien,podpis,kiedy,zdarzenie',usun:'konto=:k',kopia:zwykla('Biegi z planu wysłane do intervals.icu','konto=:k',{pomin:['podpis','zdarzenie']})},
    intervals_aktywnosci:{kolumny:'org,konto,id,stan,podpis,dzien,dane,kolizje,brak',usun:'konto=:k',kopia:zwykla('Aktywności z zegarka','konto=:k',{pomin:['podpis'],json:['dane','kolizje']})},
    intervals_zgody:{kolumny:'stan,konto,org,ujawnienie,wygasa',usun:'konto=:k',technika:'Jednorazowy znak łączenia zegarka, ważny dziesięć minut'},
    // Klucz telefonu nie trafia do kopii danych, bo jest hasłem urządzenia.
    telefony_biegu:{kolumny:'id,konto,org,klucz,nazwa,ujawnienie,od,ostatnio',usun:'konto=:k',
      kopia:{etykieta:'Telefony wysyłające biegi',gdzie:'konto=:k',wiersz:r=>({nazwa:r.nazwa,polaczono:r.od,ostatnio:r.ostatnio,informacja_o_danych:r.ujawnienie})}},
    telefony_kody:{kolumny:'konto,org,kod,ujawnienie,wygasa',usun:'konto=:k',technika:'Skrót jednorazowego kodu łączenia telefonu, ważny dziesięć minut'},
    biegi_z_telefonu:{kolumny:'org,konto,sesja,stan,odcisk,dane,kolizje,czas',usun:'konto=:k',kopia:zwykla('Biegi wysłane z telefonu','konto=:k',{pomin:['odcisk'],json:['dane','kolizje']})},
    // Rekord, w którym występuje druga osoba, znika razem z jej kontem.
    dawne:{kolumny:'org,konto,rodzaj,id,dzien,inny,stan,odcisk,dane',usun:'konto=:k OR inny=:k',
      kopia:{etykieta:'Historia z BiegaMy.run',gdzie:"konto=:k OR inny=:k AND rodzaj='komentarz'",wiersz:(r,m)=>{
        const {bieg,z,...d}=j(r.dane)
        if(m(r.konto,'osoba')!=='Ty')return {rodzaj:'Twój komentarz pod treningiem innej osoby',dzien:r.dzien,tresc:d.tresc}
        // Imię i słowa innej osoby są jej danymi. Słowa trenera do zawodnika zostają, tak jak w skrzynce One.
        if(['wiadomosc','rozmowa','komentarz'].includes(r.rodzaj)){
          d.od={ja:'Ty',trener:'trener'}[d.od]??'inna osoba'
          if(d.od==='inna osoba')delete d.tresc
        }
        return {rodzaj:r.rodzaj,dzien:r.dzien,...d,...(z?{z:'inna osoba'}:{})}}}},
    dawne_osoby:{kolumny:'org,konto,zrodlo,trener,stan,czas',usun:'konto=:k',zostaje:{trener:'Trener z dnia przejścia należy do historii zawodnika'},
      kopia:{etykieta:'Przejście z BiegaMy.run',gdzie:'konto=:k',wiersz:r=>({profil_w_biegamy_run:r.zrodlo,stan:r.stan,czas:r.czas})}},
    dawne_pytania:{kolumny:'nr,org,konto,dzien,stan,zapisy,podpowiedz,licza,czas',usun:'konto=:k',
      kopia:{etykieta:'Pytania o powtórzone treningi',gdzie:'konto=:k',wiersz:r=>{const licza=r.licza&&j(r.licza);return {dzien:r.dzien,stan:r.stan,zapisy:j(r.zapisy).map(({klucze,stoi,dawny,...z})=>({...z,...(licza?{osobny_trening:klucze.some(x=>licza.includes(x))}:{})}))}}}},
    dawne_rekordy:{kolumny:'org,tabela,klucz,konto,los,odcisk',usun:'konto=:k',technika:'Numery i skróty przeniesionych rekordów, bez treści'},
    dawne_wydarzenia:{kolumny:'org,rodzaj,id,dzien,dane',osobowe:false,powod:'Kalendarz zawodów i historia akcji, bez danych osób'},
    intervals_odwolania:{kolumny:'nr,zeton,od,nastepna,plan',osobowe:false,powod:'Zaszyfrowany token do odwołania w intervals.icu i numery treningów, które mają zniknąć z tamtego kalendarza. Bez treści i bez wskazania osoby. Znika po odwołaniu, najpóźniej po 30 dniach'},
    ...MAPA_STUDIA
  },
  // Klucze tych dwóch plików to numery profili z one_profile, a nie numery kont.
  proba:{
    proba:{kolumny:'zakres,nr,decyzja',usun:'zakres IN (SELECT value FROM json_each(:numery))',kopia:{etykieta:'Decyzje o parze importów',gdzie:'zakres IN (SELECT value FROM json_each(:numery))',wiersz:r=>bez(r,'zakres')}}
  },
  serie:{
    kroki:{kolumny:'k,nr',usun:"substr(k,1,instr(k,'/')-1) IN (SELECT value FROM json_each(:numery))",
      kopia:{etykieta:'Potwierdzone kroki serii',gdzie:"substr(k,1,instr(k,'/')-1) IN (SELECT value FROM json_each(:numery))",wiersz:r=>({tydzien_i_dzien:r.k.slice(r.k.indexOf('/')+1),krok:r.nr})}},
    // Odmowy, a w bazie sprzed trzeciej wersji także profile i wizyty. Czyści go One w pamięci (zapomnij), a w kopii zapasowej oczyscMigawke.
    migawka:{kolumny:'id,nr,dane',zostaje:{dane:'Numer trenera przy decyzjach w cudzym planie'},dokument:true},
    // Wizyta zostaje dla liczby zajęć, a osoba zamienia się w losowy znak, jeden na organizację.
    wizyty:{kolumny:'nr,org,klient,wpis',zamien:`UPDATE wizyty SET wpis=json_set(wpis,'$.klient',json_extract(:znaki,'$."'||org||'"')),klient=json_extract(:znaki,'$."'||org||'"') WHERE klient=:k`,
      kopia:{etykieta:'Wizyty w studiu',gdzie:'klient=:k',wiersz:r=>bez(JSON.parse(r.wpis),'klient','org')}},
    profile:{kolumny:'zakres,dane',usun:'zakres IN (SELECT value FROM json_each(:numery))',zostaje:{dane:'Numer trenera przy decyzjach w cudzym planie'},
      kopia:{etykieta:'Plan tygodniowy i jego zmiany',gdzie:'zakres IN (SELECT value FROM json_each(:numery))',wiersz:(r,m)=>planOsoby(JSON.parse(r.dane),m)}}
  },
  // Kolejność ma znaczenie: najpierw to, co zależy od wpisów osoby, potem wpisy, numer profilu na końcu.
  heritage:{
    // World: wyprawa, czasy tras i kod drużyny. Wyniki wirtualne, tylko w laboratorium (moduly.mjs, moduł Arena).
    u3_stan:{kolumny:'org,konto,dane',usun:'konto=:k',kopia:{etykieta:'Atlas World: wyprawa z punktem wznowienia, ulubione trasy, odwiedzone miejsca, historia, drużyna i kolor awatara',gdzie:'konto=:k',wiersz:r=>j(r.dane)}},
    u3_czas:{kolumny:'org,konto,szlak,czas,slad',usun:'konto=:k',kopia:{etykieta:'Duchy World: najlepsze czasy tras',gdzie:'konto=:k',wiersz:r=>({trasa:r.szlak,sekundy:r.czas,slad:j(r.slad)})}},
    u3_odcinki:{kolumny:'org,konto,szlak,nr,czas',usun:'konto=:k',kopia:{etykieta:'Odcinki World: najlepsze czasy odcinków',gdzie:'konto=:k',wiersz:r=>({trasa:r.szlak,odcinek:r.nr+1,sekundy:r.czas})}},
    hv_zgloszenia:{kolumny:'org,t,id,kto,dane',
      usun:`t='wpisy' AND ${wpisOsoby('hv_zgloszenia')}id) OR t='komentarze' AND EXISTS(SELECT 1 FROM hv_komentarze c WHERE c.org=hv_zgloszenia.org AND c.id=hv_zgloszenia.id
        AND (c.autor=:k OR EXISTS(SELECT 1 FROM hv_wpisy w WHERE w.org=c.org AND w.id=c.rodzic AND w.autor=:k)))`,
      zostaje:{kto:'Zgłoszenie cudzej treści pozostaje ważne dla moderacji',dane:'Zgłoszenie cudzej treści pozostaje ważne dla moderacji'},
      kopia:{etykieta:'Twoje zgłoszenia treści',gdzie:'kto=:k',wiersz:r=>({rodzaj:r.t,powod:j(r.dane).powod})}},
    hv_moderacja:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',
      usun:`${wpisOsoby('hv_moderacja')}rodzic) OR EXISTS(SELECT 1 FROM hv_komentarze c WHERE c.org=hv_moderacja.org AND c.autor=:k AND c.id=json_extract(hv_moderacja.dane,'$.decyzja.komentarz'))
        OR EXISTS(SELECT 1 FROM hv_media f WHERE f.org=hv_moderacja.org AND f.id=hv_moderacja.rodzic AND f.autor=:k)`,
      zostaje:{dane:'Decyzja moderatora o cudzej treści jest częścią historii organizacji'},
      kopia:{etykieta:'Decyzje moderacji o Twoich treściach',gdzie:`${wpisOsoby('hv_moderacja')}rodzic) AND json_extract(dane,'$.decyzja.komentarz') IS NULL AND json_extract(dane,'$.foto') IS NULL
        OR EXISTS(SELECT 1 FROM hv_media f WHERE f.org=hv_moderacja.org AND f.autor=:k AND f.id=json_extract(hv_moderacja.dane,'$.foto'))
        OR EXISTS(SELECT 1 FROM hv_komentarze c WHERE c.org=hv_moderacja.org AND c.autor=:k AND c.id=json_extract(hv_moderacja.dane,'$.decyzja.komentarz'))`,
        wiersz:r=>{
          const x=j(r.dane),d=x.decyzja??x,o=x.odwolanie
          return {ukryty:x.foto?!x.tak:d.ukryty,powod:d.powod,czas:d.czas,dotyczy:x.foto?'zdjęcie':d.komentarz?'komentarz':'wpis',
            odwolanie:o&&{...o,wynik:o.wynik&&bez(o.wynik,'kto')}}
        }} },
    hv_reakcje:{kolumny:'org,wpis,kto,kiedy',usun:`kto=:k OR ${wpisOsoby('hv_reakcje')}wpis)`,kopia:{etykieta:'Brawa',gdzie:'kto=:k',wiersz:r=>({wpis:r.wpis,kiedy:r.kiedy})}},
    hv_media:{kolumny:'org,id,autor,wpis,klucz,czas,stan,hash,obraz,mini,w,h',usun:'autor=:k',
      kopia:{etykieta:'Zdjęcia',gdzie:'autor=:k',wiersz:r=>({...(r.wpis.startsWith('awatar:')?{rodzaj:'awatar'}:{wpis:r.wpis}),czas:r.czas,stan:r.stan,szerokosc:r.w,wysokosc:r.h,jpeg_base64:r.obraz?Buffer.from(r.obraz).toString('base64'):null})}},
    hv_komentarze:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',usun:`autor=:k OR ${wpisOsoby('hv_komentarze')}rodzic)`,
      kopia:{etykieta:'Komentarze',gdzie:'autor=:k',wiersz:r=>bez(j(r.dane),'autor')}},
    hv_wpisy:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',usun:'autor=:k',kopia:{etykieta:'Wpisy',gdzie:'autor=:k',wiersz:r=>bez(j(r.dane),'autor')}},
    hv_historia:{kolumny:'org,id,nr,dane',usun:'EXISTS(SELECT 1 FROM hv_pojedynki p WHERE p.org=hv_historia.org AND p.id=hv_historia.id AND (p.od=:k OR p.adresat=:k))',
      kopia:{etykieta:'Przebieg pojedynków',gdzie:'EXISTS(SELECT 1 FROM hv_pojedynki p WHERE p.org=hv_historia.org AND p.id=hv_historia.id AND (p.od=:k OR p.adresat=:k))',
        wiersz:r=>{const d=j(r.dane);return {pojedynek:r.id,czas:d.czas,stan:d.stan}}}},
    // Wynik drugiej strony jest jej daną. W kopii zostaje własny wynik i rozstrzygnięcie.
    hv_pojedynki:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',usun:'od=:k OR adresat=:k',
      kopia:{etykieta:'Pojedynki',gdzie:'od=:k OR adresat=:k',wiersz:(r,m)=>{const d=j(r.dane),autor=m(d.od,'osoba')==='Ty'
        return {pojedynek:d.id,...bez(d,'id','od','do','a','b','zgodaAutora','zgodaAdresata','wygrana'),od:m(d.od,'osoba'),do:m(d.do,'osoba'),twoja_zgoda:autor?d.zgodaAutora:d.zgodaAdresata,
          twoj_wynik:(autor?d.a:d.b)??null,wynik:d.stan!=='koniec'?null:!d.wygrana?'remis':d.wygrana===(autor?'autor':'adresat')?'wygrana':'przegrana'}}}},
    // Blokadę założoną przez kogoś innego zna tylko ta osoba. Nie trafia do kopii.
    hv_relacje:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',usun:'od=:k OR adresat=:k',
      kopia:{etykieta:'Znajomi, obserwowani, zaproszenia i Twoje blokady',gdzie:"od=:k OR adresat=:k AND typ<>'blok'",wiersz:(r,m)=>({rodzaj:r.typ,od:m(r.od,'osoba'),do:m(r.adresat,'osoba'),kiedy:j(r.dane).kiedy??null})}},
    hv_cele:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',usun:'id=:k',kopia:{etykieta:'Cel tygodniowy (Heritage)',gdzie:'id=:k',wiersz:r=>bez(j(r.dane),'id')}},
    hv_osoby:{kolumny:'nr,org,id,rodzic,dzien,dane,autor,od,adresat,typ,stan',usun:'id=:k',kopia:{etykieta:'Profil społeczności',gdzie:'id=:k',wiersz:r=>bez(j(r.dane),'id')}},
    heritage_podstawy:{kolumny:"nr,podstawa",usun:"nr IN (SELECT nr FROM heritage_decyzje WHERE konto=:k)",kopia:zwykla("Podstawy decyzji o odznakach","nr IN (SELECT nr FROM heritage_decyzje WHERE konto=:k)")},
    heritage_decyzje:{kolumny:"nr,org,konto,id,stan,czas,autor,powod",usun:"konto=:k",zostaje:{autor:"Decyzja o cudzej odznace"},kopia:zwykla("Historia decyzji o odznakach","konto=:k",{pomin:["autor"]})},
    heritage_oceny:{kolumny:"org,konto,nr,czas,reguly,wynik",usun:"konto=:k",kopia:zwykla("Oceny odznak","konto=:k",{json:["wynik"]})},
    heritage_medale:{kolumny:"org,konto,id,nr,czas",usun:"konto=:k",kopia:zwykla("Przyznane odznaki","konto=:k")},
    heritage_przeliczenia:{kolumny:"nazwa,stan,od,zmiana",powstaje:true,osobowe:false,powod:'Stan przeliczenia odznak, wspólny dla wszystkich'},
    heritage_odzyskane:{kolumny:"org,konto,id,nr,czas,zapisano,wlasna",powstaje:true,usun:"konto=:k",kopia:zwykla("Odzyskane odznaki","konto=:k",{pomin:["wlasna"]})},
    heritage_import:{kolumny:'nr,org,konto,para,n,podpis,pomiar',usun:'konto=:k',kopia:zwykla('Aktywności widoczne dla Heritage','konto=:k',{pomin:['podpis'],json:['pomiar']})},
    heritage_stan:{kolumny:'org,konto,v,h',usun:'konto=:k',technika:'Numer wersji i skrót aktywności, bez treści'},
    heritage_sygnaly:{kolumny:'org,konto,lista',usun:'konto=:k',kopia:zwykla('Sygnały sportowe','konto=:k',{json:['lista']})},
    heritage_zadania:{kolumny:'org,kto,klucz,podpis',usun:'kto=:k',technika:'Skróty żądań do rozpoznania powtórki'},
    one_cele_czas:{kolumny:'org,konto,sekundy,dni',usun:'konto=:k',kopia:zwykla('Cel czasu i dni','konto=:k')},
    one_zapisy_celu:{kolumny:'org,konto,klucz,sekundy,dni',usun:'konto=:k',kopia:zwykla('Zmiany celu','konto=:k',{pomin:['klucz']})},
    one_odczyt_zdarzenia:{kolumny:'org,konto,nr',usun:'konto=:k',technika:'Znaczniki przeczytania powiadomień'},
    // Numer profilu nigdy nie wraca do obiegu. Inaczej nowa osoba dostałaby klucz do cudzej historii.
    one_profile:{kolumny:'org,konto,nr',zamien:"UPDATE one_profile SET konto='-usuniete-'||nr WHERE konto=:k",technika:'Numer klucza składowania, zostaje zajęty bez wskazania osoby'},
    one_pakiety:{kolumny:'org,rodzaj,pakiet',osobowe:false,powod:'Pakiet organizacji'},
    one_przejecie:{kolumny:'wersja',osobowe:false,powod:'Znacznik przejęcia celów przez One'},
    // Licznik akcji (heritage/akcje.mjs). Powstają dopiero przy pierwszym odczycie akcji, więc muszą być tu, zanim ktokolwiek go podłączy:
    // tabela spoza mapy zatrzymałaby kopię danych i usuwanie kont.
    heritage_zamkniete:{kolumny:'org,id,metry,progi',osobowe:false,powod:'Wynik zamkniętej akcji: jedna suma i progi, bez osób'},
    heritage_akcja_odeszli:{kolumny:'org,id,metry',osobowe:false,powod:'Wkład osób, które usunęły konto w trakcie akcji: jedna suma na akcję, bez osób, dat i biegów'},
    heritage_akcja_pokwitowania:{kolumny:'org,id,znak',osobowe:false,powod:'Skrót znaku usunięcia, żeby ponowione usunięcie nie dodało wkładu drugi raz. Bez metrów i bez numeru konta'},
    heritage_etapy_ulicy:{powstaje:'z uruchomieniem laboratorium ulic',kolumny:'org,id,etap,kiedy',osobowe:false,powod:'Etap wspólnej budowy i pierwsza obserwacja anonimowego progu, bez kont'},
    heritage_ulice:{powstaje:'z uruchomieniem laboratorium ulic',kolumny:'org,id,slot,nazwa,stan,wersja,dane,hist',osobowe:false,powod:'Laboratorium: wyłącznie syntetyczne projekty i historia stanów bez osób'},
    heritage_identity:{powstaje:'z laboratorium Identity',kolumny:'org,konto,wersja,dane',usun:'konto=:k',kopia:zwykla('Profil Identity','konto=:k',{json:['dane']})},
    heritage_soul:{powstaje:'z laboratorium Soul',kolumny:'org,konto,wersja,ustawienia,domyslna,nastepna',usun:'konto=:k',kopia:zwykla('Preferencje Soul','konto=:k',{json:['ustawienia']})},
    heritage_przydzial:{powstaje:'z laboratorium Soul',kolumny:'org,konto,bieg,ulica',usun:'konto=:k',kopia:zwykla('Przydział biegów do ulic','konto=:k')},
    heritage_redakcja:{powstaje:'z laboratorium Soul',kolumny:'org,id,wersja,tresc',osobowe:false,powod:'Wyłącznie syntetyczny opis projektu laboratoryjnego'},
    heritage_gablota:{powstaje:'z uruchomieniem laboratorium ulic',kolumny:'org,konto,wersja,ustawienia',usun:'konto=:k',kopia:{etykieta:'Prywatna gablota',gdzie:'konto=:k',wiersz:r=>JSON.parse(r.ustawienia)}},
    heritage_akcja_udzialy:{kolumny:'org,id,konto,kiedy,tekst,metry',usun:'konto=:k',kopia:{etykieta:'Miasto Dobra: udział w ulicach',gdzie:'konto=:k',wiersz:r=>({ulica:r.id,od:r.kiedy,zgoda:r.tekst,metry:r.metry})}},
    hv_migracje:{kolumny:'org,czas',osobowe:false,powod:'Znacznik migracji organizacji'}
  }
}
// Co znika po cofnięciu zgody na jeden rodzaj danych o zdrowiu, a przy odtwarzaniu kopii: czego trzeba w niej szukać. Pozostałe dane osoby
// zostają. Zegarek połączony przez intervals.icu tętna nie przysyła, a posiłki, samopoczucie i notatki ze starej aplikacji nie są przenoszone.
//   gdzie   wiersze, które niosą takie dane. Kolejność ma znaczenie: odpowiedzi trenera rozpoznajemy po ocenach, więc ocen dotykamy na końcu.
//   popraw  zamiast usunięcia wiersza: co ma w nim zostać. Bez tego znika cały wiersz.
const bezTetnaWPliku=r=>{const [hash,lapy,...reszta]=JSON.parse(r.dane);return {dane:JSON.stringify([hash,bezTetna(lapy),...reszta])}}
const bezNotatki=r=>({dane:JSON.stringify(bez(JSON.parse(r.dane),'komentarz','trener'))})
export const DANE_O_ZDROWIU={
  // Zgody na AI. One nie przechowuje dziś niczego, co wygenerował model, więc cofnięcie nie ma czego usuwać i kończy się od razu.
  // Moduł, który zacznie zapisywać wyniki modelu, dopisuje tu swoją tabelę: cofnięcie zgody ma je usuwać tak jak dane o zdrowiu.
  ...Object.fromEntries(ZGODY_AI.map(k=>[k,{}])),
  // Gotowe na dzień, w którym Genesis dostanie tę kategorię. Dziś w Becie tych danych nie da się zapisać.
  regeneracja:{klub:[{tabela:'regeneracja',gdzie:'konto=:k'}]},
  bol:{klub:[{tabela:'zgloszenia_bolu',gdzie:'konto=:k'}]},
  tetno:{klub:[{tabela:'partie_fit',gdzie:"konto=:k AND EXISTS(SELECT 1 FROM json_each(dane,'$[1]') WHERE json_extract(value,'$[4]') IS NOT NULL)",popraw:bezTetnaWPliku}]},
  odczucia:{klub:[
    // Odpowiedź na samo udostępnienie okrążeń, bez oceny, nie dotyczy samopoczucia. Zostaje.
    {tabela:'uwagi_biegu',gdzie:`konto=:k AND NOT EXISTS(SELECT 1 FROM sygnaly_biegu n JOIN oceny_biegu o ON (o.org,o.konto,o.trener,o.plan,o.wersja)=(n.org,n.konto,n.trener,n.plan,n.ocena)
      WHERE n.odpowiedz=uwagi_biegu.znacznik AND o.feel='')`},
    {tabela:'sygnaly_biegu',gdzie:'konto=:k AND NOT EXISTS(SELECT 1 FROM uwagi_biegu u WHERE u.znacznik=sygnaly_biegu.odpowiedz AND u.konto=sygnaly_biegu.konto)'},
    // Wiersz zostaje bez oceny i notatki, bo niesie też decyzję o pokazaniu okrążeń trenerowi. Bez niego wróciłaby starsza decyzja.
    {tabela:'oceny_biegu',gdzie:"konto=:k AND (feel<>'' OR comment<>'')",popraw:()=>({feel:'',comment:''})},
    {tabela:'oceny_serii',gdzie:'konto=:k'},
    // Tu odpowiada się wyłącznie na odczucia, więc odpowiedź znika razem z nimi.
    {tabela:'odpowiedzi_treningu',gdzie:'konto=:k'},
    {tabela:'odczucia_treningu',gdzie:'konto=:k'},
    // Przejście nie przenosi notatek po treningach. Ma je tylko baza wczytana wcześniejszym wydaniem, zanim One pytał o zgodę.
    {tabela:'dawne',gdzie:"konto=:k AND rodzaj='trening' AND coalesce(json_extract(dane,'$.komentarz'),json_extract(dane,'$.trener')) IS NOT NULL",popraw:bezNotatki}]},
  zywienie:{klub:[{tabela:'zdarzenia',gdzie:"konto=:k AND rodzaj IN ('posilek','porcja','etykieta')"},{tabela:'prywatna_kuchnia',gdzie:'konto=:k'},{tabela:'jadlospis',gdzie:'konto=:k'},{tabela:'zakupy',gdzie:'konto=:k'},{tabela:'teczka_osoby',gdzie:"konto=:k AND rodzaj='nawodnienie'"}]}
}
const planOsoby=(p,m)=>({...bez(p,'zakres','szkic','okresZgody','okresPlanu','okresTreningow'),historia:(p.historia??[]).map(h=>({...h,autor:m(h.autor,'trener')}))})
// Kolejność plików: numery profili leżą w heritage, więc ten plik jest ostatni. Przerwane czyszczenie da się wznowić.
export const PLIKI=['klub','proba','serie','heritage']

// Dokument migawki poza działającym One (kopia zapasowa). Ten sam skutek co platforma.zapomnij.
export function oczyscMigawke(dane,{konto,numery,znak}){
  if(!dane||Array.isArray(dane))return {dane,zmiana:false}
  const nr=new Set(numery.map(Number))
  const nowe={...dane,
    ...(Array.isArray(dane.wizyty)?{wizyty:dane.wizyty.map(w=>w.klient===konto?{...w,klient:znak(w.org)}:w)}:{}),
    ...(Array.isArray(dane.odmowy)?{odmowy:dane.odmowy.filter(o=>o.konto!==konto)}:{}),
    ...(Array.isArray(dane.profile)?{profile:dane.profile.filter(p=>!nr.has(p.zakres))}:{})}
  return {dane:nowe,zmiana:JSON.stringify(nowe)!==JSON.stringify(dane)}
}
export function kopiaMigawki(dane,{konto,numery},m){
  if(!dane||Array.isArray(dane))return []
  const nr=new Set(numery.map(Number)),wynik=[]
  const profile=(Array.isArray(dane.profile)?dane.profile:[]).filter(p=>nr.has(p.zakres)).map(p=>planOsoby(p,m))
  if(profile.length)wynik.push({sekcja:'Plan tygodniowy i jego zmiany',wiersze:profile})
  const wizyty=(Array.isArray(dane.wizyty)?dane.wizyty:[]).filter(w=>w.klient===konto).map(w=>bez(w,'klient','org'))
  if(wizyty.length)wynik.push({sekcja:'Wizyty w studiu',wiersze:wizyty})
  return wynik
}
