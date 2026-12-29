// Porównanie „przed i po” na scenariuszach egzaminu sportowego: silnik historyczny (czeslaw-next/run/bieg.mjs z 1b1c0a40),
// szkic NR-01 sprzed egzaminu RC XI (9c5cd422) i wzorzec. Stare silniki są czytane z historii repozytorium, nie są kopiowane do drzewa.
// Użycie (wymaga pełnej historii git): node native-run/wzorzec/porownanie.mjs [--md plik] [--json plik]
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {licz} from './silnik.mjs'
import {zdarzenia as glos} from './wieslaw.mjs'
import {SCENARIUSZE,przygotuj} from './scenariusze.mjs'
const HISTORYCZNY='1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c',SZKIC='9c5cd422d244a162a6a58cb71216ef648d7f18f3'
const katalog=mkdtempSync(join(tmpdir(),'nr01-')),zHistorii=async(sha,sciezka,nazwa)=>{const p=join(katalog,nazwa);writeFileSync(p,execFileSync('git',['show',sha+':'+sciezka],{maxBuffer:1<<24}));return import(pathToFileURL(p))}
const stary=await zHistorii(HISTORYCZNY,'czeslaw-next/run/bieg.mjs','bieg.mjs'),szkic=await zHistorii(SZKIC,'one/nr01/silnik.mjs','szkic.mjs')
// Silnik historyczny dostaje czas dziennika (ciągły). W telefonie po restarcie dostałby czas liczony od nowa i odrzucił resztę biegu, więc to porównanie jest dla niego łaskawe.
function historyczny(zd){
  const b=stary.bieg({plan:zd[0].plan?.odcinki.map(({metry,sekundy,tempo})=>({...(metry!==undefined?{metry}:{sekundy}),...(tempo?{tempo}:{})}))??[]}),mowa=[]
  let w=b.wynik()
  for(const e of zd.slice(1)){
    w=e.typ==='polozenie'?b.krok(e.t,{gps:{lat:e.lat,lon:e.lon,dokladnosc:e.dokl}}):e.typ==='pauza'?b.pauza(e.t):e.typ==='wznow'?b.wznow(e.t):e.typ==='okrazenie'?b.okrazenie():e.typ==='zakoncz'?b.stop(e.t):e.typ==='takt'?b.krok(e.t):w
    mowa.push(...w.mowa)
  }
  return {metry:w.m,czasMs:w.ms,uwagi:mowa.filter(m=>/^Tempo (szybsze|wolniejsze)/.test(m)).length,wolniejsze:mowa.filter(m=>/^Tempo wolniejsze/.test(m)).length}
}
function szkicowy(zd){
  let s=szkic.nowy()
  const TYP={start:'start',polozenie:'probka',takt:'tik',pauza:'pauza',wznow:'wznow',okrazenie:'okrazenie',zakoncz:'stop'}
  for(const e of zd)if(TYP[e.typ])s=szkic.krok(s,{nr:e.nr,typ:TYP[e.typ],mono:e.t,utc:e.utc,lat:e.lat,lon:e.lon,dokladnosc:e.dokl}).stan
  const o=szkic.odczyt(s)
  return {metry:o.metry,czasMs:o.czas.calkowity,postojeMs:o.czas.postoje}
}
const proc=(m,prawda)=>prawda?Math.round((m/prawda-1)*10000)/100:null
const wiersze=SCENARIUSZE.filter(s=>s.id!=='O04').map(s=>{
  const {zd,bieg}=przygotuj(s),prawda=s.dane.prawdaM??bieg.metry,w=licz(zd),h=historyczny(zd),k=szkicowy(zd),g=glos(w.szczegoly.komunikaty,s.dane.kontekst??{celZatwierdzony:true})
  const przerwy=zd.filter(z=>z.typ==='przerwa').reduce((n,z)=>n+z.do-z.od,0),czas=Math.round(s.dane.aktywnyMs??bieg.ms)-przerwy
  return {id:s.id,grupa:s.grupa,opis:s.opis,prawdaM:Math.round(prawda*10)/10,
    historyczny:{blad:proc(h.metry,prawda),czasMs:h.czasMs-czas,uwagi:h.uwagi,wolniejsze:h.wolniejsze},szkic:{blad:proc(k.metry,prawda),czasMs:k.czasMs-czas},
    wzorzec:{blad:proc(w.stan.metryZmierzone+w.stan.metrySzacowane,prawda),czasMs:w.stan.czasAktywnyMs-czas,uwagi:g.zdarzenia.filter(z=>z.zdarzenie==='powyzej-celu'||z.zdarzenie==='ponizej-celu').length,
      postojeMs:w.szczegoly.czas.postojeMs-bieg.postojMs}}
})
const zDystansem=wiersze.filter(x=>x.prawdaM>0),mediana=l=>{const u=[...l].sort((a,b)=>a-b);return u[u.length>>1]}
const podsumuj=k=>{const b=zDystansem.map(x=>Math.abs(x[k].blad));return {mediana:mediana(b),najgorszy:Math.max(...b),do1proc:b.filter(x=>x<=1).length,do3proc:b.filter(x=>x<=3).length,zlyCzas:wiersze.filter(x=>x[k].czasMs!==0).length}}
const podsumowanie={scenariuszy:wiersze.length,zDystansem:zDystansem.length,historyczny:podsumuj('historyczny'),szkic:podsumuj('szkic'),wzorzec:podsumuj('wzorzec')}
const arg=process.argv.slice(2),plik=n=>arg.includes(n)?arg[arg.indexOf(n)+1]:null
console.log(JSON.stringify(podsumowanie,null,1))
if(plik('--json'))writeFileSync(plik('--json'),JSON.stringify({historyczny:HISTORYCZNY,szkic:SZKIC,podsumowanie,wiersze},null,1)+'\n')
if(plik('--md'))writeFileSync(plik('--md'),'| Nr | Scenariusz | Prawda m | Historyczny % | Szkic % | Wzorzec % | Czas: hist. / szkic / wzorzec (ms od prawdy) | Uwagi o tempie: hist. / wzorzec |\n|---|---|---:|---:|---:|---:|---|---|\n'+
  wiersze.map(x=>`| ${x.id} | ${x.opis} | ${x.prawdaM} | ${x.historyczny.blad??''} | ${x.szkic.blad??''} | ${x.wzorzec.blad??''} | ${x.historyczny.czasMs} / ${x.szkic.czasMs} / ${x.wzorzec.czasMs} | ${x.grupa==='komunikaty'||x.grupa==='trening'?x.historyczny.uwagi+' / '+x.wzorzec.uwagi:''} |`).join('\n')+'\n')
