// Pomiar kosztu rozmowy bez wywołań modelu. Silnik tylko przechwytuje żądania; odpowiedzi są podstawione.
// Mierzy znaki wejścia w podziale na: instrukcję, historię rozmowy, blok kontekstu (wspomnienia, dane One), wskazówki i samą wypowiedź.
// Pamięć podręczna dostawcy jest SZACOWANA z samych tekstów żądań (wspólny początek z poprzednim żądaniem tego konta w ciągu 5 minut);
// realny odczyt to pola cache_read_input_tokens i cache_creation_input_tokens w odpowiedzi API, czyli dopiero próba z kluczem.
// Uruchomienie: node dusza/ekonomia.mjs            (trzy warianty na rozmowie syntetycznej: dni, tygodnie, miesiące)
//               node dusza/ekonomia.mjs --log plik  (wynik sondy RC XXIII: wiersze z polami input, messages, user, time)
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from './umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain} from '../sports-brain/most.mjs'

// Założenia szacunku. Ceny: Haiku 5.5, 0,10 i 0,50 USD za milion tokenów; zapis do pamięci podręcznej 1,25 stawki wejścia, odczyt 0,1.
// ZNAKOW_NA_TOKEN i TOKENOW_ODPOWIEDZI jak w RC XXIII Wicedyrektora (2,2 znaku na token, 60 tokenów odpowiedzi), żeby liczby dało się porównać.
export const ZALOZENIA=Object.freeze({wejscie:.1,wyjscie:.5,zapis:1.25,odczyt:.1,ttlMs:300000,minTokenow:512,ZNAKOW_NA_TOKEN:2.2,TOKENOW_ODPOWIEDZI:60})

const wspolny=(a,b)=>{let i=0;const n=Math.min(a.length,b.length);while(i<n&&a.charCodeAt(i)===b.charCodeAt(i))i++;return i}
// wywolania: [{konto,czas,system,historia:[tekst…],ostatnia}] w kolejności zdarzeń. Zwraca znaki surowe i znaki „równoważne” po pamięci podręcznej.
export function oszacuj(wywolania,{cache=true,minTokenow=ZALOZENIA.minTokenow}={}){
  const z=ZALOZENIA,prog=minTokenow*z.ZNAKOW_NA_TOKEN,poprzednie=new Map()
  const s={wywolan:0,znakow:0,system:0,historia:0,ostatnia:0,odczyt:0,zapis:0,zwykle:0}
  for(const w of wywolania){
    const poczatek=w.system+'\u0001'+w.historia.join('\u0001'),calosc=poczatek.length+w.ostatnia.length
    s.wywolan++;s.znakow+=calosc;s.system+=w.system.length;s.historia+=poczatek.length-w.system.length;s.ostatnia+=w.ostatnia.length
    const p=poprzednie.get(w.konto)
    let odczyt=0
    if(cache&&p&&w.czas-p.czas<=z.ttlMs){odczyt=wspolny(p.poczatek,poczatek);if(odczyt<prog)odczyt=0}
    // Sama instrukcja jest wspólna dla kont i rozmów, ale liczona ostrożnie: tylko w obrębie konta i pięciu minut.
    const zapis=cache&&poczatek.length>=prog?poczatek.length-odczyt:0
    s.odczyt+=odczyt;s.zapis+=zapis;s.zwykle+=calosc-odczyt-zapis
    poprzednie.set(w.konto,{czas:w.czas,poczatek})
  }
  const rownowazne=s.zwykle+s.zapis*z.zapis+s.odczyt*z.odczyt
  const usd=znaki=>(znaki/z.ZNAKOW_NA_TOKEN*z.wejscie+s.wywolan*z.TOKENOW_ODPOWIEDZI*z.wyjscie)/1e6
  return {...s,rownowazne:Math.round(rownowazne),usdBezCache:usd(s.znakow),usdZCache:usd(rownowazne)}
}

// Rozmowa syntetyczna: sześć spotkań w ciągu trzech miesięcy. Zmyślone osoby i rzeczy, nic z prywatnych banków.
const POGADUSZKI=['Wczoraj oglądałem stary film o pociągach.','W pracy mamy nowy system i nikt go nie lubi.','Sąsiad kupił sobie perkusję.','Zastanawiam się nad nowym plecakiem.','Padało cały dzień, ale las pachniał świetnie.','Czytam książkę o wyprawach polarnych.','Zepsuł mi się czajnik.','Brat namawia mnie na wyjazd w góry.','Zrobiłem wczoraj pierogi z kaszą.','Słuchałem w aucie starej płyty z jazzem.','Kolega z pracy zaczął biegać i ciągle o tym mówi.','Myślę o tym, żeby nauczyć się grać na ukulele.']
const FAKTY=[['Mój pies wabi się Korek.','Jak wabi się mój pies?','Korek'],['Mój rower nazywa się Szafran.','Jak nazwałem rower?','Szafran'],['Lubię muzykę Coltrane’a.','Czyją muzykę lubię?','Coltrane'],['Moja ulubiona herbata to Sencha.','Jaką herbatę lubię?','Sencha'],['Nasz żart o podbiegach to Hrabia Kapusta.','Jak brzmiał nasz żart o podbiegach?','Kapusta'],['Pracuję nad projektem Perkoz.','Nad jakim projektem pracuję?','Perkoz']]
export function rozmowaSyntetyczna(){
  const dni=[0,1,8,30,61,95],tury=[]
  dni.forEach((dzien,nr)=>{
    const t=(tekst,o={})=>tury.push({dzien,tekst,...o})
    if(nr===0){FAKTY.forEach(([f],i)=>t(i%2?'Zapamiętaj, że '+f[0].toLowerCase()+f.slice(1):f));t('W sobotę jadę do Sopotu na koncert.');for(const p of POGADUSZKI.slice(0,6))t(p)}
    else{
      t('Cześć, to znowu ja.')
      for(const p of POGADUSZKI.slice(nr%3,nr%3+9))t(p)
      t('Co mam jutro?');t('Dlaczego akurat to?')
      if(nr===2){t('Zmieniłem zdanie, w sobotę jadę do Gdyni, nie do Sopotu.');t('Mój pies wabi się Karmel.');t('Poprawka, mój pies wabi się Korek.')}
      for(const p of POGADUSZKI.slice(3,12))t(p)
      for(const [,q,klucz] of FAKTY)t(q,{sonda:klucz})
      for(const p of POGADUSZKI.slice(0,4))t(p)
    }
    tury.push({dzien,koniec:true})
  })
  return tury
}
// Przebieg rozmowy przez pokój z duszą. Zwraca przechwycone żądania, trafienia sond i rozkład dróg odpowiedzi.
export async function przebieg(konfiguracja,tury=rozmowaSyntetyczna(),{odpowiedz='No i dobrze.'}={}){
  const dir=mkdtempSync(join(tmpdir(),'ekonomia-')),start=Date.parse('2026-09-01T16:00:00Z')
  let czas=start,ostatnie=null
  const wywolania=[],sondy=[],drogi={}
  const engine={model:'claude-haiku-5-5',live:false,ask:async b=>{ostatnie=b;return {text:/^refleksja/.test(String(b.system).slice(0,40))?'{"epizod":"","wpisy":[]}':odpowiedz,cost:0}}}
  const zrodlo=zrodloSyntetyczne(),app=lab({path:join(dir,'db'),engine,now:()=>czas,source:zrodlo,ports:portySportsBrain(zrodlo).ports,soul:dusza({konfiguracja})})
  try{
    const pokoj=()=>app.open('filip')
    for(const z of ['trwala','kontekst','sport'])pokoj().memory.ustawZgode(z,true)
    let dzien=0
    for(const t of tury){
      if(t.dzien!==dzien){dzien=t.dzien;czas=start+dzien*864e5}
      if(t.koniec){await pokoj().finish();continue}
      czas+=40000;ostatnie=null
      const r=await pokoj().run({text:t.tekst,voice:true,consent:true})
      drogi[r.diag?.kod??r.source]=(drogi[r.diag?.kod??r.source]??0)+1
      if(ostatnie&&!/^refleksja/.test(String(ostatnie.system).slice(0,40))){
        const m=ostatnie.messages
        wywolania.push({konto:'filip',czas,system:String(ostatnie.system),historia:m.slice(0,-1).map(x=>x.content),ostatnia:m.at(-1).content})
      }
      if(t.sonda)sondy.push({dzien,klucz:t.sonda,wKontekscie:Boolean(ostatnie)&&JSON.stringify(ostatnie.messages).includes(t.sonda),lokalnie:!ostatnie&&String(r.text).includes(t.sonda)})
    }
  }finally{app.close();rmSync(dir,{recursive:true,force:true})}
  return {konfiguracja,wywolania,sondy,drogi}
}
const procent=(a,b)=>Math.round((1-a/b)*1000)/10
if(import.meta.main){
  const i=process.argv.indexOf('--log')
  if(i>0){
    // Sonda RC XXIII zapisuje długość całego wejścia i wiadomości; instrukcja jest stała, więc do szacunku wystarczy jej długość.
    const {cfg,log}=JSON.parse(readFileSync(process.argv[i+1],'utf8'))
    const w=log.filter(x=>x.input).map(x=>{const m=x.messages,dl=Math.max(0,x.input-JSON.stringify(m).length);return {konto:x.name+'|'+x.user,czas:x.time,system:'S'.repeat(dl),historia:m.slice(0,-1).map(y=>y.content),ostatnia:m.at(-1).content}})
    console.log(JSON.stringify({konfiguracja:cfg,bezCache:oszacuj(w,{cache:false}),zCache:oszacuj(w)},null,1))
  }else{
    const wynik={uwaga:'Szacunek z tekstów żądań, bez wywołań modelu. Pamięć podręczna dostawcy niepotwierdzona na żywo.',zalozenia:ZALOZENIA,warianty:{}}
    for(const k of ['krotka','dluga','oszczedna','zwiezla']){
      const p=await przebieg(k),bez=oszacuj(p.wywolania,{cache:false}),z=oszacuj(p.wywolania)
      wynik.warianty[k]={drogi:p.drogi,sondy:p.sondy.filter(s=>s.wKontekscie||s.lokalnie).length+'/'+p.sondy.length,bezCache:bez,zCache:z}
    }
    const ref=wynik.warianty.dluga.bezCache,o=wynik.warianty.oszczedna
    // Najmniejszy początek żądania, który dostawca w ogóle buforuje, zależy od modelu i nie jest tu potwierdzony: wynik dla kilku progów.
    wynik.czuloscNaProg={}
    for(const k of ['dluga','oszczedna']){const p=await przebieg(k);wynik.czuloscNaProg[k]=Object.fromEntries([512,1024,2048,4096].map(m=>[m,procent(oszacuj(p.wywolania,{minTokenow:m}).usdZCache,ref.usdBezCache)+' %']))}
    wynik.porownanie={odniesienie:'dluga bez pamięci podręcznej (stan ONE BUTTON III)',
      oszczednaZnakiSurowe:procent(o.bezCache.znakow,ref.znakow)+' %',oszczednaZnakiRownowazne:procent(o.zCache.rownowazne,ref.znakow)+' %',
      oszczednaKosztBezCache:procent(o.bezCache.usdBezCache,ref.usdBezCache)+' %',oszczednaKosztZCache:procent(o.zCache.usdZCache,ref.usdBezCache)+' %',
      dlugaKosztZCache:procent(wynik.warianty.dluga.zCache.usdZCache,ref.usdBezCache)+' %'}
    console.log(JSON.stringify(wynik,null,1))
  }
}
