// Demonstrator rozmowy z Wiesławem w terminalu. Bez sieci, bez klucza, 0 USD: model jest symulowany i zna tylko kilkanaście pytań ogólnych.
//   node wieslaw-lab/demo.mjs                      rozmowa na żywo jako Filip (wpisuj zdania, „koniec” kończy)
//   node wieslaw-lab/demo.mjs kasia                to samo jako Kasia
//   node wieslaw-lab/demo.mjs filip --pokaz        gotowa rozmowa pokazowa
//   opcje: --bez-sieci, --bez-modelu, --magazyn=KATALOG (stan przetrwa ponowne uruchomienie)
// Polecenia w rozmowie: /czas 10 (przesuń zegar o 10 minut), /siec, /restart (nowy proces Wiesława na tym samym magazynie),
// /stan (ograniczenia bezpieczeństwa i budżet), /dalej (zegar ćwiczeń: koniec kroku), /koniec-biegu 5200 1900 (metry, sekundy).
import {createInterface} from 'node:readline'
import {wieslaw} from './wieslaw.mjs'
import {zrodloSyntetyczne} from './rdzen/dane.mjs'
import {adapter} from './adapter/modele.mjs'
import {symulatorModelu} from './adapter/symulator.mjs'
import {magazynWPamieci,magazynWPlikach} from './trwalosc/magazyn.mjs'

const arg=process.argv.slice(2),konto=arg.find(a=>!a.startsWith('--'))??'filip',kat=arg.find(a=>a.startsWith('--magazyn='))?.slice(10)
const POKAZ=['Wiechu, idę pobiegać, co dzisiaj robimy?','a tak w ogóle, jaka jest stolica Australii?','dobrze, mam z pół godziny','wolę spacer','dobra','/koniec-biegu 2600 1800','dobrze',
  'zrób ze mną rozciąganie','tak','/dalej','pauza','dalej','stop','Pokaż mi, jak zmieniła się moja forma.','Porównaj moje dwa ostatnie starty.','z kim sypia ten aktor z serialu?',
  'zapamiętaj, że biegam rano przed pracą','tak','co o mnie pamiętasz?','Mam silny ból w klatce piersiowej','opowiedz żart','/restart','idę pobiegać','/stan']
let t=Date.parse('2026-12-30T08:00:00Z'),siec=!arg.includes('--bez-sieci')
const zrodlo=zrodloSyntetyczne(),magazyn=kat?magazynWPlikach(kat):magazynWPamieci(),sym=symulatorModelu()
const nowy=()=>wieslaw({zrodlo,zegar:()=>t,konta:{filip:['filip'],kasia:['kasi','katarzyn']},siec:()=>siec,magazyn,adapter:arg.includes('--bez-modelu')?null:adapter('claude-haiku',{transport:sym.transport,symulacja:true})})
let w=nowy(),r=w.rozmowa(konto)
const pokaz=o=>console.log(o?'Wiesław ['+o.zamiar+' / '+o.zrodlo+(o.zrodlo==='model'?' (SYMULACJA)':'')+']: '+o.tresc+'\n':'(bez komunikatu)\n')
async function tura(z){
  t+=20000
  const [p,...a]=z.trim().split(/\s+/)
  if(p==='/czas'){t+=(+a[0]||1)*60000;return console.log('(zegar +'+(+a[0]||1)+' min)\n')}
  if(p==='/siec'){siec=!siec;return console.log('(sieć: '+(siec?'jest':'brak')+')\n')}
  if(p==='/restart'){w=nowy();r=w.rozmowa(konto);return console.log('(restart: nowy proces, ten sam magazyn)\n')}
  if(p==='/stan')return console.log('(ograniczenia: '+JSON.stringify(await w.ograniczenia(konto))+'; wywołań symulowanego modelu: '+sym.stan.wywolania+')\n')
  if(p==='/dalej')return pokaz(await r.zdarzenie({rodzaj:'studio',zdarzenie:'koniec-czasu'}))
  if(p==='/koniec-biegu')return pokaz(await r.zdarzenie({rodzaj:'koniec-aktywnosci',wynik:{metry:+a[0]||5000,sekundy:+a[1]||1800,typ:'bieg'}}))
  pokaz(await r.powiedz(z))
}
console.log('Wiesław, laboratorium. Konto: '+konto+'. Model: '+(arg.includes('--bez-modelu')?'brak':'SYMULACJA')+'. Dane treningowe: syntetyczne.\n')
if(arg.includes('--pokaz')){for(const z of POKAZ){console.log((z.startsWith('/')?'':konto[0].toUpperCase()+konto.slice(1)+': ')+z);await tura(z)}}
else{
  const rl=createInterface({input:process.stdin,output:process.stdout,prompt:'> '})
  rl.prompt()
  for await(const z of rl){if(/^(?:koniec|\/koniec|exit)$/.test(z.trim()))break;if(z.trim())await tura(z);rl.prompt()}
  rl.close()
}
