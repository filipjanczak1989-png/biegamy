// Inteligentna hala: interaktywna mapa, stan każdego stanowiska, przebieg treningu na maszynie, pomiary z urządzeń i czujniki sali.
// Tylko odczyt. Prędkość, nachylenie, opór, drzwi i wentylację ustawia człowiek albo producent, nigdy ten moduł.
import {wymagaj,pola,tekst,liczba,zListy,wPolsce,naGodzine,roznicaDni} from './wspolne.mjs'
import {CISZA_MS,ROLE,WIELKOSCI,SRODOWISKO} from './kontrakt.mjs'
import {ADAPTERY} from './dekodery.mjs'

export const STANY=Object.freeze({wolne:'Wolne',zarezerwowane:'Zarezerwowane',uzywane:'W użyciu',oczekuje:'Oczekuje na klienta',awaria:'Awaria',niedostepne:'Niedostępne'})
export const ELEMENTY=['sala','strefa','stanowisko','wejscie','wyjscie','recepcja','ekran','serwis']
export const PROGI=Object.freeze({co2:[1000,1500],temperatura:[25,28],wilgotnosc:[65,75],pm25:[25,50]})
const SYMULACJA=' (symulacja)'
export function halaStudia(db,{zegar,dziennik,obiekt,karnety,urzadzenia}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_plany(org TEXT NOT NULL,lokalizacja TEXT NOT NULL,szer INTEGER NOT NULL,wys INTEGER NOT NULL,elementy TEXT NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,lokalizacja)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_przekazane(org TEXT NOT NULL,trening TEXT NOT NULL,konto TEXT NOT NULL,czas INTEGER NOT NULL,PRIMARY KEY(org,trening)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_srodowisko(org TEXT NOT NULL,urzadzenie TEXT NOT NULL,lokalizacja TEXT NOT NULL,godzina INTEGER NOT NULL,miara TEXT NOT NULL,suma REAL NOT NULL,probek INTEGER NOT NULL,najmniej REAL NOT NULL,najwiecej REAL NOT NULL,ostatnia REAL NOT NULL,PRIMARY KEY(org,urzadzenie,godzina,miara)) STRICT;
  CREATE INDEX IF NOT EXISTS studio_srodowisko_miejsca ON studio_srodowisko(org,lokalizacja,godzina)`)
  // Pomiary maszyn żyją w pamięci. Na dysk idzie dopiero podsumowanie treningu, które urządzenie wysyła na końcu.
  const raporty=new Map(),pomiary=new Map(),cwiczenia=new Map(),liczniki=new Map(),klucz=(org,id)=>org+'/'+id
  const plan=(org,lok)=>{const p=db.prepare('SELECT * FROM studio_plany WHERE org=? AND lokalizacja=?').get(org,lok);return p&&{szer:p.szer,wys:p.wys,elementy:JSON.parse(p.elementy),wersja:p.wersja}}
  // Sześć stanów dla ludzi. Zajęcia w sali zajmują stanowisko tak samo jak osoba, a cisza maszyny w trakcie treningu jest osobną uwagą.
  function stany(k){
    const t=wPolsce(zegar()),wyl=obiekt.wylaczone(k.org),cz=urzadzenia.czynne(k.org),weszli=new Set(karnety.wejsciaDnia({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},t.dzien,t.dzien).map(w=>w.konto)),rez=karnety.rezerwacje(k.org,t.dzien,t.dzien).filter(r=>r.stan!=='odwolana'&&!(r.stan==='rezerwacja'&&r.od+20<=t.minuta&&!weszli.has(r.konto))),urz=urzadzenia.wszystkie(k.org),sprzet=obiekt.sprzet(k.org)
    const sesje=new Map(k.port.zajecia().flatMap(z=>(z.sesje??[]).filter(s=>s.koniec===null&&s.stanowisko).map(s=>[s.stanowisko,s.klient]))),zaj=karnety.terminyDni(k,t.dzien,t.dzien).filter(({t:x})=>!x.odwolany&&x.sala&&x.od<=t.minuta&&t.minuta<x.do)
    return obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&k.miejsca.includes(s.lokalizacja)).map(s=>{
      const w=cz.find(x=>x.stanowisko===s.id),r=rez.find(x=>x.stanowisko===s.id&&x.od<=t.minuta&&t.minuta<x.do),n=rez.filter(x=>x.stanowisko===s.id&&x.od>t.minuta)[0],z=zaj.find(x=>x.t.sala===s.sala),g=obiekt.otwarteW(k.org,s.lokalizacja,t.dzien),u=urz.filter(x=>x.stanowisko===s.id&&x.zeton),zywe=u.filter(x=>urzadzenia.stanUrzadzenia(x)),blad=zywe.some(x=>['blad','serwis'].includes(urzadzenia.stanUrzadzenia(x).stan)||raporty.get(klucz(k.org,x.id))?.blad),ogr=sprzet.some(x=>x.stanowisko===s.id&&x.stan==='ograniczony')
      const zamkniete=!g||t.minuta<g[0]||t.minuta>=g[1]
      const stan=wyl.has(s.id)||blad?'awaria':zamkniete&&!w?'niedostepne':w?.stan==='trwa'||sesje.has(s.id)||z||r?.stan==='obecny'||urzadzenia.plus.gosc?.(k.org,s.id)?'uzywane':w||r?'oczekuje':n&&n.od-t.minuta<=30?'zarezerwowane':'wolne'
      return {id:s.id,nazwa:s.nazwa,rodzaj:s.rodzaj,lokalizacja:s.lokalizacja,sala:s.sala,stan,opis:STANY[stan],powod:wyl.get(s.id)??(blad?'Urządzenie zgłasza błąd':z?'Zajęcia: '+z.t.nazwa:zamkniete&&!w?'Poza godzinami otwarcia':null),konto:w?.konto??sesje.get(s.id)??r?.konto??null,trening:w??null,nastepna:n?naGodzine(n.od):null,ograniczone:ogr,
        bezSygnalu:w?.stan==='trwa'&&u.length>0&&!zywe.length,pomiar:zywe.map(x=>pomiary.get(klucz(k.org,x.id))).find(p=>p&&zegar()-p.czas<CISZA_MS)??null}
    })
  }
  function sprawdzElementy(k,lok,q){
    const szer=liczba(q.szer,4,200),wys=liczba(q.wys,4,200),e=q.elementy,sale=obiekt.sale(k.org).filter(s=>s.lokalizacja===lok),st=obiekt.stanowiska(k.org).filter(s=>s.lokalizacja===lok&&!s.wycofane),znane={sala:sale,stanowisko:st}
    wymagaj(Array.isArray(e)&&e.length<=600)
    const uzyte=new Set()
    return {szer,wys,elementy:e.map(x=>{
      pola(x,'typ x y w h','cel nazwa')
      zListy(x.typ,ELEMENTY)
      for(const n of ['x','y','w','h'])wymagaj(Number.isFinite(x[n])&&x[n]>=0&&Math.abs(x[n]*2-Math.round(x[n]*2))<1e-9,400,'Plan ma siatkę co pół metra.')
      wymagaj(x.w>0&&x.h>0&&x.x+x.w<=szer&&x.y+x.h<=wys,400,'Element wychodzi poza plan.')
      if(znane[x.typ]){wymagaj(znane[x.typ].some(s=>s.id===x.cel),404);const u=x.typ+x.cel;wymagaj(!uzyte.has(u),409,'Ten element jest już na planie.');uzyte.add(u)}else wymagaj(x.cel===undefined)
      return {typ:x.typ,x:x.x,y:x.y,w:x.w,h:x.h,...(x.cel?{cel:x.cel}:{nazwa:tekst(x.nazwa??'',40,0)})}
    })}
  }
  // Pierwszy szkic z listy sal i stanowisk. Człowiek poprawia go w edytorze.
  function uloz(k,lok){
    const sale=obiekt.sale(k.org).filter(s=>s.lokalizacja===lok&&!s.zamknieta),st=obiekt.stanowiska(k.org).filter(s=>s.lokalizacja===lok&&!s.wycofane),el=[],SZER=24
    let y=3
    el.push({typ:'recepcja',x:1,y:.5,w:4,h:2,nazwa:'Recepcja'},{typ:'wejscie',x:SZER-4,y:0,w:2,h:1,nazwa:'Wejście'},{typ:'wyjscie',x:SZER-8,y:0,w:2,h:1,nazwa:'Wyjście'})
    for(const s of sale){
      const moje=st.filter(x=>x.sala===s.id).sort((a,b)=>a.rodzaj.localeCompare(b.rodzaj)),wRzedzie=Math.floor((SZER-3)/2.5),rzedow=Math.max(1,Math.ceil(moje.length/wRzedzie)),h=rzedow*3+2
      el.push({typ:'sala',cel:s.id,x:.5,y,w:SZER-1,h})
      moje.forEach((x,i)=>el.push({typ:'stanowisko',cel:x.id,x:1.5+2.5*(i%wRzedzie),y:y+1.5+3*Math.floor(i/wRzedzie),w:2,h:2.5}))
      y+=h+.5
    }
    return {szer:SZER,wys:Math.min(200,Math.ceil(y+.5)),elementy:el.filter(e=>e.y+e.h<=200)}
  }
  const przeczytaj=(k,x)=>({...x,elementy:x.elementy.map(e=>e.typ==='sala'?{...e,nazwa:obiekt.sale(k.org).find(s=>s.id===e.cel)?.nazwa}:e.typ==='stanowisko'?{...e,nazwa:obiekt.stanowiska(k.org).find(s=>s.id===e.cel)?.nazwa}:e).filter(e=>e.nazwa!==undefined)})
  function srodowisko(k,lok,godzin=24){
    const od=Math.floor(zegar()/3600000)-godzin+1,l=db.prepare('SELECT godzina,miara,SUM(suma)/SUM(probek) AS srednia,MIN(najmniej) AS najmniej,MAX(najwiecej) AS najwiecej FROM studio_srodowisko WHERE org=? AND lokalizacja=? AND godzina>=? GROUP BY godzina,miara ORDER BY godzina').all(k.org,lok,od)
    const teraz={}
    for(const u of urzadzenia.wszystkie(k.org).filter(u=>u.rola==='czujnik'&&u.lokalizacja===lok)){const p=pomiary.get(klucz(k.org,u.id));if(p&&zegar()-p.czas<300000)for(const [n,v] of Object.entries(p.wartosci))(teraz[n]??=[]).push(v)}
    return {teraz:Object.entries(teraz).map(([miara,w])=>{const v=Math.round(10*w.reduce((a,b)=>a+b,0)/w.length)/10,p=PROGI[miara];return {miara,wartosc:v,jednostka:SRODOWISKO[miara][0],ocena:!p?null:v>=p[1]?'zle':v>=p[0]?'uwaga':'dobrze'}}),
      przebieg:l.map(x=>({godzina:x.godzina*3600000,miara:x.miara,srednia:Math.round(10*x.srednia)/10,najmniej:x.najmniej,najwiecej:x.najwiecej}))}
  }
  const polecenia={
    mapa:['WMRASTZ','urzadzenia',(k,q)=>{
      pola(q,'lokalizacja')
      const l=obiekt.moja(k,q.lokalizacja),p=plan(k.org,l.id),nazwy=new Map('WMR'.includes(k.kim)?k.port.klienci().map(x=>[x.id,x.nazwa]):[])
      return {plan:przeczytaj(k,p??uloz(k,l.id)),zapisany:!!p,wersja:p?.wersja??0,stany:STANY,stanowiska:stany({...k,miejsca:[l.id]}).map(({konto,trening,pomiar,...s})=>({...s,...(k.kim==='Z'?{moje:konto===k.konto}:{}),
        ...(nazwy.size&&konto?{kto:nazwy.get(konto)??'Dawny klient'}:{}),...('WMR'.includes(k.kim)&&trening?{trening:{id:trening.id,stan:trening.stan}}:{}),...('WMRAS'.includes(k.kim)&&pomiar?{pomiar:pomiar.wartosci}:{}),...(k.kim==='Z'?{bezSygnalu:undefined}:{})}))}
    }],
    zapiszMape:['WM','urzadzenia',(k,q)=>{
      pola(q,'lokalizacja szer wys elementy wersja')
      const l=obiekt.moja(k,q.lokalizacja),p=sprawdzElementy(k,l.id,q)
      db.prepare('INSERT OR REPLACE INTO studio_plany VALUES(?,?,?,?,?,?)').run(k.org,l.id,p.szer,p.wys,JSON.stringify(p.elementy),obiekt.wersja(plan(k.org,l.id)?.wersja??0,q))
      dziennik(k,'mapa',l.id)
      return true
    }],
    ulozMape:['WM','urzadzenia',(k,q)=>{pola(q,'lokalizacja');return przeczytaj(k,uloz(k,obiekt.moja(k,q.lokalizacja).id))}],
    // Trening, który trwa, przechodzi na inną maszynę razem z postępem. Ta zostaje wolna, a jej ekran zapomina o osobie.
    przeniesTrening:['WMRZ','urzadzenia',(k,q)=>{
      pola(q,'id stanowisko')
      const w=urzadzenia.przydzial(k.org,q.id),st=obiekt.znajdz(obiekt.stanowiska(k.org),q.stanowisko)
      wymagaj(w&&(k.kim!=='Z'||w.konto===k.konto),404)
      wymagaj(['czeka','trwa'].includes(w.stan)&&w.stanowisko!==st.id,409)
      wymagaj(k.miejsca.includes(st.lokalizacja),403)
      const s=stany({...k,miejsca:[st.lokalizacja]}).find(x=>x.id===st.id)
      wymagaj(s&&(s.stan==='wolne'||s.konto===w.konto&&!s.trening&&s.stan!=='awaria'),409,'To stanowisko nie jest teraz wolne.')
      if(w.zrodlo==='sila')urzadzenia.plus.przenies(k.org,w.id,st)
      db.prepare("UPDATE studio_przydzialy SET stanowisko=? WHERE org=? AND id=? AND stan IN ('czeka','trwa')").run(st.id,k.org,w.id)
      dziennik(k,'trening.przeniesiony',st.id)
      return {stanowisko:st.nazwa}
    }],
    // Wynik trafia do dziennika tylko decyzją osoby i zwykłym poleceniem One. Tutaj zostaje znak, że już go przekazano.
    wynikiDoDziennika:['Z','urzadzenia',(k,q)=>{
      pola(q)
      const juz=new Set(db.prepare('SELECT trening FROM studio_przekazane WHERE org=? AND konto=?').all(k.org,k.konto).map(x=>x.trening)),st=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s]))
      return db.prepare("SELECT * FROM studio_przydzialy WHERE org=? AND konto=? AND stan='zakonczony' AND koniec>? ORDER BY koniec DESC LIMIT 20").all(k.org,k.konto,zegar()-7*86400000).filter(w=>!juz.has(w.id)).map(w=>({id:w.id,nazwa:w.nazwa,dzien:wPolsce(w.start).dzien,start:w.start,sekundy:Math.max(1,Math.round((w.koniec-w.start)/1000)),minuty:Math.max(1,Math.round((w.sekundy??(w.koniec-w.start)/1000)/60)),metry:w.metry,symulacja:w.nazwa.endsWith(SYMULACJA),stanowisko:st.get(w.stanowisko)?.nazwa??null,rodzaj:st.get(w.stanowisko)?.rodzaj??'inne'}))
    }],
    oznaczPrzekazany:['Z','urzadzenia',(k,q)=>{
      pola(q,'id')
      const w=urzadzenia.przydzial(k.org,q.id)
      wymagaj(w&&w.konto===k.konto&&w.stan==='zakonczony',404)
      db.prepare('INSERT OR IGNORE INTO studio_przekazane VALUES(?,?,?,?)').run(k.org,w.id,k.konto,zegar())
      return true
    }],
    centralaUrzadzen:['WMAS','urzadzenia',(k,q)=>{
      pola(q)
      const st=new Map(obiekt.stanowiska(k.org).map(s=>[s.id,s.nazwa]))
      return {adaptery:ADAPTERY,urzadzenia:urzadzenia.wszystkie(k.org).filter(u=>k.miejsca.includes(u.lokalizacja)).map(u=>{
        const id=klucz(k.org,u.id),r=raporty.get(id),p=pomiary.get(id),o=urzadzenia.stanUrzadzenia(u)
        return {id:u.id,nazwa:u.nazwa,rola:u.rola,opis:ROLE[u.rola].nazwa,lokalizacja:u.lokalizacja,stanowisko:u.stanowisko,przy:st.get(u.stanowisko)??null,polaczenie:!u.zeton?'nie sparowane':o?'polaczone':urzadzenia.widziane(u)?'brak sygnalu':'nie odezwalo sie',adapter:r?.adapter??null,zdolnosci:r?.zdolnosci??[],sygnal:o?r?.sygnal??null:null,blad:r?.blad??null,ostatni:p?.czas??null,wartosci:p&&o?Object.entries(p.wartosci).map(([n,v])=>({miara:n,wartosc:v,jednostka:(WIELKOSCI[n]??SRODOWISKO[n])[0]})):[]}
      })}
    }],
    srodowisko:['WMAS','srodowisko',(k,q)=>{pola(q,'lokalizacja');const l=obiekt.moja(k,q.lokalizacja);return {tylkoOdczyt:true,progi:PROGI,...srodowisko(k,l.id)}}]
  }
  // Wynik treningu rośnie z pomiarów maszyny, a nie z deklaracji ekranu. Licznik biegnie od włączenia, więc liczy się przyrost.
  // Symulator dopisuje się do nazwy treningu na stałe: ani dziennik, ani serwis nie wezmą go potem za pomiar.
  const symulator=(org,stanowisko)=>urzadzenia.wszystkie(org).some(u=>u.stanowisko===stanowisko&&/^symulator/i.test(raporty.get(klucz(org,u.id))?.adapter??''))
  const oznacz=(org,w)=>{if(!w.nazwa.endsWith(SYMULACJA)&&symulator(org,w.stanowisko))db.prepare('UPDATE studio_przydzialy SET nazwa=nazwa||? WHERE org=? AND id=?').run(SYMULACJA,org,w.id)}
  function przebieg(u,m){
    const id=klucz(u.org,u.id),l=liczniki.get(id)
    liczniki.set(id,m)
    const w=db.prepare("SELECT * FROM studio_przydzialy WHERE org=? AND stan='trwa' AND stanowisko=?").get(u.org,u.stanowisko),d=l===undefined?0:m>=l?m-l:m
    if(!w)return
    oznacz(u.org,w)
    if(d>0&&d<=1000)db.prepare('UPDATE studio_przydzialy SET metry=min(100000,coalesce(metry,0)+?) WHERE org=? AND id=?').run(d,u.org,w.id)
  }
  // Zdarzenia, których uczy ten moduł. Woła je wejście urządzeń po sprawdzeniu żetonu i kształtu.
  function przyjmij(u,zdarzenie,d){
    const id=klucz(u.org,u.id),t=zegar()
    if(zdarzenie==='raport')raporty.set(id,{...d,czas:t})
    if(zdarzenie==='pomiar'&&d.wartosci.dystans!==undefined)przebieg(u,Math.round(d.wartosci.dystans))
    if(zdarzenie==='pomiar')pomiary.set(id,{wartosci:{...pomiary.get(id)?.wartosci,...d.wartosci},czas:t})
    // Lustro liczy powtórzenia u siebie i samo mówi, na ile jest tego pewne. Obraz nie wychodzi z urządzenia.
    if(zdarzenie==='cwiczenie')cwiczenia.set(id,{...d,czas:t})
    if(zdarzenie==='srodowisko'){
      pomiary.set(id,{wartosci:d.wartosci,czas:t})
      const g=Math.floor(t/3600000),w=db.prepare('INSERT INTO studio_srodowisko VALUES(?,?,?,?,?,?,1,?,?,?) ON CONFLICT(org,urzadzenie,godzina,miara) DO UPDATE SET suma=suma+excluded.suma,probek=probek+1,najmniej=min(najmniej,excluded.najmniej),najwiecej=max(najwiecej,excluded.najwiecej),ostatnia=excluded.ostatnia')
      obiekt.transakcja(()=>{for(const [n,v] of Object.entries(d.wartosci))w.run(u.org,u.id,u.lokalizacja,g,n,v,v,v,v)})
      if(g%24===0)db.prepare('DELETE FROM studio_srodowisko WHERE org=? AND godzina<?').run(u.org,g-24*400)
    }
  }
  // Nowy trening zaczyna od zera: ekran i centrala nie pokazują wyniku poprzedniej osoby.
  const wyczysc=(org,stanowisko)=>{for(const u of urzadzenia.wszystkie(org))if(u.stanowisko===stanowisko){pomiary.delete(klucz(org,u.id));cwiczenia.delete(klucz(org,u.id))}}
  return {polecenia,oznacz,cwiczenie:u=>{const c=cwiczenia.get(klucz(u.org,u.id));if(!c||zegar()-c.czas>CISZA_MS)return null;const {czas,...w}=c;return w},adapter:(org,id)=>raporty.get(klucz(org,id))?.adapter??null,stany,przyjmij,wyczysc,plan,uloz,srodowisko,pomiar:(org,stanowisko)=>urzadzenia.wszystkie(org).filter(u=>u.stanowisko===stanowisko).map(u=>pomiary.get(klucz(org,u.id))).find(Boolean)??null,roznicaDni}
}
