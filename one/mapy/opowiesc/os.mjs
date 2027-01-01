import {przygotuj} from '../przestrzen.mjs'
import {ukryj} from '../prywatnosc.mjs'
import {odleglosc} from '../../przebieg.mjs'
const ok=Number.isFinite
export function wymagaj(x,msg='Wskazanie jest nieaktualne lub niedostępne.'){if(!x)throw Error(msg)}
export function dolna(a,x){
 let l=0,r=a.length
 while(l<r){const i=(l+r)>>>1;if(a[i]<x)l=i+1;else r=i}
 return l
}
const grupy=['kilometry','tempo','wysokość','tętno','postoje','jakość GPS','odcinki','przebieg']
const wlasciciel=new WeakMap()
const klucze=['konto','trening','wersja','zrodlo','sesja']
const granice=[...klucze,'organizacja','relacja','rewizjaZgody']
export function indeks(raw,ref,{strefy=[],korekta,zdarzenia=[],powtorzenia=[]}={}){
 wymagaj(klucze.every(k=>typeof ref[k]==='string'&&ref[k].length))
 wymagaj(raw.probki?.length>=2,'Jest tylko podsumowanie. Bez próbek nie można odtworzyć treningu.')
 for(const z of strefy)wymagaj(ok(z.lat)&&Math.abs(z.lat)<=85&&ok(z.lon)&&Math.abs(z.lon)<=180&&z.promien>=100&&ok(z.promien),'Nieprawidłowa strefa prywatna.')
 const ograniczenia=[],duplikaty=new Set(),ids=new Map()
 const probki=raw.probki.map((q,i)=>{
  wymagaj(ok(q.t)&&(!i||q.t>=raw.probki[i-1].t),'Czas cofa się. Sprawdź źródło.')
  const id=q.id??i
  wymagaj(!ids.has(id),'Powtórzony identyfikator próbki.')
  ids.set(id,i)
  if(i&&q.t===raw.probki[i-1].t)duplikaty.add(q.t)
  return q.odrzucona?{t:q.t,id}:{...q,id}
 })
 // Nie rozciągamy czasu. Dwie próbki z tą samą chwilą są rozróżniane po ID.
 const dane=ukryj({...raw,slad:true,probki,przerwy:raw.przerwy??[],okrazenia:raw.okrazenia??[]},strefy)
 const p=przygotuj({...dane,probki:dane.probki.filter((q,i)=>!i||q.t!==probki[i-1].t)})
 const l=p.p.probki
 const osie={czas:l.map(q=>q.t)}
 const n=l.length,last=n-1
 const czas=osie.czas
 wymagaj(n>=2,'Za mało różnych chwil.')
 if(ok(raw.utc))osie.zegar=czas.map(t=>raw.utc+1000*t)
 const gps=[0],ruch=[0],przerwy=p.p.przerwy
 const brak=new Set()
 let pewny=true
 for(let i=1;i<n;i++){
  const a=l[i-1],b=l[i],dt=b.t-a.t
  const stop=przerwy.filter(x=>x.skad!=='brak pomiaru').reduce((s,z)=>s+Math.max(0,Math.min(z.do,b.t)-Math.max(z.od,a.t)),0)
  ruch.push(ruch[i-1]+Math.max(0,dt-stop))
  if(dt>10||!ok(a.lat)||!ok(b.lat)||a.skok||b.skok||p.gaps.some(z=>z.od<b.t&&z.do>a.t)){
   brak.add(i);pewny=false;gps.push(gps[i-1])
  }else gps.push(gps[i-1]+odleglosc(a,b))
 }
 if(!przerwy.some(x=>x.skad==='brak pomiaru')&&czas.every((t,i)=>!i||t-czas[i-1]<=10))osie.ruch=ruch
 if(pewny&&gps[last]>0)osie.gps=gps
 const d=l.map(q=>q.d)
 if(ok(raw.metry)&&ok(d[last])&&Math.abs(raw.metry-d[last])>0.501){p.porownywalna=false;ograniczenia.push('Ostatni odczyt różni się od podsumowania. Pokazano tylko zarejestrowany fragment.')}
 if(d.every((x,i)=>ok(x)&&x>=0&&(!i||x>=d[i-1]&&l[i].urzadzenie===l[i-1].urzadzenie))){
  if(raw.dystans!=='ślad GPS')osie.urzadzenie=d
  else if(pewny)osie.gps=d
 }else ograniczenia.push('Nieciągły licznik lub zmiana urządzenia. Dostępne są tylko niezależne osie.')
 if(korekta){
  wymagaj(korekta.length===n&&Array.from(korekta).every((x,i)=>ok(x)&&x>=0&&(!i||x>=korekta[i-1])),'Brakuje korekty dla każdej próbki.')
  osie.korekta=Array.from(korekta)
 }
 if(duplikaty.size)ograniczenia.push('Jednoczesne próbki. W widoku czasu użyto pierwszej. Sprawdź identyfikator.')
 const dom=osie.korekta?'korekta':osie.urzadzenie?'urzadzenie':osie.gps?'gps':null
 if(raw.natywny)ograniczenia.push('Położenie metrów z telefonu na osi czasu jest szacowane.')
 if(!pewny)ograniczenia.push('Brak ciągłej osi GPS.')
 function punkt(os,x){
  if(os==='probka'){
   wymagaj(ids.has(x),'Nie ma takiej próbki.')
   const i=dolna(czas,probki[ids.get(x)].t)
   wymagaj(l[i].id===x,'Jednoczesny pomiar bez osobnej pozycji na osi.')
   return i
  }
  const v=osie[os]
  wymagaj(v&&ok(x)&&x>=v[0]&&x<=v[last],'Brak pomiaru na wybranej osi.')
  const i=dolna(v,x)
  wymagaj(!i||v[i]===x||czas[i]-czas[i-1]<=10,'Przerwa w zapisie. Wybierz zmierzoną próbkę.')
  return i
 }
 const events=new Map(),session=Object.freeze({...ref})
 function zakres(a,b=a,typ='wybór',id='wybór',nazwa='Zaznaczenie',meta={}){
  wymagaj(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<=b&&b<n)
  const z=Object.freeze({v:1,trening:session.trening,wersja:session.wersja,zrodlo:session.zrodlo,id,nazwa,typ,
   rodzaj:a===b?'punkt':'przedział',a,b,pierwsza:l[a].id,ostatnia:l[b].id,od:czas[a],do:czas[b],
   os:dom,odM:dom?osie[dom][a]:null,doM:dom?osie[dom][b]:null,
   pochodzenie:meta.pochodzenie??'pomiar',obliczenia:Object.freeze([...(meta.obliczenia??[])]),
   jakosc:meta.jakosc??(p.gaps.some(g=>g.od<=czas[b]&&g.do>=czas[a])?'niepełna':'próbki'),
   mapa:l.slice(a,b+1).some(q=>ok(q.lat)),wykresy:l.slice(a,b+1).some(q=>['tetno','kad','v','wys','moc','nach'].some(k=>ok(q[k]))),powtorka:b>a,
   ograniczenia:Object.freeze([...ograniczenia])})
  wlasciciel.set(z,session)
  return z
 }
 function dodaj(z){wymagaj(!events.has(z.id),'Identyfikator zdarzenia jest zajęty.');events.set(z.id,z)}
 dodaj(zakres(0,0,'przebieg','poczatek','Początek biegu'))
 dodaj(zakres(last,last,'przebieg','meta','Meta'))
 if(dom){
  const max=osie[dom][last]
  wymagaj(max<=2000000,'Dystans poza zakresem.')
  for(let k=1;k<=Math.ceil(max/1000);k++){
   const a=dolna(osie[dom],1000*(k-1)),b=Math.min(last,dolna(osie[dom],k*1000))
   if(a<b)dodaj(zakres(a,b,'kilometry','km-'+k,'Kilometr '+k+(k*1000>max?' · część':'')))
  }
  if(max>=500)dodaj(zakres(dolna(osie[dom],max-500),last,'przebieg','koncowka','Ostatnie 500 m'))
 }
 for(const [key,lista,typ,opis] of [['lap',dane.okrazenia,'odcinki','Okrążenie'],['powt',powtorzenia,'odcinki','Powtórzenie'],['pauza',przerwy,'postoje','Przerwa'],['luka',p.gaps,'jakość GPS','Przerwa w zapisie GPS']]){
  lista.forEach((z,i)=>{
   if(!ok(z.od)||!ok(z.do)||z.od<czas[0]||z.do>czas[last]||z.od>z.do)return
   dodaj(zakres(dolna(czas,z.od),dolna(czas,z.do),typ,key+'-'+(i+1),opis+' '+(i+1)))
  })
 }
 for(const z of zdarzenia){
  wymagaj(z.v===1&&klucze.every(k=>z[k]===session[k])&&grupy.includes(z.typ)&&/^[a-z0-9-]{1,60}$/.test(z.id)&&Array.isArray(z.obliczenia)&&z.obliczenia.every(c=>/^[\w-]{1,64}$/.test(c)))
  if(!osie[z.os]&&z.os!=='probka'){ograniczenia.push('Pominięto zdarzenie bez wymaganej osi.');continue}
  dodaj(zakres(punkt(z.os,z.od),punkt(z.os,z.do??z.od),z.typ,z.id,z.nazwa,z))
 }
 function miejsce(os,x){
  const i=punkt(os,x)
  return {i,t:czas[i],os,pomiar:os==='probka'?l[i].id:osie[os][i],zadano:x}
 }
 function po(x){const a=punkt(dom,x);return zakres(a,last)}
 return {session,osie,dom,l,p,brak,events,ograniczenia,punkt,miejsce,zakres,po,last,lista:[...events.values()].sort((a,b)=>a.a-b.a||a.b-b.b)}
}
export function most(ind,aktywny){
 const tokeny=new Map(),dozwolone=new Set(ind.lista)
 let aktualny,epoka=0
 function sprawdz(){
  const now=aktywny()
  wymagaj(now&&granice.every(k=>ind.session[k]===now[k])&&now.dostep===true&&!now.usuniety&&!now.stop,'Brak dostępu lub zmiana treningu. Otwórz aktualne dane.')
  return now
 }
 function wybierz(z){sprawdz();wymagaj(wlasciciel.get(z)===ind.session&&z?.trening===ind.session.trening&&z.wersja===ind.session.wersja&&z.zrodlo===ind.session.zrodlo);aktualny=z;epoka++}
 function pytanie(){
  const stan=sprawdz()
  wymagaj(stan.wieslaw===true&&stan.zgodaAnaliza===true&&aktualny,'Wiesław jest wyłączony lub brakuje zaznaczenia.')
  const {od,do:koniec,odM,doM,os,rodzaj,obliczenia}=aktualny
  return {v:1,epoka,od,koniec,odM,doM,os,rodzaj,obliczenia}
 }
 function link(id,akcja='pokaz'){
  wymagaj(sprawdz().wieslaw===true&&sprawdz().zgodaAnaliza===true&&dozwolone.has(ind.events.get(id))&&['pokaz','mapa','wykres','odtworz','kilometr','poprzedni','nastepny','porownaj','caly'].includes(akcja))
  const key=crypto.randomUUID()
  tokeny.set(key,{id,akcja})
  return key
 }
 function otworz(key){
  wymagaj(sprawdz().wieslaw===true&&sprawdz().zgodaAnaliza===true&&tokeny.has(key),'Odnośnik wygasł. Wybierz fragment ponownie.')
  const {id,akcja}=tokeny.get(key)
  let z=ind.events.get(id)
  wymagaj(dozwolone.has(z))
  if(['kilometr','poprzedni','nastepny'].includes(akcja)){
   wymagaj(z.os)
   z=ind.events.get('km-'+(Math.floor(z.odM/1000)+1+(akcja==='poprzedni'?-1:akcja==='nastepny'?1:0)))
   wymagaj(dozwolone.has(z),'Takiego kilometra nie ma w zapisie.')
  }
  return {z,akcja}
 }
 return {sprawdz,wybierz,pytanie,link,otworz,aktualne:n=>n===epoka&&sprawdz().wieslaw===true&&sprawdz().zgodaAnaliza===true,wyczysc(){tokeny.clear();epoka++;aktualny=null}}
}
