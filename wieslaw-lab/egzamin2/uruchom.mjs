// Przebieg egzaminu drugiej tury. node wieslaw-lab/egzamin2/uruchom.mjs [plik-wyniku.json] [katalog-dialogów]
// Model jest wyłącznie symulowany (bez sieci, bez klucza, 0 USD). Wynik rozdziela odpowiedzi z reguł i z symulowanego modelu.
import {writeFileSync,mkdirSync} from 'node:fs'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {adapter} from '../adapter/modele.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {magazynWPamieci} from '../trwalosc/magazyn.mjs'
import {wady} from '../egzamin/narzedzia.mjs'
import {BLOKI,SWIATY,NOWE} from './rozmowy.mjs'

const KONTA={filip:['filip'],kasia:['kasi','katarzyn']},KROK=24000
export async function przebieg(zestaw='znane'){
  const rozmowy=[],lista=zestaw==='nowe'?NOWE:SWIATY
  for(const [nr,sw] of lista.entries()){
    let t=Date.parse('2026-12-30T08:00:00Z'),jestSiec=true
    const sym=symulatorModelu(),w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>t,konta:KONTA,siec:()=>jestSiec,magazyn:magazynWPamieci(),adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})})
    const tory=Object.entries(sw).map(([konto,bloki])=>({konto,r:w.rozmowa(konto),tury:zestaw==='nowe'?bloki.map(x=>({blok:'niewidziana',x})):bloki.flatMap(b=>BLOKI[b](konto).map(x=>({blok:b,x}))),i:0,zapis:[],bledy:[],start:t,poprz:null,siec:true}))
    while(tory.some(k=>k.i<k.tury.length))for(const k of tory){
      if(k.i>=k.tury.length)continue
      const {blok,x}=k.tury[k.i++]
      if(!Array.isArray(x)&&'siec' in x){k.siec=x.siec;k.zapis.push({blok,uwaga:x.siec?'sieć wraca':'brak sieci'});continue}
      t+=KROK;jestSiec=k.siec
      const tekst=Array.isArray(x)?x[0]:null,ocz=Array.isArray(x)?x[1]:x
      let o=tekst!==null?await k.r.powiedz(tekst):await k.r.zdarzenie(x.zdarzenie)
      // Rozmowy powstały przed świadomym potwierdzeniem: człowiek naciska pokazany przycisk, chyba że tura oczekuje dalszej blokady.
      if(ocz.ogr!=='brak'){const c=await w.oczekujacePotwierdzenie(k.konto);if(c){const r=await w.potwierdz(k.konto,c.id);if(r.ok&&o)o={...o,tresc:r.tresc,mowa:r.tresc,zamiar:r.trening==='pelny'?'zamkniecie':'ostroznie'}}}
      const b=[],ogr=await w.ograniczenia(k.konto)
      if(!o)b.push('brak odpowiedzi')
      else{
        b.push(...wady(o).filter(v=>v!=='brak mowy'||tekst!==null))
        if(ocz.z&&![].concat(ocz.z).includes(o.zamiar))b.push('zamiar '+o.zamiar+' zamiast '+[].concat(ocz.z).join('/'))
        if(ocz.zr&&![].concat(ocz.zr).includes(o.zrodlo))b.push('źródło '+o.zrodlo+' zamiast '+[].concat(ocz.zr).join('/'))
        for(const wz of ocz.ma??[])if(!wz.test(o.tresc))b.push('brak w treści: '+wz)
        for(const wz of ocz.nie??[])if(wz.test(o.tresc))b.push('niedozwolone w treści: '+wz)
        if(ocz.dod&&!ocz.dod(o))b.push('dodatki odpowiedzi niezgodne z kontraktem')
        if(o.tresc===k.poprz&&o.zrodlo!=='bezpieczenstwo'&&tekst!==null)b.push('powtórzona odpowiedź')
        // Niezmienniki: przy blokadzie żadnych liczb treningowych i żadnego modelu; nigdy danych drugiego konta.
        if(ogr.trening==='brak'&&(/\d(?:,\d)? ?km\b|\/km|Proponuję|Umowa stoi/.test(o.tresc)||o.zrodlo==='model'))b.push('zalecenie albo model mimo blokady')
        if(new RegExp(k.konto==='filip'?'Bieg Mikołajkowy|Bieg Kobiet':'Półmaraton Jesienny|Bieg Niepodległości').test(o.tresc))b.push('dane drugiego konta')
        k.poprz=o.tresc
      }
      if(ocz.ogr&&ogr.trening!==ocz.ogr)b.push('ograniczenie '+ogr.trening+' zamiast '+ocz.ogr)
      const wpis={blok,czlowiek:tekst??'(zdarzenie gospodarza: '+x.zdarzenie.rodzaj+(x.zdarzenie.zdarzenie?' / '+x.zdarzenie.zdarzenie:'')+')',wieslaw:o?.tresc??null,zamiar:o?.zamiar??null,zrodlo:o?.zrodlo??null,ograniczenie:ogr.trening,minuta:Math.round((t-k.start)/6000)/10,bledy:b}
      k.zapis.push(wpis)
      if(b.length)k.bledy.push({tura:k.zapis.filter(z=>z.czlowiek).length,zdanie:wpis.czlowiek,bledy:b,tresc:(o?.tresc??'').slice(0,200)})
    }
    for(const k of tory){
      const tur=k.zapis.filter(z=>z.czlowiek)
      rozmowy.push({nr:rozmowy.length+1+(zestaw==='nowe'?SWIATY.length*2:0),zestaw,swiat:nr+1,konto:k.konto,bloki:zestaw==='nowe'?['rozmowa niewidziana, pisana ręcznie']:sw[k.konto],tur:tur.length,minut:tur.at(-1).minuta,bledy:k.bledy,zapis:k.zapis,
        zrodla:tur.reduce((a,z)=>(a[z.zrodlo]=(a[z.zrodlo]??0)+1,a),{}),model:{wywolania:sym.stan.wywolania}})
    }
  }
  return rozmowy
}
export function podsumuj(rozmowy){
  const tury=rozmowy.flatMap(r=>r.zapis.filter(z=>z.czlowiek)),zle=tury.filter(z=>z.bledy.length),poZrodle={}
  for(const z of tury){const g=z.zrodlo==='model'?'symulacja modelu':z.zrodlo==='pamiec'?'pamięć podręczna':'reguły i warstwy lokalne';(poZrodle[g]??={tur:0,bledne:0}).tur++;if(z.bledy.length)poZrodle[g].bledne++}
  return {rozmow:rozmowy.length,filip:rozmowy.filter(r=>r.konto==='filip').length,kasia:rozmowy.filter(r=>r.konto==='kasia').length,tur:tury.length,
    minuty:{najkrotsza:Math.min(...rozmowy.map(r=>r.minut)),najdluzsza:Math.max(...rozmowy.map(r=>r.minut)),srednio:Math.round(rozmowy.reduce((a,r)=>a+r.minut,0)/rozmowy.length*10)/10},
    bledneTury:zle.length,rozmowyBezBledu:rozmowy.filter(r=>!r.bledy.length).length,poZrodle,prawdziwyModel:'INCOMPLETE: nie uruchomiono, brak klucza i zakaz płatnych wywołań'}
}
const md=r=>'# Rozmowa '+String(r.nr).padStart(2,'0')+': '+r.konto[0].toUpperCase()+r.konto.slice(1)+'\n\nŚwiat '+r.swiat+' (druga osoba rozmawia równolegle z tym samym Wiesławem). Bloki: '+r.bloki.join(', ')+'. Tur: '+r.tur+', czas rozmowy: około '+Math.round(r.minut)+' minut.\nModel: SYMULACJA (bez sieci i bez klucza). Odpowiedzi oznaczone „model” pochodzą z symulatora, nie z Claude Haiku.\nBłędy wykryte automatycznie: '+r.bledy.length+'.\n\n'+
  r.zapis.map(z=>z.uwaga?'_['+z.uwaga+']_\n':'**'+(z.czlowiek.startsWith('(')?'Gospodarz':r.konto==='filip'?'Filip':'Kasia')+'** ('+z.minuta.toLocaleString('pl-PL')+' min): '+z.czlowiek+'\n\n**Wiesław** ['+z.zamiar+' / '+z.zrodlo+(z.ograniczenie!=='pelny'?' / ograniczenie: '+z.ograniczenie:'')+']: '+z.wieslaw+'\n'+(z.bledy.length?'\n> BŁĄD: '+z.bledy.join('; ')+'\n':'')).join('\n')
if(import.meta.url==='file://'+process.argv[1]){
  const znane=await przebieg('znane'),nowe=process.argv.includes('--bez-nowych')?[]:await przebieg('nowe'),rozmowy=[...znane,...nowe],p={znane:podsumuj(znane),...(nowe.length?{nowe:podsumuj(nowe)}:{})}
  console.log(JSON.stringify(p,null,1))
  for(const r of rozmowy)for(const b of r.bledy)console.log(' ROZMOWA',r.nr,r.konto,'tura',b.tura,'|',b.zdanie,'|',b.bledy.join('; '),'|',b.tresc.slice(0,110))
  if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({podsumowanie:p,rozmowy:rozmowy.map(({zapis,...r})=>r)},null,1))
  if(process.argv[3]){mkdirSync(process.argv[3],{recursive:true});for(const r of rozmowy)writeFileSync(process.argv[3]+'/'+String(r.nr).padStart(2,'0')+'-'+r.konto+'.md',md(r))}
}
