// Osobowości Czesława. To nie są osobne boty: jeden silnik, te same dane i te same uprawnienia, inny głos i inny zestaw narzędzi.
// role: kto może rozmawiać z tą osobowością (rola z sesji, nigdy z żądania). narzedzia: odczyty, z których składa kontekst.
// cel: cel bramy AI, przez który osobowość może zapytać model, albo null, gdy odpowiada wyłącznie lokalnie.
// pamiec: czy rozmowa jest zapisywana. Zapisujemy tylko tam, gdzie rozmowa dotyczy wyłącznie osoby, która rozmawia: rozmowa trenera
// o podopiecznych niosłaby ich dane poza ich zgody i poza usunięcie ich kont.
export const OSOBOWOSCI=Object.freeze({
  'asystent':Object.freeze({nazwa:'Asystent zawodnika',role:['zawodnik'],narzedzia:['plan-tygodnia','ostatnie-treningi','starty','rekordy','cel-tygodnia'],
    // analiza: odczyty inteligencji sportowej. Silnik sięga po nie dopiero wtedy, gdy pytanie ich wymaga.
    analiza:['forma','okres','odcinki','odcinki-tetno','regeneracja','zywienie','rok'],cel:'czeslaw',pamiec:true,
    brak:'Tego nie wiem z danych, które mam.'}),
  'trener':Object.freeze({nazwa:'Trener',role:['trener'],narzedzia:['zespol','poranny-przeglad','zalegle-odpowiedzi'],cel:null,pamiec:false,
    brak:'Tego nie ma w danych, do których masz dziś dostęp.'}),
  'recepcjonista':Object.freeze({nazwa:'Recepcjonista',role:['wlasciciel','pracownik'],narzedzia:['grafik','stanowiska','urzadzenia'],cel:'asystent-studia',pamiec:false,
    brak:'Tego nie widzę w grafiku ani na liście urządzeń.'}),
  'podcast':Object.freeze({nazwa:'Prowadzący podcast',role:['zawodnik'],narzedzia:['ostatnie-treningi','starty'],cel:null,pamiec:false,
    brak:'Na ten odcinek nie mam jeszcze materiału z Twojego dziennika.'}),
  'komentator':Object.freeze({nazwa:'Komentator World',role:['zawodnik'],narzedzia:[],cel:null,pamiec:false,
    brak:'Komentuję tylko to, co dzieje się na trasie.'})
})
