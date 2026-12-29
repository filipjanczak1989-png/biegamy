// Osobowości Wiesława. To nie są osobne boty: jeden silnik, te same dane i te same uprawnienia, inny głos i inny zestaw narzędzi.
// role: kto może rozmawiać z tą osobowością (rola z sesji, nigdy z żądania). narzedzia: odczyty, z których składa kontekst.
// cel: cel bramy AI, przez który osobowość może zapytać model, albo null, gdy odpowiada wyłącznie lokalnie.
// dzialania: czy z rozmowy mogą powstawać propozycje zmian (zawsze do zatwierdzenia przez człowieka).
// pamiec: czy rozmowa jest zapisywana. Zapisujemy tylko tam, gdzie rozmowa dotyczy wyłącznie osoby, która rozmawia: rozmowa trenera
// o podopiecznych niosłaby ich dane poza ich zgody i poza usunięcie ich kont.
import {NIE_WIEM} from './glos.mjs'

export const OSOBOWOSCI=Object.freeze({
  'asystent':Object.freeze({nazwa:'Asystent zawodnika',role:['zawodnik'],narzedzia:['plan-tygodnia','ostatnie-treningi','starty','rekordy','cel-tygodnia','moj-kalendarz'],studio:true,
    // analiza: odczyty inteligencji sportowej. Silnik sięga po nie dopiero wtedy, gdy pytanie ich wymaga.
    analiza:['moj-profil','forma','okres','zakres','odcinki','odcinki-tetno','regeneracja','zywienie','rok','plan-dalej','plan-wstecz','rekordy-historia','trendy','rekordy-pelne','jednostka',
      'sprzet','przerwy','plany-startow','silownia','jadlospis','nawodnienie','world','wiadomosci','wglad','dziennik-dalej','odczucia','proba-zmiany'],dzialania:true,cel:'czeslaw',pamiec:true,
    brak:NIE_WIEM.asystent}),
  // zawodnik: odczyty, po które trener sięga w rozmowie o jednym podopiecznym. pamiec 'ogolna': zostaje tylko rozmowa, w której nie pada
  // żaden zawodnik. Rozmowa o konkretnej osobie nie jest zapisywana, więc cofnięcie zgody nie zostawia po sobie niczego do odcięcia.
  'trener':Object.freeze({nazwa:'Trener',role:['trener'],narzedzia:['zespol','poranny-przeglad','zalegle-odpowiedzi'],studio:true,
    // zespol: odczyty o całym zespole, tylko na wyraźne pytanie. Wynik ma najwyżej tyle osób, ile trener widzi w zespole.
    zespol:['zespol-okres','moj-kalendarz'],
    zawodnik:['jednostka','trendy','rekordy-pelne','plan-tygodnia','plan-dalej','plan-wstecz','ostatnie-treningi','starty','rekordy','forma','okres','zakres','odcinki','rok','rekordy-historia','sprzet','przerwy','plany-startow','silownia','dziennik-dalej','proba-zmiany'],dzialania:true,cel:null,pamiec:'ogolna',
    brak:NIE_WIEM.trener}),
  'recepcjonista':Object.freeze({nazwa:'Recepcjonista',role:['wlasciciel','pracownik'],narzedzia:['grafik','stanowiska','urzadzenia'],studio:true,dzialania:true,cel:'asystent-studia',pamiec:false,
    brak:NIE_WIEM.recepcjonista}),
  'podcast':Object.freeze({nazwa:'Prowadzący podcast',role:['zawodnik'],narzedzia:['ostatnie-treningi','starty'],cel:null,pamiec:false,
    brak:'Na ten odcinek nie mam jeszcze materiału z Twojego dziennika.'}),
  'komentator':Object.freeze({nazwa:'Komentator World',role:['zawodnik'],narzedzia:[],cel:null,pamiec:false,
    brak:'Komentuję tylko to, co dzieje się na trasie.'})
})
