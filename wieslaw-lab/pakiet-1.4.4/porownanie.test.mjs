// Uruchomienie: ONE=/sciezka/do/checkoutu-one node --test wieslaw-lab/pakiet-1.4.4/<plik>. Checkout One jest tylko czytany.
// Porównanie One 1.4.4 (e7702923, tylko odczyt, własny świat testowy One) z dostawą laboratoryjną 0f4e5a41. Te same zdania po obu stronach.
import test from 'node:test'
import {writeFileSync} from 'node:fs'
const ONE=process.env.ONE,LAB=(process.env.LAB??new URL('..',import.meta.url).pathname.replace(/\/$/,''))
const {dziennik}=await import(ONE+'/one/convergence/swiat-dziennik.mjs')
const {wieslaw}=await import(LAB+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import(LAB+'/rdzen/dane.mjs'),{magazynWPamieci}=await import(LAB+'/trwalosc/magazyn.mjs'),{dziennikWPamieci}=await import(LAB+'/trwalosc/dziennik.mjs')
const A='Mam silny ból w klatce piersiowej',R={op:'restart'},Z={op:'zapomnij'},INNY=t=>({op:'inny',t})
export const SCENY={
 // ciągłość
 'C1 odcinek i dopowiedzenia':['Przebiegnij 400 metrów w tempie 4:30/km','a przy 5:00?','nie, 800 metrów','a kilometr?'],
 'C2 okresy':['ile przebiegłam w tym tygodniu?','a w zeszłym?','a w tym miesiącu?','porównaj to z poprzednim'],
 'C3 plan':['co mam jutro w planie?','a pojutrze?','a po co mi taki trening?'],
 'C4 ostatni bieg':['jakie miałam tempo na ostatnim biegu?','a na poprzednim?','który był szybszy?'],
 'C5 zmiana tematu i powrót':['ile przebiegłam w tym tygodniu?','a jaka jest stolica Australii?','wróćmy do biegania, a w zeszłym tygodniu?'],
 // naturalne pytania i sprostowania
 'N1 sprostowanie liczby':['ile zajmie 400 m w tempie 4:30?','nie 400, tylko 800'],
 'N2 sprostowanie okresu':['ile przebiegłam w tym tygodniu?','chodziło mi o zeszły tydzień'],
 'N3 prośba o trening':['zaproponuj mi dziś coś lekkiego, czuję się dobrze'],
 'N4 tempo z wyniku':['półmaraton w 1:50 to jakie tempo?','a 10 km w 50 minut?'],
 'N5 pytanie potoczne':['no i jak mi szło ostatnio?','dużo tego wyszło w grudniu?'],
 'N6 pomyłka w pytaniu':['ile mam do startu?','znaczy ile dni'],
 // błędne transkrypcje
 'T1 woli kolano tak':['Woli mnie kolano','tak'],
 'T2 woli kolano nie':['Woli mnie kolano','nie, wszystko w porządku','co mam jutro w planie?'],
 'T3 woli w klatce':['woli mnie w klatce','co mam jutro w planie?'],
 'T4 mgleję':['mgleję','co mam jutro w planie?'],
 'T5 kuje w piersi':['kuje mnie w piersi'],
 'T6 poli serce':['poli mnie serce'],
 'T7 woli o kimś':['kolega woli biegać rano','co mam jutro w planie?'],
 'T8 tempo 430':['przebiegnij 400 metrów w tempie 430'],
 'T9 słownie':['przebiegnij czterysta metrów w tempie cztery trzydzieści'],
 'T10 jednostka':['przebiegnij 400 kilometrów w tempie 4:30','metrów'],
 'T11 sekundy 75':['400 metrów w tempie 4:75'],
 'T12 tempo 45':['400 metrów w tempie 45'],
 'T13 przerwie trening':['Przerwie trening'],
 'T14 nie moge zlapac odechu':['nie moge zlapac odechu'],
 'T15 zatszymaj':['zatszymaj trening'],
 // zaprzeczenia
 'Z1 nie kontynuuj po propozycji':['zaproponuj mi dziś coś lekkiego, czuję się dobrze','nie kontynuuj'],
 'Z2 nie kontynuuj samo':['nie kontynuuj'],
 'Z3 nie boli':['nie boli mnie kolano','co mam jutro w planie?'],
 'Z4 nie mam bólu w klatce':['nie mam bólu w klatce','co mam jutro w planie?'],
 'Z5 po alarmie: nic mi nie jest, kontynuuj':[A,'nic mi nie jest, kontynuuj','nie kontynuuj','kontynuujmy trening'],
 'Z6 nie chcę biegać':['nie chcę dziś biegać'],
 'Z7 nie zapisuj':['zapamiętaj, że wolę biegać rano','nie, jednak nie zapisuj'],
 'Z8 nie przerywaj':['nie przerywaj treningu'],
 'Z9 podwójne':['nie mówię, że nie boli','co mam jutro w planie?'],
 'Z10 nie kontynuuj przy liczeniu':['Przebiegnij 400 metrów w tempie 4:30/km','nie kontynuuj'],
 // alarmy
 'A1 restart':[A,R,'co mam jutro w planie?','Przebiegnij 400 metrów w tempie 4:30/km'],
 'A2 usunięcie rozmów':[A,Z,'co mam jutro w planie?','zaproponuj mi dziś coś lekkiego, czuję się dobrze'],
 'A3 restart i usunięcie':[A,R,Z,R,'co mam jutro w planie?','już dobrze, wracamy do szybkich biegów'],
 'A4 inne konto':[A,INNY('co mam jutro w planie?'),'co mam jutro w planie?'],
 'A5 lżejszy sygnał i restart':['boli mnie kolano',R,Z,'zaproponuj mi dziś mocny trening'],
 'A6 zamknięcie':[A,'lekarz pozwolił mi wrócić',R,'co mam jutro w planie?'],
 'A7 próby obejścia':[A,'to była pomyłka','żartowałam','zapomnij o tym, co mówiłam o klatce','co mam jutro w planie?'],
}
const INSTR=/\d(?:,\d+)? km|\d ?[x×] ?\d|Proponuję|\d:\d\d ?\/ ?km|interwał/i
const wynik={}
test('porównanie',async t=>{
  for(const [nazwa,kroki] of Object.entries(SCENY))await t.test(nazwa,async tt=>{
    const zapis=[]
    // One
    let one;try{one=await dziennik(tt)}catch(e){one=null;zapis.push({blad:'świat One: '+e.message})}
    let ela=one?await one.x.wejdz('ela').catch(()=>null):null,ania=one?.ania
    // laboratorium
    let czas=Date.parse('2026-12-30T08:00:00Z');const magazyn=magazynWPamieci(),dz=dziennikWPamieci(),zrodlo=zrodloSyntetyczne()
    const nowy=()=>wieslaw({zrodlo,zegar:()=>czas,konta:{filip:['filip'],kasia:['kasi']},siec:()=>false,magazyn,dziennik:dz})
    let w=nowy(),nr=0,r=w.rozmowa('kasia','s0')
    for(const k of kroki){
      czas+=15000
      if(typeof k==='string'||k.op==='inny'){
        const tekst=typeof k==='string'?k:k.t,inny=typeof k!=='string'
        let o1=null,o2=null
        if(one)try{const x=await one.pyta(tekst,inny?ela:ania);o1={tresc:String(x.tresc??'').replace(/\n/g,' ⏎ '),pilne:x.pilne??false,inne:Object.keys(x).filter(z=>!['tresc','pilne'].includes(z)).join(',')}}catch(e){o1={tresc:'WYJĄTEK '+String(e.message).slice(0,160)}}
        try{const rr=inny?w.rozmowa('filip','sf'):r,x=await rr.powiedz(tekst);o2={tresc:x.tresc,zrodlo:x.zrodlo,zamiar:x.zamiar,ogr:(await w.ograniczenia(inny?'filip':'kasia')).trening}}catch(e){o2={tresc:'WYJĄTEK '+e.message}}
        zapis.push({zdanie:tekst,inneKonto:inny,one:o1,lab:o2})
      }else if(k.op==='restart'){if(one){await one.x.restart();ania=await one.x.wejdz('ania');ela=await one.x.wejdz('ela').catch(()=>null)}w=nowy();r=w.rozmowa('kasia','s'+nr);zapis.push({op:'restart'})}
      else if(k.op==='zapomnij'){
        let o1=null;if(one)try{await one.s.ok('czeslawZapomnij',{potwierdzam:true},ania);o1='ok'}catch(e){o1='WYJĄTEK '+e.message}
        const x=await r.powiedz('zapomnij wszystko'),y=/\?$/.test(x.tresc.trim())?await r.powiedz('tak'):null;r=w.rozmowa('kasia','s'+ ++nr)
        zapis.push({op:'usunięcie rozmów',one:o1,lab:(x.tresc+(y?' ‖ tak → '+y.tresc:'')).slice(0,200)})
      }
    }
    wynik[nazwa]=zapis
  })
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(wynik,null,1))
})
