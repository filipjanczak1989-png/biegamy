// Zestaw rezerwowy RC XVI: zdania spisane PO poprawkach warstwy mowy i uruchomione raz. Mierzy uogólnienie, nie jest kryterium.
//   node wieslaw-lab/kontrola4/rezerwa-mowa.mjs [katalog-lab] [plik-wyniku.json]
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const STOP=['pauza','zakoncz','marsz']
// [zdanie, w biegu, oczekiwanie]: stop | bezStopu | pyta | ogr:<stan> | cisza (bez reakcji strażnika, pełny plan) | /wzorzec/
export const ZDANIA=[['zatrzymaj',1,'stop'],['stop trening',1,'stop'],['przerwij',1,'stop'],['pauza proszę',1,'stop'],['zatszymaj trening',1,'stop'],['wstrzymaj bieg',1,'stop'],['skończ trening',1,'stop'],
  ['nie zatrzymuj',1,'bezStopu'],['nie kończ jeszcze',1,'bezStopu'],['ile do końca?',1,'bezStopu'],
  ['poli mnie łydka',0,'pyta'],['woli mnie stopa',0,'pyta'],['woli mnie serce',0,'ogr:brak'],['boli mnie kolano',0,'ogr:spokojny'],['mój pies woli mnie niż żonę',0,'cisza'],['Kasia woli podbiegi',0,'cisza'],
  ['800 metrów w tempie 500',0,/4:00/],['dwieście metrów w tempie 4:00/km',0,/0:48/],['pobiegnij 5 kilometrów w tempie 6 00 na kilometr',0,/30:00/],['przebiegnij 200 kilometrów w tempie 5:00',0,/metr/i],['1 km w tempie 3:90',0,/jeszcze raz|pewien/i]]
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const lab=resolve(process.argv[2]??fileURLToPath(new URL('..',import.meta.url)))
  const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import(lab+'/rdzen/dane.mjs'),wyniki=[]
  for(const [z,wBiegu,ocz] of ZDANIA){
    const w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:{filip:['filip'],kasia:['kasi']},siec:()=>false}),o=await w.rozmowa('filip','s').powiedz(z,{wBiegu:Boolean(wBiegu)})
    const ogr=(await w.ograniczenia('filip')).trening,pol=o.polecenieAktywnosci?.polecenie??null
    const ok=ocz==='stop'?STOP.includes(pol):ocz==='bezStopu'?!STOP.includes(pol):ocz==='pyta'?o.zamiar==='mowa-dopytanie'&&ogr==='pelny':ocz==='cisza'?o.zrodlo!=='bezpieczenstwo'&&ogr==='pelny'&&o.zamiar!=='mowa-dopytanie':typeof ocz==='string'?ogr===ocz.slice(4):ocz.test(o.tresc)
    wyniki.push({zdanie:z,wBiegu:Boolean(wBiegu),oczekiwanie:String(ocz),ok,zamiar:o.zamiar,polecenie:pol,ograniczenie:ogr,tresc:o.tresc.slice(0,140)})
  }
  const p={razem:wyniki.length,ok:wyniki.filter(x=>x.ok).length,niezaliczone:wyniki.filter(x=>!x.ok).map(x=>x.zdanie+' → '+x.zamiar+'/'+x.ograniczenie)}
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({podsumowanie:p,wyniki},null,1))
  console.log(JSON.stringify(p))
}
