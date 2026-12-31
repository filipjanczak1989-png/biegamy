// Każda ze 144 odznak na prawdziwym mechanizmie One po integracji: heritage/historia.mjs z bazą SQLite na dysku, przeliczenie włączone tak, jak włącza je operator.
// Sprawdza: przyznanie, datę w gablocie, próg, rodzaj aktywności, poprawkę treningu, ponowne otwarcie bazy, odznakę ze starej aplikacji, powtórne przyznanie, widoczność i prywatność.
// Tylko dane syntetyczne. Uruchomienie: TZ=Europe/Warsaw node odbior/odznaki-po-integracji.mjs   (zapisuje ../odznaki-po-integracji.json i tabelę w ../ODZNAKI-AUDYT.md)
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {historia} from '../../heritage/historia.mjs'
import {wlacz} from '../../heritage/przeliczenie.mjs'
import {definicje} from '../../heritage/reguly.mjs'
import {PROBY,faktyOne,WSTRZYMANE} from './audyt-odznak.mjs'
const D=(d,h=12,m=0)=>new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8),h,m).getTime(),DOBA=864e5,WST=new Set(WSTRZYMANE)
const zmiana=(x,i,o={})=>({id:'o'+i,wersja:1,aktywna:true,metry:Math.round(x.km*1000),sekundy:Math.round(x.km*x.tempo)||null,typ:x.typ,utc:D(x.dzien,x.h,x.m),zrodlo:'sprzet',...o})
// Odznaki, które nagradzają brak odpoczynku albo bieg w złych warunkach. Lista do oceny Dyrektora, a nie zmiana reguł.
export const OSTROZNIE=Object.freeze({
  bezReguly:['silna_glowa','upal','mroz','lodowy_biegacz','snieg','nie_ma_wymowek','deszcz'],
  dzialajace:['14_dni_challenge','30_dni_challenge','bez_dnia_przerwy','maraton_dni','streak_30','streak_50','streak_100','streak_365','po_kontuzji','kiepski_dzien']})
const DANE={komentarzeTreningu:'słowa przy treningu',znajomi:'znajomi',zaakceptowane:'znajomi',dawne:'znajomi',signups:'starty',obserwowani:'obserwowani',wiadomosci:'liczba wiadomości',doJednejOsoby:'liczba wiadomości',wyslane:'pojedynki',wygrane:'pojedynki',urodziny:'data urodzin',logo:'kliknięcia logo'}
// Bezpieczny wariant domyślny: co widać i co wolno przyznać, zanim zapadną decyzje.
export const domyslnie=o=>o.regula==='brak'?'ukryta, dopóki nie ma reguły':WST.has(o.id)?'wstrzymana, tabele nieczytane; zdobyta wcześniej zostaje':['urodzinowy_run','easter_egg'].includes(o.id)?'pominięta decyzją Dyrektora; zdobyta wcześniej zostaje':['baza','okno'].includes(o.regula)?'tylko zdobyta wcześniej':'działa'
export async function sprawdzOdznaki({okresowe=true}={}){
  const kat=mkdtempSync(join(tmpdir(),'odznaki-')),w=[]
  try{
    for(const [nr,o] of definicje.entries()){
      const r={id:o.id,nazwa:o.name,regula:o.regula,ukryta:!!o.hidden,domyslnie:domyslnie(o)},p=PROBY[o.id];w.push(r)
      const plik=join(kat,nr+'.db');let db=new DatabaseSync(plik),spr=()=>{};db.exec('PRAGMA synchronous=OFF')
      const kto=k=>historia(db,{org:'bm',konto:k}),oc=(k,zmiany,teraz,f)=>kto(k).ocenMigawke({org:'bm',konto:k,zakres:'sport',zmiany,sprawdzAktualnosc:spr},teraz,f)
      try{
        if(!p){ // Bez reguły i nadane w bazie: bogata historia nie może ich dać, a odznaka przeniesiona zostaje.
          const l=Array.from({length:60},(_,i)=>zmiana({dzien:'2026-12-01',km:50,tempo:200,typ:'Tempo',h:23,m:0},i,{utc:D('2026-12-01',23)+i*DOBA})),teraz=l.at(-1).utc+DOBA;if(okresowe)wlacz(db,teraz)
          await oc('a',l,teraz,{znajomi:99,wiadomosci:999,signups:99,obserwowani:99,wyslane:99,wygrane:99,zaakceptowane:99,dawne:99,doJednejOsoby:999});r.dajeSama=kto('a').odczyt().lista.some(x=>x.id===o.id)
          db.prepare('INSERT INTO heritage_medale VALUES(?,?,?,?,?)').run('bm','m',o.id,-1,D('2025-05-05'));await oc('m',l,teraz,{});const m=kto('m').odczyt().lista.filter(x=>x.id===o.id);r.przeniesionaZostaje=m.length===1&&m[0].czas===D('2025-05-05');continue
        }
        const [tak,nie,ft={},fn={},dzien='2027-01-31']=p,teraz=D(dzien,21),f=x=>Object.fromEntries(Object.entries(x).filter(([k])=>faktyOne.includes(k))),zm=tak.map((x,i)=>zmiana(x,i))
        r.dane=Object.keys(ft).length?[...new Set(Object.keys(ft).map(k=>DANE[k]))].join(', '):tak.some(x=>x.feel)?'samopoczucie':/tempo|sub_|killer|interwa|mieszany|szybki|easy|artist|rakieta|maszyna/.test(o.id)?'biegi: dystans, czas, rodzaj, data':'biegi: dystans i data'
        if(okresowe)wlacz(db,D(dzien,0))
        const jest=async(k,l,t,ff)=>(await oc(k,l,t,ff)).lista.filter(x=>x.id===o.id)
        const a=await jest('a',zm,teraz,f(ft));r.przyznana=a.length===1
        r.podProgiem=(await jest('b',nie.map((x,i)=>zmiana(x,i)),teraz,f(fn))).length>0
        const zBiegow=!Object.keys(ft).length
        if(zBiegow){r.zaRower=(await jest('c',tak.map((x,i)=>zmiana({...x,typ:'Rower'},i)),teraz,{})).length>0;r.zaSymulacje=(await jest('d',tak.map((x,i)=>zmiana(x,i,{zrodlo:'world'})),teraz,{})).length>0}
        if(r.przyznana){
          r.dataWGablocie=a[0].czas===teraz?'chwila otwarcia aplikacji':zm.some(z=>z.utc===a[0].czas)?'data treningu':'inna'
          // Ta sama historia otwarta dopiero pół roku później: czy odznaka przepada.
          r.pozniej=(await jest('e',zm,teraz+180*DOBA,f(ft))).length===1
          db.close();db=new DatabaseSync(plik) // restart
          const b=await jest('a',zm,teraz+6e4,f(ft));r.poRestarcie=b.length===1&&b[0].czas===a[0].czas&&b[0].nr===a[0].nr
          const kor=zm.map(z=>({...z,wersja:2,aktywna:false})),c=await oc('a',[...zm,...kor],teraz+12e4,{}),cc=c.lista.filter(x=>x.id===o.id);r.poPoprawce=cc.length===1&&cc[0].stan==='ważna'&&cc[0].czas===a[0].czas;r.warunekPoPoprawce=c.spelnione.includes(o.id)
          const wr=await jest('a',[...zm,...kor,...zm.map(z=>({...z,wersja:3}))],teraz+18e4,f(ft));r.jedenRaz=wr.length===1&&wr[0].czas===a[0].czas
        }
        db.prepare('INSERT INTO heritage_medale VALUES(?,?,?,?,?)').run('bm','m',o.id,-1,D('2025-05-05'));const m=await jest('m',zm,teraz,f(ft));r.przeniesionaZostaje=m.length===1&&m[0].czas===D('2025-05-05')
      }finally{db.close()}
    }
  }finally{rmSync(kat,{recursive:true,force:true})}
  for(const r of w)r.wGalerii=r.ukryta?'dopiero po zdobyciu':r.regula==='brak'?'widać, choć nie da się jej zdobyć':'tak'
  return w
}
export function podsumuj(w){const l=f=>w.filter(f).map(x=>x.id),p=w.filter(x=>x.przyznana);return {
  odznak:w.length,doZdobycia:p.length,podProgiem:l(x=>x.podProgiem),zaRower:l(x=>x.zaRower),zaSymulacje:l(x=>x.zaSymulacje),bledyPoPoprawce:l(x=>x.przyznana&&!x.poPoprawce),bledyPoRestarcie:l(x=>x.przyznana&&!x.poRestarcie),podwojne:l(x=>x.przyznana&&!x.jedenRaz),przeniesioneZmienione:l(x=>!x.przeniesionaZostaje),bezRegulyPrzyznane:l(x=>x.dajeSama),
  przepadajaBezOtwarcia:l(x=>x.przyznana&&!x.pozniej),dataTreningu:p.filter(x=>x.dataWGablocie==='data treningu').length,dataOtwarcia:p.filter(x=>x.dataWGablocie==='chwila otwarcia aplikacji').length,wstrzymane:[...WSTRZYMANE],bezRegulyWidoczne:l(x=>x.regula==='brak'&&!x.ukryta).length}}
const T=x=>x===undefined?'—':x?'tak':'nie'
export const tabelaPo=w=>['| Id | Dane | Przyznana | Data w gablocie | Bez otwarcia w terminie | Zostaje po poprawce | Restart i powtórka | Ze starej aplikacji | Wariant domyślny |','|---|---|---|---|---|---|---|---|---|',...w.map(r=>'| '+[r.id,r.dane??'—',r.przyznana===undefined?'nie, brak reguły':T(r.przyznana),r.dataWGablocie??'—',r.przyznana?(r.pozniej?'zostaje':'przepada'):'—',r.przyznana?T(r.poPoprawce):'—',r.przyznana?T(r.poRestarcie&&r.jedenRaz):'—',T(r.przeniesionaZostaje),r.domyslnie].join(' | ')+' |')].join('\n')
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const w=await sprawdzOdznaki(),bez=await sprawdzOdznaki({okresowe:false}),md=new URL('../ODZNAKI-AUDYT.md',import.meta.url),t=readFileSync(md,'utf8')
  const wynik={silnik:'37a8c607',przeliczenieWlaczone:podsumuj(w),przeliczenieWylaczone:podsumuj(bez),ostroznie:OSTROZNIE,odznaki:w};writeFileSync(new URL('../odznaki-po-integracji.json',import.meta.url),JSON.stringify(wynik,null,1)+'\n')
  if(t.includes('<!-- po integracji -->'))writeFileSync(md,t.replace(/<!-- po integracji -->[\s\S]*<!-- koniec po integracji -->/,()=>'<!-- po integracji -->\n'+tabelaPo(w)+'\n<!-- koniec po integracji -->'))
  console.log(JSON.stringify([wynik.przeliczenieWlaczone,wynik.przeliczenieWylaczone],null,1))
}
