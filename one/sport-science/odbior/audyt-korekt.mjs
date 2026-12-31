// Audyt: co zmienia poprawienie jednego treningu. Część 1: szesnaście rodzajów zmian na jednej osobie, wszystkie wyniki One. Część 2: prawdziwe poprawki z symulacji 500 × 10 lat.
// Uruchomienie: TZ=Europe/Warsaw [ONE=<katalog one>] node odbior/audyt-korekt.mjs [ile osób=500] [ziarno=2027] [plik wyniku]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {biegacz,los,DOBA,dzienW} from './dziesiec-lat-dane.mjs'
import {dziennikOsoby,odznaki,poKorekcie} from './dziesiec-lat-one.mjs'
import {wynikiOsoby,roznice,RODZINY} from './wyniki-osoby.mjs'
const W='Europe/Warsaw',t=(d,h=17)=>Date.parse(d+'T00:00Z')+h*36e5
export function wpis(id,utc,metry,czas,x={}){const w={id,dostawca:'intervals',zrodlo:'sprzet',strefa:W,utc,metry,czas,ruch:czas,typ:'Spokojny',rodzaj:'bieg',aktywny:true,nazwa:'',...x};return {...w,dzien:dzienW(utc,w.strefa),wersje:[{wersja:1,typ:'import',metry,czas,ruch:w.ruch,nazwa:'',aktywny:true,zapisano:utc+czas*1000+6e5}]}}
export const zmien=(w,typ,...a)=>{const s=w.wersje.at(-1),n={...poKorekcie({wersja:s.wersja,typ:s.typ,metry:s.metry,czas:s.czas,ruch:s.ruch,nazwa:s.nazwa,aktywny:s.aktywny},typ,...a),zapisano:t('2030-06-26')};return {...w,metry:n.metry,czas:n.czas,ruch:n.ruch,nazwa:n.nazwa,aktywny:n.aktywny,wersje:[...w.wersje,n]}}
// Zmyślona osoba: dwanaście tygodni po cztery biegi, ostatni bieg to najszybsze 10 km, a miesiąc ma 151 km, czyli tuż nad progiem „ultra_m”.
export function osobaAudytu(){
  const l=[];let n=0;for(let tyg=0;tyg<12;tyg++)for(const [dz,m,typ] of [[0,8000,'Spokojny'],[2,9000,'Interwały'],[4,8000,'Spokojny'],[6,14000,'Długi']]){const d=new Date(t('2030-04-08')+(tyg*7+dz)*DOBA).toISOString().slice(0,10);if(d<='2030-06-24')l.push(wpis('b'+n++,t(d),m,Math.round(m*.33),{typ}))}
  l.push(wpis('rekord',t('2030-06-25'),10020,2990,{typ:'Tempo'}),wpis('dawny',t('2029-05-10'),10030,3100,{typ:'Tempo'}),wpis('nieczynny',t('2030-06-19',6),6000,2100));l.at(-1).aktywny=false;l.at(-1).wersje.push({...l.at(-1).wersje[0],wersja:2,typ:'wycofaj',aktywny:false,zapisano:t('2030-06-20')})
  return l
}
export function kontekst(l,czerwiec){
  const teraz=t('2030-06-26',12),c={teraz,dzis:'2030-06-26',cel:30000,okno:{start:'2030-06-01',koniec:'2030-06-30',limitM:100000,wystartowala:true,zamknieta:false},zamkniete:{okno:{start:'2029-05-01',koniec:'2029-05-31',limitM:100000,wystartowala:true,zamknieta:true},metry:10030},celM:5000000,kamienie:[],pojedynek:{start:t('2030-06-20',0),koniec:t('2030-06-30',0)},plan:{klucz:'intervals/rekord',metry:10000},buty:{id:1,nazwa:'buty',rodzaj:'Buty',od:'2029-01-01',archiwum:null,domyslny:['*'],poczatek:0,korekta:0,limit:800000}}
  const suma=l.filter(w=>w.aktywny&&w.dzien.startsWith('2030-06')).reduce((n,w)=>n+w.metry,0);c.rywale=[{id:'A',metry:suma+900},{id:'B',metry:suma-900}];c.resztaM=1000000-suma;c.ksiega=odznaki.osiagniecia(l.filter(w=>w.aktywny).map(w=>({id:w.id,utc:w.utc,metry:w.metry,sekundy:w.czas,typ:w.typ})),{teraz}).map(x=>({...x,zapisano:teraz}));return c
}
export const ZMIANY=Object.freeze({
  'dystans w dół':l=>l.map(w=>w.id==='rekord'?zmien(w,'dystans',9020):w),'dystans w górę':l=>l.map(w=>w.id==='rekord'?zmien(w,'dystans',12020):w),
  'czas dłuższy':l=>l.map(w=>w.id==='rekord'?zmien(w,'opis',undefined,{nazwa:'',czas:3200,ruch:2990}):w),'sam czas w ruchu':l=>l.map(w=>w.id==='rekord'?zmien(w,'opis',undefined,{nazwa:'',czas:2990,ruch:2900}):w),
  'sama nazwa':l=>l.map(w=>w.id==='rekord'?zmien(w,'opis',undefined,{nazwa:'Wieczorna dycha',czas:2990,ruch:2990}):w),'rodzaj biegu':l=>l.map(w=>w.id==='rekord'?{...w,typ:'Spokojny'}:w),
  'ukrycie biegu':l=>l.map(w=>w.id==='rekord'?zmien(w,'wycofaj'):w),'przywrócenie biegu':l=>l.map(w=>w.id==='nieczynny'?zmien(w,'przywroc'):w),
  'pomiar z drugiego urządzenia':l=>l.map(w=>w.id==='rekord'?{...zmien(zmien(w,'dystans',9870),'opis',undefined,{nazwa:'',czas:3010,ruch:3010})}:w),
  'późny import z tego miesiąca':l=>[...l,wpis('pozny',t('2030-06-13',6),7000,2400)],'późny import sprzed roku':l=>[...l,wpis('pozny',t('2029-05-11'),12000,4000)],
  'drugi zapis tego samego biegu ukryty':l=>[...l,{...wpis('drugi',t('2030-06-25')+20000,10100,3000),aktywny:false}],'start przesunięty na inny dzień':l=>l.map(w=>w.id==='rekord'?{...zmien(w,'wycofaj')}:w).concat(wpis('rekord__2',t('2030-06-24',5),10020,2990,{typ:'Tempo'})),
  'poprawka biegu sprzed roku':l=>l.map(w=>w.id==='dawny'?zmien(w,'dystans',9000):w),'dwie poprawki, które się znoszą':l=>l.map(w=>w.id==='rekord'?zmien(zmien(w,'dystans',9020),'dystans',10020):w),'zegarek zapisał w tym czasie jazdę':l=>l})
export function macierz(){
  const l=osobaAudytu(),c=kontekst(l),przed=wynikiOsoby(l,[],c),w={}
  for(const [n,f] of Object.entries(ZMIANY)){const jazdy=n==='zegarek zapisał w tym czasie jazdę'?[{utc:t('2030-06-25'),czas:2990}]:[],r=roznice(przed,wynikiOsoby(f(l),jazdy,c));w[n]=Object.fromEntries(Object.keys(RODZINY).map(k=>[k,r.filter(x=>x.rodzina===k).length]))}
  return w
}
// Część 2. Każda poprawka osoby cofnięta o jeden krok i odtworzona: ile innych wyników zmienia jeden trening i czy coś zmienia się poza jego okresami.
export function poprawkiOsoby(nr,ziarno,ile=3){
  const o=biegacz(nr,{ziarno}),d=dziennikOsoby(o.pomiary,{podroz:true}),r=los(ziarno,nr,7),kand=d.wszystkie.flatMap(w=>w.wersje.flatMap((v,i)=>i&&!v.pomiarZ?[[w,i]]:[]));const wyb=[];while(wyb.length<ile&&kand.length)wyb.push(kand.splice(Math.floor(r.u()*kand.length),1)[0])
  return wyb.map(([w,i])=>{
    const v=w.wersje[i],stan=j=>d.wszystkie.map(x=>x===w?{...w,...(({metry,czas,ruch,aktywny})=>({metry,czas,ruch,aktywny}))(w.wersje[j]),pomiarZ:undefined}:x),teraz=Math.max(v.zapisano,w.utc)+DOBA,dzis=dzienW(teraz,W),m=dzis.slice(0,7),c={teraz,dzis,formaOd:dzienW(teraz-150*DOBA,W),okno:{start:m+'-01',koniec:m+'-31'.replace('31',String(new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate())),limitM:100000,wystartowala:true,zamknieta:false},celM:50000000,resztaM:0,kamienie:[],pojedynek:{start:teraz-14*DOBA,koniec:teraz+DOBA},buty:{id:1,nazwa:'buty',rodzaj:'Buty',od:'2027-01-01',archiwum:null,domyslny:['*'],poczatek:0,korekta:0}}
    const przedL=stan(i-1).filter(x=>x.wersje[0].zapisano<=teraz),ks=odznaki.osiagniecia(przedL.filter(x=>x.aktywny&&x.utc<=teraz).map(x=>({id:x.dostawca+'/'+x.id,utc:x.utc,metry:x.metry,sekundy:x.czas,typ:x.typ,zrodlo:x.zrodlo})),{teraz}).map(x=>({...x,zapisano:teraz}));c.ksiega=ks
    const a=wynikiOsoby(przedL,d.jazdy,c),b=wynikiOsoby(stan(i).filter(x=>x.wersje[0].zapisano<=teraz),d.jazdy,c),z=roznice(a,b),tuW=odznaki.poniedzialek(w.dzien)
    // Miejscowość: w dzienniku i u trenera zmienić mogą się tylko okresy, do których należy ten bieg.
    const obce=z.filter(x=>x.rodzina==='dziennik'&&!['wpis '+w.dostawca+'/'+w.id,'dzień '+w.dzien,'tydzień od '+tuW,'miesiąc '+w.dzien.slice(0,7),'rok '+w.dzien.slice(0,4)].includes(x.klucz.split('|')[1])||x.rodzina==='okresy'&&/metry$/.test(x.klucz)&&!['tydzien '+tuW,'miesiac '+w.dzien.slice(0,7)+'-01','rok '+w.dzien.slice(0,4)+'-01-01'].includes(x.klucz.split('|')[1])).length
    return {typ:v.typ==='opis'?'czas':v.typ,wynikow:z.length,rodziny:[...new Set(z.map(x=>x.rodzina))],obce,gablotaUbylo:z.filter(x=>x.rodzina==='gablota'&&x.jest===null).length,gablotaPrzybylo:z.filter(x=>x.rodzina==='gablota'&&x.bylo===null).length,warunekZnikl:z.filter(x=>x.rodzina==='warunek'&&x.jest===null).length,poDniach:Math.floor((v.zapisano-w.utc)/DOBA)}
  })
}
if(!isMainThread){for(const nr of workerData.nry)parentPort.postMessage(poprawkiOsoby(nr,workerData.ziarno));process.exit(0)}
else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const ile=+(process.argv[2]??500),ziarno=+(process.argv[3]??2027),l=[];let osob=0
  await Promise.all([0,1,2,3].map(k=>new Promise((ok,zle)=>{const x=new Worker(new URL(import.meta.url),{workerData:{ziarno,nry:Array.from({length:ile},(_,i)=>i+1).filter(i=>i%4===k)}});x.on('message',m=>{osob++;l.push(...m)});x.on('error',zle);x.on('exit',ok)})));if(osob!==ile)throw Error('Brakuje osób')
  const s=l.map(x=>x.wynikow).sort((a,b)=>a-b),rodz={};for(const x of l)for(const r of x.rodziny)rodz[r]=(rodz[r]??0)+1
  const w={macierz:macierz(),symulacja:{osob,poprawek:l.length,typy:l.reduce((m,x)=>(m[x.typ]=(m[x.typ]??0)+1,m),{}),zmienionychWynikow:{mediana:s[s.length>>1],p95:s[Math.floor(s.length*.95)],najwiecej:s.at(-1)},rodzinyProc:Object.fromEntries(Object.entries(rodz).sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k,+(100*n/l.length).toFixed(1)])),zmianPozaOkresemBiegu:l.reduce((n,x)=>n+x.obce,0),odznakUbyloZGabloty:l.reduce((n,x)=>n+x.gablotaUbylo,0),odznakPrzybylo:l.reduce((n,x)=>n+x.gablotaPrzybylo,0),warunkowKtorePrzestalyBycSpelnione:l.reduce((n,x)=>n+x.warunekZnikl,0)}}
  if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(w,null,1)+'\n');const K=Object.keys(RODZINY);console.log(K.join(' '));for(const [n,x] of Object.entries(w.macierz))console.log(K.map(k=>String(x[k]).padStart(k.length)).join(' '),n);console.log(JSON.stringify(w.symulacja))
}
