// Centrum dowodzenia właściciela. Wszystko o wizytach liczy się z dziennika One i rejestru wejść przy każdym odczycie.
// Nie ma tu treningów, tętna, planów ani samopoczucia: właściciel widzi działalność obiektu, a nie sport klientów.
import {wymagaj,pola,dzienOk,dodajDni,roznicaDni,poniedzialek,miesiacOk,koniecMiesiaca,wPolsce,dzienTygodnia,naGodzine,nachodza,mediana,zJson} from './wspolne.mjs'
import {ZALOZENIA,sprawdzZalozenia,porownaj} from './modele.mjs'

const procent=(a,b)=>b?Math.round(100*a/b):null
// Arkusz nie wykona formuły wpisanej w nazwę klienta albo zajęć.
export const poleCsv=x=>{
  let t=x===null||x===undefined?'':String(x)
  if(typeof x==='string'&&/^[\s]*[=+\-@\t\r]/.test(t))t="'"+t
  return /[";\n\r]/.test(t)?'"'+t.replaceAll('"','""')+'"':t
}
export const csv=wiersze=>'\ufeff'+wiersze.map(w=>w.map(poleCsv).join(';')).join('\r\n')+'\r\n'

export function centrumStudia(db,{zegar,obiekt,karnety,dziennik}){
  db.exec('CREATE TABLE IF NOT EXISTS studio_model(org TEXT PRIMARY KEY,dane TEXT NOT NULL,wersja INTEGER NOT NULL) STRICT')
  const model=db.prepare('SELECT * FROM studio_model WHERE org=?')
  const dzis=()=>wPolsce(zegar()).dzien
  const zakres=(k,q)=>{
    if(q.lokalizacja===undefined||q.lokalizacja===null)return k
    wymagaj(k.miejsca.includes(q.lokalizacja),403)
    return {...k,miejsca:[q.lokalizacja]}
  }
  const wejscia=(k,od,koniec)=>karnety.wejsciaDnia(k,od,koniec)
  const osobyW=w=>new Set(w.map(x=>x.konto))
  function wykorzystanieStanowisk(k,od,koniec){
    const st=obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&k.miejsca.includes(s.lokalizacja)),rez=karnety.rezerwacje(k.org,od,koniec).filter(r=>r.stan!=='odwolana')
    const sesje=k.port.zajecia().flatMap(z=>(z.sesje??[]).filter(x=>x.stanowisko&&x.koniec).map(x=>({stanowisko:x.stanowisko,dzien:wPolsce(x.start).dzien,minuty:Math.round((x.koniec-x.start)/60000)}))).filter(x=>x.dzien>=od&&x.dzien<=koniec)
    // Trening przydzielony do maszyny bywa zrobiony w ramach rezerwacji. Liczy się dłuższe z dwojga, nigdy suma.
    const zPlanu=db.prepare("SELECT name FROM sqlite_master WHERE name='studio_przydzialy'").get()?db.prepare("SELECT stanowisko,start,koniec FROM studio_przydzialy WHERE org=? AND stan='zakonczony' AND start IS NOT NULL").all(k.org).map(x=>({...x,dzien:wPolsce(x.start).dzien})).filter(x=>x.dzien>=od&&x.dzien<=koniec):[]
    const otwarteLok=new Map(k.miejsca.map(l=>{let n=0;for(let d=od;d<=koniec;d=dodajDni(d,1)){const g=obiekt.otwarteW(k.org,l,d);if(g)n+=g[1]-g[0]}return [l,n]}))
    return st.map(s=>{
      const otwarte=otwarteLok.get(s.lokalizacja)
      const zajete=Math.max(rez.filter(r=>r.stanowisko===s.id).reduce((n,r)=>n+r.do-r.od,0),Math.round(zPlanu.filter(x=>x.stanowisko===s.id).reduce((n,x)=>n+Math.min(240,(x.koniec-x.start)/60000),0)))+sesje.filter(x=>x.stanowisko===s.id).reduce((n,x)=>n+x.minuty,0)
      return {id:s.id,nazwa:s.nazwa,minuty:zajete,procent:procent(zajete,otwarte)}
    }).sort((a,b)=>b.minuty-a.minuty)
  }
  function popularnosc(k,od,koniec){
    const grupy=new Map()
    for(const {z,t} of karnety.terminyDni(k,od,koniec)){
      const g=grupy.get(t.wzor)??{nazwa:t.nazwa,godzina:t.godzina,dzien:dzienTygodnia(t.data),terminow:0,odwolanych:0,miejsc:0,zapisanych:0,obecnych:0,oczekujacych:0}
      if(t.odwolany)g.odwolanych++
      // Termin, którego jeszcze nie było, nie zaniża wypełnienia.
      else if(t.data<=dzis()){g.terminow++;g.miejsc+=t.limit;g.zapisanych+=t.zapisani;g.obecnych+=t.obecni;g.oczekujacych+=t.kolejka}
      grupy.set(t.wzor,g)
    }
    return [...grupy.values()].map(g=>({...g,wypelnienie:procent(g.zapisanych,g.miejsc)})).sort((a,b)=>(b.wypelnienie??-1)-(a.wypelnienie??-1)||b.zapisanych-a.zapisanych)
  }
  // Retencja: ilu z tych, którzy przyszli w miesiącu, przyszło też w następnym. Miesiąc bieżący jest niepełny i nie dostaje wyniku.
  function retencja(k,koniecMies,ile=6){
    const m=[],[r,n]=koniecMies.split('-').map(Number),biezacy=dzis().slice(0,7)
    for(let i=ile;i>=0;i--)m.push(new Date(Date.UTC(r,n-1-i,1,12)).toISOString().slice(0,7))
    const osoby=m.map(()=>new Set())
    for(const [konto,dni] of karnety.dniWizyt(k,koniecMiesiaca(m.at(-1))))for(const d of dni){const i=m.indexOf(d.slice(0,7));if(i>=0)osoby[i].add(konto)}
    return m.slice(0,-1).map((x,i)=>{const wrocilo=[...osoby[i]].filter(o=>osoby[i+1].has(o)).length;return {miesiac:x,osob:osoby[i].size,wrocilo,procent:m[i+1]>=biezacy?null:procent(wrocilo,osoby[i].size)}})
  }
  function wygasajace(k,dni=14){
    const d=dzis(),nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa])),wynik=[]
    const czynne=karnety.wszystkieKarnety(k.org).filter(w=>!w.anulowany&&karnety.koniec(w)>=d&&nazwy.has(w.konto)).map(w=>({w,o:karnety.opisKarnetu(k,w)}))
    for(const {w,o} of czynne){
      if(o.stan==='wykorzystany'||o.stan==='przyszly')continue
      const zostalo=roznicaDni(d,o.do),malo=o.zostalo!==null&&o.zostalo<=1
      if(zostalo>dni&&!malo)continue
      const nastepny=czynne.some(x=>x.w.konto===w.konto&&x.w.id!==w.id&&x.o.do>o.do&&x.o.stan!=='wykorzystany')
      wynik.push({konto:w.konto,nazwa:nazwy.get(w.konto),karnet:o.nazwa,do:o.do,dni:zostalo,zostalo:o.zostalo,nastepny})
    }
    return wynik.sort((a,b)=>a.dni-b.dni||Number(a.nastepny)-Number(b.nastepny)||a.nazwa.localeCompare(b.nazwa,'pl'))
  }
  function aktywnosc(k,od,koniec){
    const nazwy=k.port.klienci(),osob=Map.groupBy(wejscia(k,'2000-01-01',koniec),x=>x.konto),d=dzis()
    return nazwy.map(o=>{
      const moje=osob.get(o.id)??[],ost=moje.reduce((a,x)=>x.dzien>a?x.dzien:a,'')
      return {konto:o.id,nazwa:o.nazwa,wizyty:moje.filter(x=>x.dzien>=od).length,razem:moje.length,ostatnio:ost||null,dniTemu:ost?roznicaDni(ost,d):null}
    }).sort((a,b)=>b.wizyty-a.wizyty||a.nazwa.localeCompare(b.nazwa,'pl'))
  }
  function raport(k,m){
    const od=m+'-01',koniec=koniecMiesiaca(m),w=wejscia(k,od,koniec),poprz=new Date(Date.UTC(Number(m.slice(0,4)),Number(m.slice(5))-2,1,12)).toISOString().slice(0,7),wp=wejscia(k,poprz+'-01',koniecMiesiaca(poprz))
    const pop=popularnosc(k,od,koniec),nazwyLok=new Map(obiekt.lokalizacje(k.org).map(l=>[l.id,l.nazwa]))
    const przed=karnety.ostatnieWizyty(k,'2000-01-01',dodajDni(od,-1)),osoby=osobyW(w)
    const zgl=obiekt.zgloszenia(k.org).filter(z=>k.miejsca.includes(z.lokalizacja))
    return {miesiac:m,niepelny:koniec>=dzis(),wejscia:w.length,poprzednio:wp.length,osoby:osoby.size,nowe:[...osoby].filter(o=>!przed.has(o)).length,srednioNaOsobe:osoby.size?Math.round(10*w.length/osoby.size)/10:null,
      terminow:pop.reduce((n,x)=>n+x.terminow,0),odwolanych:pop.reduce((n,x)=>n+x.odwolanych,0),wypelnienie:procent(pop.reduce((n,x)=>n+x.zapisanych,0),pop.reduce((n,x)=>n+x.miejsc,0)),
      popularnosc:pop,stanowiska:wykorzystanieStanowisk(k,od,koniec),lokalizacje:k.miejsca.map(l=>({nazwa:nazwyLok.get(l),wejscia:w.filter(x=>x.lokalizacja===l).length})),
      karnetyWydane:karnety.wszystkieKarnety(k.org).filter(x=>wPolsce(x.czas).dzien.startsWith(m)&&!x.anulowany).length,
      zgloszenia:{nowe:zgl.filter(z=>wPolsce(z.czas).dzien.startsWith(m)).length,zamkniete:zgl.filter(z=>z.zamknieto&&wPolsce(z.zamknieto).dzien.startsWith(m)).length},
      dni:Array.from({length:Number(koniec.slice(8))},(_,i)=>{const d=dodajDni(od,i);return {dzien:d,wejscia:w.filter(x=>x.dzien===d).length}})}
  }
  function pulpit(k){
    const d=dzis(),od28=dodajDni(d,-27),t=wPolsce(zegar()).minuta,tydz=poniedzialek(d),w=wejscia(k,dodajDni(tydz,-49),d),dzisiaj=karnety.terminyDni(k,d,d)
    const tygodnie=Array.from({length:8},(_,i)=>{const od=dodajDni(tydz,-49+7*i),kon=dodajDni(od,6),l=w.filter(x=>x.dzien>=od&&x.dzien<=kon);return {od,wejscia:l.length,osoby:osobyW(l).size}})
    const godziny=Array(24).fill(0)
    for(const x of w)if(x.dzien>=od28)godziny[Math.floor(wPolsce(x.czas).minuta/60)]++
    const wyl=obiekt.wylaczone(k.org),st=obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&k.miejsca.includes(s.lokalizacja))
    return {dzien:d,wejsciaDzis:w.filter(x=>x.dzien===d).length,osoby28:osobyW(w.filter(x=>x.dzien>=od28)).size,klienci:k.port.klienci().length,
      dzis:dzisiaj.map(({t:x})=>({id:x.id,nazwa:x.nazwa,godzina:x.godzina,zapisani:x.zapisani,limit:x.limit,obecni:x.obecni,odwolany:x.odwolany,prowadzi:x.prowadzi,trwa:x.od<=t&&t<x.do})),
      tygodnie,godziny,stanowisk:st.length,niedostepnych:st.filter(s=>wyl.has(s.id)).length,
      zgloszen:obiekt.zgloszenia(k.org).filter(z=>z.stan!=='zamkniete'&&k.miejsca.includes(z.lokalizacja)).length,wygasajace:wygasajace(k).filter(x=>!x.nastepny).length,
      popularnosc:popularnosc(k,dodajDni(d,-27),dodajDni(d,7)).slice(0,6),stanowiska:wykorzystanieStanowisk(k,dodajDni(d,-27),d).slice(0,8),retencja:retencja(k,d.slice(0,7))}
  }
  const polecenia={
    pulpit:['WM','raporty',(k,q)=>{pola(q,'','lokalizacja');return pulpit(zakres(k,q))}],
    raport:['WM','raporty',(k,q)=>{pola(q,'miesiac','lokalizacja');return raport(zakres(k,q),miesiacOk(q.miesiac))}],
    aktywnosc:['WM','raporty',(k,q)=>{pola(q,'dni','lokalizacja');wymagaj([7,28,90].includes(q.dni));return aktywnosc(zakres(k,q),dodajDni(dzis(),1-q.dni),dzis())}],
    wygasajace:['WMR',null,(k,q)=>{pola(q);return wygasajace(k)}],
    eksport:['WM','raporty',(k,q)=>{
      pola(q,'rodzaj','miesiac lokalizacja')
      const z=zakres(k,q)
      let wiersze,nazwa
      if(q.rodzaj==='miesiac'){
        const r=raport(z,miesiacOk(q.miesiac))
        nazwa='raport-'+r.miesiac
        wiersze=[['Raport miesięczny',k.nazwa],['Miesiąc',r.miesiac],['Miesiąc niepełny',r.niepelny?'tak':'nie'],['Wejścia',r.wejscia],['Wejścia miesiąc wcześniej',r.poprzednio],['Osoby',r.osoby],['Pierwsza wizyta',r.nowe],['Wypełnienie zajęć %',r.wypelnienie],['Odwołane terminy',r.odwolanych],['Wydane karnety',r.karnetyWydane],[],
          ['Zajęcia','Godzina','Terminy','Miejsca','Zapisani','Obecni','Wypełnienie %'],...r.popularnosc.map(x=>[x.nazwa,x.godzina,x.terminow,x.miejsc,x.zapisanych,x.obecnych,x.wypelnienie]),[],
          ['Stanowisko','Minuty','Wykorzystanie %'],...r.stanowiska.map(x=>[x.nazwa,x.minuty,x.procent]),[],['Dzień','Wejścia'],...r.dni.map(x=>[x.dzien,x.wejscia])]
      }else if(q.rodzaj==='wygasajace'){
        nazwa='wygasajace-karnety'
        wiersze=[['Klient','Karnet','Do','Zostało dni','Zostało wejść','Ma następny'],...wygasajace(z,30).map(x=>[x.nazwa,x.karnet,x.do,x.dni,x.zostalo,x.nastepny?'tak':'nie'])]
      }else{
        wymagaj(q.rodzaj==='model')
        const p=porownaj(zJson(model.get(k.org)?.dane,ZALOZENIA))
        nazwa='model-abonamentow-SYNTETYCZNY'
        wiersze=[[p.podpis],[],['Założenie','Wartość'],...Object.entries(p.zalozenia),[],['Model','Miesiąc','Klienci','Wizyty','Przychód zł','Koszty zł','Wynik zł'],...p.modele.flatMap(m=>m.wiersze.map(w=>[m.nazwa,w.miesiac,w.klienci,w.wizyty,w.przychod,w.koszty,w.wynik]))]
      }
      dziennik(k,'eksport',nazwa)
      return {nazwa:nazwa+'.csv',tresc:csv(wiersze)}
    }],
    model:['W','raporty',(k,q)=>{
      pola(q,'','zalozenia')
      if(q.zalozenia!==undefined){
        sprawdzZalozenia(q.zalozenia)
        db.prepare('INSERT OR REPLACE INTO studio_model VALUES(?,?,?)').run(k.org,JSON.stringify(q.zalozenia),(model.get(k.org)?.wersja??0)+1)
      }
      return porownaj(zJson(model.get(k.org)?.dane,ZALOZENIA),{od:dzis().slice(0,7),miesiecy:24})
    }]
  }
  return {polecenia,wejscia,wygasajace,retencja,popularnosc,wykorzystanieStanowisk,mediana,dzienOk,naGodzine,nachodza}
}
