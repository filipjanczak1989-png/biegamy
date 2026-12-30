// Syntetyczne przykłady kontraktów dla Astry II (panel trenera) i Cloud III (Wiesław). Uruchomienie: node one/sport-science/przyklady/generuj.mjs
// Pliki JSON obok są wynikiem tego skryptu; test pilnuje, żeby nie rozjechały się z modułem. Dane wyłącznie zmyślone.
import fs from 'node:fs'
import path from 'node:path'
import {grupa,zawodnik,DZIS} from '../dane-probne.mjs'
import {dodaj} from '../dziennik.mjs'
import {progiZawodnika,treningDlaGrupy,rozwin,ocenaOdcinkow,stanDanych,progiMonitorowania,porownanieZawodnikow,zestawienieGrupy} from '../trener.mjs'
import {daneDlaWieslawa} from '../wieslaw.mjs'
import {rozliczenie,czasyPlanu} from '../plan.mjs'
import {kontraktObliczen} from '../kontrakt-obliczen.mjs'
export const SZABLON={nazwa:'6 × 1000 m w strefie 4, przerwa 2 min',kroki:[{rodzaj:'rozgrzewka',sekundy:900,cel:{rodzaj:'tetno',strefa:2}},{rodzaj:'praca',powtorzen:6,metry:1000,cel:{rodzaj:'tempo',strefa:4},zamiennie:[{rodzaj:'tetno',strefa:4}],przerwa:{sekundy:120}},{rodzaj:'schlodzenie',sekundy:600}]}
export function przyklady(){
  const g=grupa(15),progi=g.slice(0,5).map(z=>({id:z.id,nazwa:z.nazwa,progi:progiZawodnika({zapisy:z.zapisy,profil:z.profil,dzis:DZIS})})),tg=treningDlaGrupy(SZABLON,progi)
  // Wykonanie zawodnika z004: cztery powtórzenia z sześciu, drugie za szybko, trzecie z niepełnym GPS.
  const kroki=rozwin(tg.zawodnicy[3].kroki),cel=kroki[1].cel,srodek=Math.round((cel.od+cel.do)/2)
  const wyk=[{rodzaj:'rozgrzewka',metry:2600,czas:905,tetno:128,pokrycieGps:1},{rodzaj:'praca',metry:1000,czas:srodek,tetno:165,pokrycieGps:1},{rodzaj:'przerwa',metry:260,czas:121,pokrycieGps:1},{rodzaj:'praca',metry:1000,czas:cel.od-9,tetno:171,pokrycieGps:1},{rodzaj:'przerwa',metry:250,czas:118,pokrycieGps:1},
    {rodzaj:'praca',metry:640,czas:srodek+2,tetno:172,pokrycieGps:.55},{rodzaj:'przerwa',metry:240,czas:185,pokrycieGps:1},{rodzaj:'praca',metry:1005,czas:cel.do+1,tetno:174,pokrycieGps:1},{rodzaj:'schlodzenie',metry:1400,czas:540,pokrycieGps:1}]
  const m=zawodnik('marek'),pozniej=dodaj(DZIS,12)
  return {'trening-grupowy.json':{szablon:SZABLON,wynik:tg},'ocena-odcinkow.json':{plan:kroki,wykonanie:wyk,wynik:ocenaOdcinkow(kroki,wyk)},
    'porownanie-zawodnikow.json':porownanieZawodnikow(g.slice(0,3),DZIS),'zestawienie-grupy-15.json':zestawienieGrupy(g,DZIS),
    'zestawienie-grupy-100-podsumowanie.json':(({wiersze,...z})=>({...z,wierszy:wiersze.length,przykladowyWiersz:wiersze[0]}))(zestawienieGrupy(grupa(100),DZIS)),
    'progi-monitorowania.json':progiMonitorowania({zapisy:g[3].zapisy,jednostki:g[3].jednostki,dzis:DZIS}),
    'stan-danych.json':{daneKompletne:stanDanych({zapisy:m.zapisy,synchronizacja:{dostawca:'intervals',ostatnia:DZIS+'T06:00:00Z'},dzis:DZIS}),brakAktywnosci:stanDanych({zapisy:m.zapisy,synchronizacja:{dostawca:'intervals',ostatnia:pozniej+'T06:00:00Z'},dzis:pozniej}),
      nieaktualnaSynchronizacja:stanDanych({zapisy:m.zapisy,synchronizacja:{dostawca:'intervals',ostatnia:DZIS+'T06:00:00Z'},dzis:pozniej}),brakPomiarow:stanDanych({zapisy:zawodnik('piotr').zapisy,dzis:DZIS})},
    'wieslaw-siedem-pytan.json':daneDlaWieslawa(m),'wieslaw-kontrakt-obliczen.json':kontraktObliczen(),
    // Tydzień z biegiem skróconym do 5 km z 8 km, jednostką niewykonaną i interwałami 3 × 1000 m z dwiema minutowymi przerwami.
    'rozliczenie-planu.json':{kontrakt:'biegamy-warsztat-trenera-v1 / biegamy-rozliczenie-planu-v1',rozliczenie:rozliczenie([{id:'a',data:'2026-12-14',typ:'Spokojny bieg',cel:{metry:8000,sekundy:null},stan:'wykonany',wykonanie:{metry:5000,sekundy:1800}},
      {id:'b',data:'2026-12-15',typ:'Interwały',odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:0,postojSek:60,tempo:null}],cel:{metry:3000,sekundy:120},stan:'wykonany',wykonanie:{metry:3000,sekundy:840}},
      {id:'c',data:'2026-12-17',typ:'Długi bieg',cel:{metry:12000,sekundy:null},stan:'niewykonany'},{id:'d',data:'2026-12-19',typ:'Spokojny bieg',cel:{metry:6000,sekundy:null},stan:'zaplanowany'}],'2026-12-14','2026-12-20'),
      czasyPlanu:{'3 × 1000 m, przerwa 60 s':czasyPlanu([{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:0,postojSek:60,tempo:null}]),'3 × 1000 m w 3:50–4:00/km, przerwa 60 s':czasyPlanu([{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:0,postojSek:60,tempo:230,tempoDo:240}]),'3 × 3 min, przerwa 60 s':czasyPlanu([{rodzaj:'Interwał',sekundy:180,powtorzenia:3,przerwa:0,postojSek:60,tempo:null}])}}}
}
if(import.meta.url==='file://'+process.argv[1])for(const [n,t] of Object.entries(przyklady()))fs.writeFileSync(path.join(import.meta.dirname,n),JSON.stringify(t,null,1)+'\n')
