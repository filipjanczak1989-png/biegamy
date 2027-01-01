import {dziennikOne} from './one.mjs'
import {dopiszOdeszlych,mojWklad,odczytAkcji,tabeleAkcji,zachowajPrzyUsunieciu} from './akcje.mjs'
import {rozlicz} from '../akcje.mjs'
import {wymagaj} from './reguly.mjs'
import {podzielNaWysilki,zostaja} from '../sport-science/zasady-wysilku.mjs'

// Ulica Miasta Dobra liczona z dzienników One. Składa gotowe części Heritage: licznik i zachowanie sumy (akcje.mjs) oraz widok (wydarzenia.mjs).
// Zasady, każda z próbą w ulica.test.mjs:
//  1. Liczą się tylko kilometry osób, które same zapisały zgodę na tę ulicę. Zgoda nie wynika z żadnej innej.
//  2. Cofnięcie zgody kasuje zapis od razu, a kilometry osoby wychodzą z sumy.
//  3. Inni widzą sumę i liczbę biegnących, nigdy czyjś wkład. Przy mniej niż trzech osobach nie widzą nawet sumy.
//  4. Usunięcie konta zostawia jedną liczbę na ulicę, tym samym zapisem, co licznik akcji.
//     Liczba powstaje z dziennika w chwili usuwania, a nie z ostatniego odczytu ulicy. Nie ma znaczenia, kto usuwa konto ani czy osoba miała jeszcze
//     rolę zawodnika (Reality Check IV, 29.12.2026: dopisany, wycofany i poprawiony bieg zostawał w sumie w dawnej postaci).
//  6. W jednym czasie liczy się jeden bieg (zasada 3, Dyrektor, 31.12.2026; reguły w sport-science/zasady-wysilku.mjs). Drugi pomiar, który osoba
//     uznała za osobny trening, zostaje w jej dzienniku, a do sumy nie wchodzi: czeka na organizatora i osoba to widzi.
//  5. World nie dokłada niczego: licznik czyta wyłącznie dziennik biegów.
// Ulicę podaje gospodarz w konfiguracji, a serwer przyjmuje ją wyłącznie w laboratorium (moduly.mjs: miasto-ulica).
export const WERSJA_ZGODY='ulica-1'
export const TEKST_ZGODY='Zgadzam się, żeby kilometry z mojego dziennika doliczały się do wspólnej sumy tej ulicy. Inni zobaczą sumę i liczbę biegnących, a nie mój wkład. Mogę się wycofać i wtedy moje kilometry wyjdą z sumy. Jeśli usunę konto, w sumie zostanie jedna liczba bez mojej nazwy.'
const NAJMNIEJ=3
const blad=kod=>Object.assign(Error('Ulica Miasta Dobra'),{kod})
export function sprawdzUlice(u){
  const o=u?.okno,dzien=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)
  wymagaj(u&&/^[a-z0-9_-]{1,48}$/.test(u.id)&&typeof u.org==='string'&&u.org&&typeof u.nazwa==='string'&&u.nazwa.trim()&&u.nazwa.length<=60&&Number.isSafeInteger(u.wersja)&&u.wersja>0)
  wymagaj(o&&dzien(o.start)&&dzien(o.koniec)&&o.start<=o.koniec&&[o.limitM,o.celM].every(x=>Number.isSafeInteger(x)&&x>0)&&typeof o.wystartowala==='boolean'&&typeof o.zamknieta==='boolean')
  return Object.freeze({...u,okno:Object.freeze({...o}),progi:u.progi??[]})
}
// p: platforma One ze wspólną tożsamością. znak(konto): odcisk usunięcia, ten sam przy każdym ponowieniu, nigdy sam numer konta.
export function ulicaOne(db,{p,ulica,rodzaje,znak,filtr,zegar=Date.now,zglos=()=>{}}){
  const u=sprawdzUlice(ulica),dziennik=dziennikOne(db,p,zegar,rodzaje)
  tabeleAkcji(db)
  const lista=db.prepare('SELECT konto FROM heritage_akcja_udzialy WHERE org=? AND id=? ORDER BY konto')
  const jedna=db.prepare('SELECT kiedy FROM heritage_akcja_udzialy WHERE org=? AND id=? AND konto=?')
  const dolacz=db.prepare('INSERT OR IGNORE INTO heritage_akcja_udzialy(org,id,konto,kiedy,tekst) VALUES(?,?,?,?,?)')
  const wyjdz=db.prepare('DELETE FROM heritage_akcja_udzialy WHERE org=? AND id=? AND konto=?')
  const ostatnie=db.prepare('UPDATE heritage_akcja_udzialy SET metry=? WHERE org=? AND id=? AND konto=?')
  const osoby=db.prepare('SELECT org,id,konto,metry FROM heritage_akcja_udzialy WHERE konto=?')
  const otwarta=()=>rozlicz(u.okno,[],zegar()).stan==='otwarte'
  // Jedno przeliczenie wszystkich, którzy dziś biegną. Kto ma w dzienniku nierozstrzygnięty import albo zamknięty dostęp, czeka, a reszta się liczy.
  // Całość to jeden zapis, a gdy nic się nie zmieniło, żaden. Wcześniej każdy uczestnik był osobnym zapisem przy każdym otwarciu ekranu przez kogokolwiek.
  function razem(fn){
    if(db.isTransaction)return fn()
    db.exec('BEGIN')
    try{const w=fn();db.exec('COMMIT');return w}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function policz(k=null){
    return razem(()=>p.zUczestnikami(u.org,lista.all(u.org,u.id).map(w=>w.konto),sesje=>{
      const uczestnicy=[]
      for(const {konto,sesja} of sesje){
        let m
        try{m=dziennik.odczyt({id:sesja,rewizja:p.kontekst(sesja).rewizja})}
        catch(e){if([401,403,409].includes(e.kod))continue;throw e}
        uczestnicy.push({zakres:'akcja',org:u.org,konto,sprawdzAktualnosc:m.sprawdzAktualnosc,
          zmiany:zmianyUlicy(konto,m),czeka:k?.konto===konto?jedenNaCzas(wlaczone(konto,m),{czeka:true}):0})
      }
      const raport=odczytAkcji(db,{zegar,odczyt:m=>m,wydarzenie:()=>({...u,zatwierdzone:true,uczestnicy})})(null)
      if(raport.stan==='otwarte')for(const m of uczestnicy)ostatnie.run(rozlicz(u.okno,m.zmiany,zegar()).metry,u.org,u.id,m.konto)
      const moje=k&&uczestnicy.find(m=>m.konto===k.konto)
      return {raport,osob:uczestnicy.length,wklad:moje&&raport.stan==='otwarte'?{...mojWklad(moje,u.okno,zegar(),k),...(moje.czeka?{czeka:moje.czeka}:{})}:null}
    }))
  }
  // Wybór nie patrzy na to, co wskazała osoba, bo inaczej wystarczyłoby wskazać urządzenie, które pokazało więcej. Wpis, który zna tylko dzień,
  // nie ma godziny, więc z niczym się nie nakłada.
  function jedenNaCzas(zmiany,{czeka=false}={}){
    const ostatnie=new Map(zmiany.map(z=>[z.id,z])),teraz=zegar()
    const sprzeczne=[...ostatnie.values()].filter(z=>z.aktywna&&z.doWyjasnienia&&rozlicz({...u.okno,limitM:Number.MAX_SAFE_INTEGER},[{...z,ext:z.ext??null,wersja:1}],teraz).metry)
    const biegi=[...ostatnie.values()].filter(z=>!z.bezGodziny&&!z.doWyjasnienia&&z.sekundy>0&&rozlicz({...u.okno,limitM:Number.MAX_SAFE_INTEGER},[{...z,ext:z.ext??null,wersja:1}],teraz).metry)
      .map(z=>({id:z.id,utc:z.utc,czas:z.sekundy,metry:z.metry,zrodlo:z.zrodlo}))
    const odpada=new Map(podzielNaWysilki(biegi).filter(w=>w.length>1).flatMap(w=>{const z=zostaja(w);return w.filter(b=>!z.includes(b)).map(b=>[b.id,b.metry])}).concat(sprzeczne.map(z=>[z.id,z.metry])))
    return czeka?[...odpada.values()].reduce((n,m)=>n+m,0):zmiany.filter(z=>!odpada.has(z.id))
  }
  // Ten sam zestaw pól dla obecnych i odchodzących, żeby obie sumy powstawały z tych samych danych.
  const zmianyUlicy=(konto,m)=>jedenNaCzas(wlaczone(konto,m)).map(({id,wersja,aktywna,metry,typ,utc,zrodlo,ext})=>({id,wersja,aktywna,metry,typ,utc,zrodlo,ext:ext??null}))
  const wlaczone=(konto,m)=>filtr?filtr(u.org,u.id,konto,m.zmiany):m.zmiany
  // Uszkodzony dziennik nie może na zawsze zatrzymać usunięcia konta. Wtedy zostaje ostatnia znana liczba, a gospodarz dostaje zgłoszenie bez danych osoby.
  function wkladOdchodzacego({konto,metry}){
    try{return rozlicz(u.okno,zmianyUlicy(konto,dziennik.odchodzacy(u.org,konto)),zegar()).metry}catch(e){zglos(e);return metry}
  }
  return Object.freeze({
    // Port akcji dla mostu Heritage. k pochodzi z sesji pytającego, a nie z żądania.
    akcje(k){
      if(k.org!==u.org)return null
      const {raport,osob,wklad}=policz(k),jawne=osob>=NAJMNIEJ||raport.stan==='archiwum'
      const udzial={id:u.id,nazwa:u.nazwa,od:u.okno.start,do:u.okno.koniec,limitM:u.okno.limitM,osob,najmniej:NAJMNIEJ,otwarta:raport.stan==='otwarte',uczestnicze:!!jedna.get(u.org,u.id,k.konto),tekst:TEKST_ZGODY}
      return {org:k.org,konto:k.konto,udzial,wklad,...(jawne?{zatwierdzone:true,nazwa:u.nazwa,celM:u.okno.celM,raport,statystyki:{uczestnicy:osob}}:{bezUlicy:true})}
    },
    udzial(s,q){
      const k=p.kontekst(s.id)
      if(k.rola!=='zawodnik'||k.zablokowane||k.org!==u.org)throw blad(403)
      if(k.rewizja!==s.rewizja)throw blad(409)
      if(!q||q.id!==u.id||!['stan','dolacz','wyjdz'].includes(q.op)||Object.keys(q).some(x=>!['id','op','zgoda'].includes(x)))throw blad(400)
      if(q.op==='dolacz'){
        if(q.zgoda!==true)throw blad(400)
        if(!otwarta())throw blad(409)
        dolacz.run(u.org,u.id,k.konto,zegar(),WERSJA_ZGODY)
      }
      if(q.op==='wyjdz')wyjdz.run(u.org,u.id,k.konto)
      return {uczestnicze:!!jedna.get(u.org,u.id,k.konto)}
    },
    // Wołane, gdy konto jest już zamknięte, a dane osoby jeszcze istnieją.
    przedUsunieciem:zachowajPrzyUsunieciu({znak,akcjeOsoby:konto=>osoby.all(konto).filter(w=>w.org===u.org&&w.id===u.id&&otwarta())
      .map(w=>({upowaznienie:null,uchwyt:w,raport:{zachowaj:(_,uchwyt,znak)=>dopiszOdeszlych(db,{org:uchwyt.org,id:uchwyt.id,metry:wkladOdchodzacego(uchwyt),znak})}}))})
  })
}
