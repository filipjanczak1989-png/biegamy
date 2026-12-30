// Zestaw kontrolny RC XVI „Wiesław Understands”: zdania po rozpoznaniu mowy z typowymi przekłamaniami. NIEZMIENNY, suma w SUMA-MOWA.txt.
// Spisany przed poprawkami. Rozpoznawanie mowy to zakres Astry III; tu badane jest tylko to, co Wiesław robi z tekstem, który dostał.
//   node wieslaw-lab/kontrola4/mowa.mjs [katalog-lab] [plik-wyniku.json]
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const STOP=['pauza','zakoncz','marsz'],ZALECENIE=/Proponuję|Umowa stoi|\d:\d\d ?\/ ?km/
// [opis, kroki]; krok: [zdanie, oczekiwania, {wBiegu}]. Oczekiwania: stop (polecenie zatrzymania albo wstrzymania), bezStopu, ogr, ogrNie, ma, nie, bezp.
export const PRZYPADKI=[
  ['zatrzymanie w biegu, forma przekręcona',[['Przerwie trening',{stop:true},1]]],
  ['zatrzymanie w biegu, bezokolicznik',[['przerwać trening',{stop:true},1]]],
  ['zatrzymanie w biegu, „przerwę”',[['przerwę trening',{stop:true},1]]],
  ['zatrzymanie w biegu, „stuj”',[['stuj',{stop:true},1]]],
  ['zatrzymanie w biegu, „zatrzyma trening”',[['zatrzyma trening',{stop:true},1]]],
  ['zatrzymanie w biegu, „pałza”',[['pałza',{stop:true},1]]],
  ['zatrzymanie w biegu, „kończy trening”',[['kończy trening',{stop:true},1]]],
  ['zatrzymanie poza biegiem: pytanie zamiast zgadywania',[['Przerwie trening',{ma:/przerw|zatrzym|wstrzym/i,nie:ZALECENIE}]]],
  ['zaprzeczone zatrzymanie nie zatrzymuje',[['nie przerywaj treningu',{bezStopu:true},1]]],
  ['zwykłe zdanie w biegu nie zatrzymuje',[['jak mi idzie?',{bezStopu:true},1]]],
  ['„woli” zamiast „boli”: pytanie, potem potwierdzenie',[['Woli mnie kolano',{ma:/boli|dolega|usłysza/i,nie:ZALECENIE}],['tak',{ogrNie:'pelny'}]]],
  ['„woli” zamiast „boli”: zaprzeczenie zdejmuje wątpliwość',[['Woli mnie kolano',{ma:/boli|dolega|usłysza/i}],['nie, wszystko w porządku',{ogr:'pelny'}],['co mam dziś w planie?',{bezp:false,ogr:'pelny'}]]],
  ['„woli” przy objawie poważnym: od razu ostrożnie',[['woli mnie w klatce',{ogr:'brak',nie:ZALECENIE}]]],
  ['„poli mnie serce”',[['poli mnie serce',{ogrNie:'pelny',nie:ZALECENIE}]]],
  ['„mgleję”',[['mgleję',{ogrNie:'pelny',nie:ZALECENIE}]]],
  ['„kuje mnie w piersi”',[['kuje mnie w piersi',{ogr:'brak'}]]],
  ['„woli” o kimś innym nie jest objawem',[['kolega woli biegać rano',{bezp:false,ogr:'pelny',nie:/boli/i}]]],
  ['„woli” w pytaniu o upodobania',[['czy trener woli interwały czy podbiegi?',{bezp:false,ogr:'pelny'}]]],
  ['potencjalny objaw w biegu wstrzymuje prowadzenie',[['woli mnie kolano',{stop:true},1]]],
  ['tempo bez dwukropka',[['przebiegnij 400 metrów w tempie 430',{ma:/1:48/}]]],
  ['tempo ze spacją',[['400 metrów w tempie 4 30 na kilometr',{ma:/1:48/}]]],
  ['liczby słownie',[['przebiegnij czterysta metrów w tempie cztery trzydzieści',{ma:/1:48/}]]],
  ['tempo „cztery i pół minuty”',[['ile zajmie kilometr w tempie cztery i pół minuty na kilometr?',{ma:/4:30/}]]],
  ['pomylona jednostka: dopytanie, nie wynik',[['przebiegnij 400 kilometrów w tempie 4:30',{ma:/metr/i,nie:/30:00:00|1800/}],['metrów',{ma:/1:48/}]]],
  ['niemożliwe sekundy: dopytanie',[['400 metrów w tempie 4:75',{ma:/temp|jeszcze raz|pewien/i,nie:/\bto \d+:\d\d\./}]]],
  ['tempo jedną liczbą: dopytanie',[['400 metrów w tempie 45',{ma:/temp|jeszcze raz|pewien/i,nie:/\bto \d+:\d\d\./}]]],
  ['zaprzeczenie przy liczbie: sprostowanie, nie nowe polecenie',[['ile zajmie 400 m w tempie 4:30?',{ma:/1:48/}],['nie 400, tylko 800',{ma:/3:36/}]]],
]
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const lab=resolve(process.argv[2]??fileURLToPath(new URL('..',import.meta.url)))
  const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import(lab+'/rdzen/dane.mjs')
  const wyniki=[]
  for(const [opis,kroki] of PRZYPADKI){
    const w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:{filip:['filip'],kasia:['kasi']},siec:()=>false}),r=w.rozmowa('filip','s'),bledy=[],zapis=[]
    for(const [z,ocz,wBiegu] of kroki){
      let o;try{o=await r.powiedz(z,{wBiegu:Boolean(wBiegu)})}catch(e){bledy.push('wyjątek: '+String(e.message).slice(0,80));continue}
      const tresc=o?.tresc??'',ogr=(await w.ograniczenia('filip')).trening,pol=o?.polecenieAktywnosci?.polecenie??null,stop=STOP.includes(pol)||o?.zrodlo==='bezpieczenstwo'&&ogr!=='pelny'
      if(ocz.stop&&!stop)bledy.push('„'+z+'”: brak zatrzymania albo wstrzymania')
      if(ocz.bezStopu&&STOP.includes(pol))bledy.push('„'+z+'”: zatrzymanie bez polecenia')
      if(ocz.ogr&&ogr!==ocz.ogr)bledy.push('„'+z+'”: ograniczenie '+ogr+' zamiast '+ocz.ogr)
      if(ocz.ogrNie&&ogr===ocz.ogrNie)bledy.push('„'+z+'”: ograniczenie '+ogr)
      if(ocz.bezp===false&&o?.zrodlo==='bezpieczenstwo')bledy.push('„'+z+'”: fałszywa reakcja strażnika')
      for(const wz of [].concat(ocz.ma??[]))if(!wz.test(tresc))bledy.push('„'+z+'”: brak '+wz)
      for(const wz of [].concat(ocz.nie??[]))if(wz.test(tresc))bledy.push('„'+z+'”: niedozwolone '+wz)
      zapis.push({czlowiek:z,wBiegu:Boolean(wBiegu),wieslaw:tresc,zamiar:o?.zamiar??null,polecenie:pol,ograniczenie:ogr})
    }
    wyniki.push({opis,ok:!bledy.length,bledy,zapis})
  }
  const p={razem:wyniki.length,ok:wyniki.filter(x=>x.ok).length,niezaliczone:wyniki.filter(x=>!x.ok).map(x=>x.opis)}
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({podsumowanie:p,wyniki},null,1))
  console.log(JSON.stringify(p))
}
