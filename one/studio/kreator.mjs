// Kreator nowego klubu i raport wykorzystania. Kreator składa klub z tych samych poleceń, których właściciel używa na ekranach.
// Podgląd wykonuje całość naprawdę i cofa ją, więc pokazuje dokładnie to, co powstanie, i te same odmowy.
// Ceny i regulaminy są przykładami do zmiany. Wariantu nie da się tu kupić: opis służy do rozmowy.
import {wymagaj,pola,tekst,zListy,wPolsce,dodajDni} from './wspolne.mjs'
import {WZORY} from './wdrozenie.mjs'
import {FUNKCJE,PAKIETY_CHMURY} from './produkt.mjs'

export const WARIANTY=Object.freeze({
  'studio-start':{dla:'Małe studio, które ma dziś zeszyt albo arkusz.',sprzet:'Komputer lub tablet w recepcji i internet.',naklad:'Jeden dzień: ustawienie, import i szkolenie recepcji.',ryzyka:['Najwięcej pracy jest przy przeniesieniu klientów i karnetów.','Bez internetu nie da się zapisywać na zajęcia.']},
  'studio-pro':{dla:'Klub z recepcją, kilkoma trenerami i siłownią.',sprzet:'Dodatkowo czytnik kodów, który działa jak klawiatura, i ekran na ścianie.',naklad:'Trzy dni i tydzień opieki po starcie.',ryzyka:['Rozrachunki są dziś symulacją. Kasa fiskalna i płatności wymagają osobnego wdrożenia.','Plany siłowe zależą od tego, czy trenerzy będą ich używać.']},
  'studio-smart':{dla:'Siłownia, która chce wyróżnić się maszynami, lustrem i Areną.',sprzet:'Tablety przy stanowiskach, Smart Mirror i adaptery maszyn. Zgodność każdej maszyny sprawdza się na miejscu.',naklad:'Od dwóch do czterech tygodni, zależnie od sprzętu.',ryzyka:['Sterowniki prawdziwych maszyn odbiera osobno zespół lokalny.','Lustro liczy powtórzenia i nie ocenia techniki.','Kamera przy lustrze wymaga oceny skutków dla ochrony danych.']},
  'studio-enterprise':{dla:'Sieć klubów, franczyza albo klub z własną domeną i integracjami.',sprzet:'Jak w Studio Smart, osobno w każdym klubie.',naklad:'Projekt z etapami, zaczynany od jednego klubu.',ryzyka:['Jeden serwer obsłużył w pomiarze 100 klubów po 1000 osób, ale nie ma jeszcze zapasowego serwera gotowego do przejęcia ruchu.','Umowa powierzenia danych i poziom usług wymagają prawnika.']}
})
const DOKUMENTY={regulamin:'PRZYKŁAD DO SPRAWDZENIA PRZEZ PRAWNIKA. 1. Szanujemy siebie i sprzęt. 2. Po treningu wycieramy maszynę i odkładamy ciężary. 3. W razie złego samopoczucia przerywamy trening i zgłaszamy to obsłudze. 4. Obsługa może wyłączyć stanowisko, które nie jest sprawne.',
  umowa:'PRZYKŁAD DO SPRAWDZENIA PRZEZ PRAWNIKA. 1. Karnet działa od dnia zakupu przez wskazany okres. 2. Karnet można zawiesić na zasadach podanych w ofercie. 3. Karnet odnawialny można wypowiedzieć z wyprzedzeniem podanym w ofercie.'}
const DNI=28
export function kreatorKlubu(db,{zegar,dziennik,obiekt,karnety,wdrozenie,witryna,produkt,wieslaw,urzadzenia}){
  const wszedzie=k=>({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)}),dzis=()=>wPolsce(zegar()).dzien
  const maMarke=k=>k.ma('marka')&&k.port.moduly.includes('marka')
  function zbuduj(k0,q){
    const bylo=stan(k0.org),k=()=>wszedzie(k0),P=wdrozenie.polecenia
    for(const l of q.lokalizacje){
      const jest=obiekt.lokalizacje(k0.org).find(x=>x.nazwa===l.nazwa&&!x.zamknieta),pierwsza=obiekt.lokalizacje(k0.org).filter(x=>!x.zamknieta),nowa=l===q.lokalizacje[0]&&pierwsza.length===1&&!pierwsza[0].adres?pierwsza[0]:jest
      const {id}=obiekt.polecenia.lokalizacja[2](k(),{...(nowa?{id:nowa.id,wersja:nowa.wersja}:{}),nazwa:l.nazwa,adres:l.adres,otwarte:l.otwarte})
      P.wzorKlubu[2](k(),{id:q.wzor,lokalizacja:id})
    }
    if(q.marka&&maMarke(k0))produkt.polecenia.zapiszMarke[2](k(),{...q.marka,wersja:produkt.widokMarki(k()).wersja})
    if(q.dokumenty)for(const [rodzaj,tresc] of Object.entries(DOKUMENTY))if(!witryna.obowiazujace(k0.org).some(d=>d.rodzaj===rodzaj))witryna.polecenia.opublikujDokument[2](k(),{rodzaj,tresc,od:dzis(),nr:0})
    if(q.wieslaw&&k0.ma('wieslaw')){const u=wieslaw.ustawienia(k0.org);wieslaw.zapisz(k(),q.wieslaw,u.wersja+1)}
    const jest=stan(k0.org)
    return Object.fromEntries(Object.keys(jest).map(n=>[n,jest[n]-bylo[n]]))
  }
  const stan=org=>({lokalizacje:obiekt.lokalizacje(org).filter(l=>!l.zamknieta).length,sale:obiekt.sale(org).filter(s=>!s.zamknieta).length,stanowiska:obiekt.stanowiska(org).filter(s=>!s.wycofane).length,oferta:karnety.produkty(org).filter(p=>p.aktywny).length,dokumenty:witryna.obowiazujace(org).length})
  const COFNIJ=Symbol('podgląd')
  const polecenia={
    // Porównanie wariantów z tym, co klub ma teraz. Zamiast ceny jest zakres i ryzyko, bo ceny nikt jeszcze nie zatwierdził.
    warianty:['WO',null,(k,q)=>{
      pola(q)
      const granice=new Map(db.prepare('SELECT * FROM studio_granice').all().map(g=>[g.pakiet,g])),u=k.kim==='W'?{stanowisk:stan(k.org).stanowiska,lokalizacji:stan(k.org).lokalizacje,urzadzen:urzadzenia.wszystkie(k.org).length,klientow:k.port.klienci().length}:null
      return {sprzedaz:false,obecny:k.kim==='W'?produkt.pakietOrg(k.org).id:null,warianty:PAKIETY_CHMURY.map((p,i)=>{
        const g=granice.get(p.id),limity=g&&{stanowisk:g.stanowisk,lokalizacji:g.lokalizacji,urzadzen:g.urzadzen,klientow:g.klientow},w=WARIANTY[p.id]
        return {id:p.id,nazwa:p.nazwa,...w,limity,funkcje:p.funkcje.map(f=>FUNKCJE[f]),nowe:p.funkcje.filter(f=>!i||!PAKIETY_CHMURY[i-1].funkcje.includes(f)).map(f=>FUNKCJE[f]),...(u&&limity?{miesci:Object.keys(u).every(x=>limity[x]===null||u[x]<=limity[x])}:{})}
      })}
    }],
    kreatorKlubu:['W',null,(k,q)=>{
      pola(q,'wzor lokalizacje sprawdz','marka dokumenty wieslaw')
      zListy(q.wzor,Object.keys(WZORY))
      wymagaj(typeof q.sprawdz==='boolean'&&(q.dokumenty===undefined||typeof q.dokumenty==='boolean'))
      wymagaj(Array.isArray(q.lokalizacje)&&q.lokalizacje.length>0&&q.lokalizacje.length<=20&&new Set(q.lokalizacje.map(l=>l?.nazwa)).size===q.lokalizacje.length)
      wymagaj(q.lokalizacje.length===1||k.ma('multi'),403,'Kilka lokalizacji obejmuje szerszy pakiet.')
      for(const l of q.lokalizacje){
        pola(l,'nazwa adres otwarte');tekst(l.nazwa,60,2);tekst(l.adres,160,3)
        wymagaj(Array.isArray(l.otwarte)&&l.otwarte.length===7&&l.otwarte.every(g=>g===null||Array.isArray(g)&&g.length===2&&Number.isInteger(g[0])&&Number.isInteger(g[1])&&g[0]>=0&&g[0]<g[1]&&g[1]<=1440),400,'Podaj godziny otwarcia.')
      }
      if(q.wieslaw)pola(q.wieslaw,'wlaczony miejsca zart szczegoly godziny')
      let dodano
      try{obiekt.transakcja(()=>{dodano=zbuduj({...k,zmiana:()=>{}},q);if(q.sprawdz)throw COFNIJ})}catch(e){if(e!==COFNIJ)throw e}
      if(!q.sprawdz){k.zmiana();dziennik(k,'kreator.klubu',q.wzor)}
      return {zapisano:!q.sprawdz,dodano,pominiete:[...(q.marka&&!maMarke(k)?['Marka: obejmuje ją szerszy pakiet One.']:[]),...(q.wieslaw&&!k.ma('wieslaw')?['Wiesław: obejmuje go szerszy wariant.']:[])],dalej:wdrozenie.kroki(k).filter(x=>!x.gotowe).map(({nazwa,ekran})=>({nazwa,ekran}))}
    }],
    // Co klub ma i czego używa. Same liczby klubu. Funkcja wykupiona i nieużywana jest tu tak samo ważna jak używana.
    raportWykorzystania:['WM','raporty',(k,q)=>{
      pola(q,'','lokalizacja')
      const k2=q.lokalizacja===undefined?(k.kim==='W'?wszedzie(k):k):{...k,miejsca:[obiekt.moja(k,q.lokalizacja).id]},d=dzis(),od=dodajDni(d,-DNI+1),t0=Date.parse(od+'T00:00Z')-7200000,ile=(sql,...a)=>db.prepare(sql).get(k.org,...a).n
      const w=karnety.wejsciaDnia(k2,od,d),st=obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&k2.miejsca.includes(s.lokalizacja)).map(s=>({nazwa:s.nazwa,rodzaj:s.rodzaj,godzin:urzadzenia.godziny(k2,s.id,od)})).sort((a,b)=>b.godzin-a.godzin)
      const zaj=karnety.terminyDni(k2,od,d).filter(({t})=>!t.odwolany),godzinDoby=Array(24).fill(0)
      for(const x of w)godzinDoby[Math.floor(wPolsce(x.czas).minuta/60)]++
      const uzycie={kasa:ile("SELECT COUNT(*) AS n FROM studio_ksiega WHERE org=? AND dzien>=?",od),bramka:ile('SELECT COUNT(*) AS n FROM studio_wyjscia WHERE org=? AND dzien>=?',od),relacje:ile('SELECT COUNT(*) AS n FROM studio_leady WHERE org=? AND zmieniono>=?',t0),serwis:ile('SELECT COUNT(*) AS n FROM studio_zgloszenia WHERE org=? AND czas>=?',t0),
        urzadzenia:ile('SELECT COUNT(*) AS n FROM studio_przydzialy WHERE org=? AND czas>=?',t0),zywe:ile('SELECT COUNT(*) AS n FROM studio_sesje WHERE org=? AND start>=?',t0),arena:ile('SELECT COUNT(*) AS n FROM studio_areny WHERE org=? AND czas>=?',t0),sila:ile('SELECT COUNT(*) AS n FROM studio_sila_sesje WHERE org=? AND dzien>=?',od),
        opieka:ile('SELECT COUNT(*) AS n FROM studio_kontakty WHERE org=? AND czas>=?',t0),srodowisko:ile('SELECT COUNT(*) AS n FROM studio_srodowisko WHERE org=? AND godzina>=?',Math.floor(t0/3600000)),marka:produkt.widokMarki(k).wersja,multi:obiekt.lokalizacje(k.org).filter(l=>!l.zamknieta).length-1,wieslaw:wieslaw.ustawienia(k.org).wlaczony?1:0}
      const razem=st.reduce((n,s)=>n+s.godzin,0),czynne=k2.miejsca.reduce((n,l)=>{let g=0;for(let i=0;i<DNI;i++){const o=obiekt.otwarteW(k.org,l,dodajDni(od,i));if(o)g+=(o[1]-o[0])/60}return n+g*obiekt.stanowiska(k.org).filter(s=>s.lokalizacja===l&&!s.wycofane).length},0)
      return {od,do:d,wejsc:w.length,osob:new Set(w.map(x=>x.konto)).size,szczyt:w.length?godzinDoby.indexOf(Math.max(...godzinDoby)):null,godzinDoby,stanowiska:{razem:Math.round(razem),procent:czynne?Math.round(1000*razem/czynne)/10:0,najwiecej:st.slice(0,5),najmniej:st.slice(-5).reverse()},
        zajecia:{terminow:zaj.length,wypelnienie:zaj.length?Math.round(100*zaj.reduce((n,{z,t})=>n+z.lista.length/Math.max(1,z.lista.length+t.wolne),0)/zaj.length):null},funkcje:Object.entries(FUNKCJE).filter(([f])=>k.ma(f)).map(([id,nazwa])=>({id,nazwa,uzyto:uzycie[id]??null})),wariant:produkt.pakietOrg(k.org).nazwa}
    }]
  }
  return {polecenia}
}
