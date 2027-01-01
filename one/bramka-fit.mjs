import {odcinki} from './wartosci-treningu.mjs'
import {BIEGI} from './rodzaje.mjs'
import {kalendarzBiegow} from './terminy.mjs'
import {zestaw} from './plan-importu.mjs'
import {kluczDnia} from '../supabase/functions/_shared/domknij-plan.mjs'
import {createHash} from 'node:crypto'
import {podsumujFit,podsumujGpx} from './lapy.mjs'
import {dziennik,poKorekcie,poprawiony} from './dziennik.mjs'
import {nakladanie,porownaj,przestawionyZegar,start} from './ten-sam-bieg.mjs'
import {najlepszy,koniec} from './sport-science/zasady-wysilku.mjs'

function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź źródło, zgodę i wersję importu.'),{kod})
}
// Drugi zapis tego samego treningu albo tylko podobny: w obu wypadkach rozstrzyga zawodnik. Zasada jest wspólna z przejściem i licznikiem akcji.
// Po zamianie pomiaru wpis zachowuje swój podpisany start, a nowy pomiar mógł zacząć się wcześniej. O porze treningu mówi pomiar, który obowiązuje.
const pora=w=>w.pomiarZ?.utc===undefined?w:{...w,utc:w.pomiarZ.utc}
const pokrycie=(w,v)=>porownaj(pora(w),pora(v))!=='inny'
const tenSam=(w,v)=>w.id===v.id&&w.dostawca===v.dostawca
// Decyzja z zegarka zna wszystkie kolizje, decyzja przy pliku FIT jeden wpis.
const uznaneZaOsobne=w=>w.decyzja?.wybor==='osobny'?w.decyzja.kolizje??[w.decyzja]:[]
const osobne=(w,v)=>uznaneZaOsobne(w).some(x=>x.dostawca===v.dostawca&&x.wpis===v.id)
// Źródła z własnymi identyfikatorami i poprawkami pomiaru. Listę zna bramka, nie adapter.
// biegamy: treningi przeniesione z BiegaMy.run, bez numeru aktywności z zegarka.
const ZEWNETRZNE=['intervals','biegamy']
const opisWpisu=x=>({dostawca:x.dostawca,wpis:x.id,dzien:x.dzien,metry:x.metry})
// zegar: o ile równych godzin różnią się starty, gdy reszta się zgadza. Bez tego osoba nie wie, skąd pytanie o bieg z innej pory.
const opisPodobnego=w=>x=>{const zegar=przestawionyZegar(w,x);return {...opisWpisu(x),...(zegar?{zegar}:{})}}
// Drugi trening tego dnia nie może przepaść, więc odmowa mówi, o który wpis chodzi, a osoba może odpowiedzieć: to osobny trening.
// O parę, którą osoba już rozstrzygnęła, nie pytamy drugi raz.
function osobnyTrening(m,w,osobny){
  const kolizje=m.wpisy.filter(x=>!tenSam(w,x)&&pokrycie(w,x)&&!osobne(w,x)&&!osobne(x,w)).map(opisPodobnego(w))
  if(kolizje.length&&osobny!==true)throw Object.assign(Error('Masz już podobny trening. Czy to ten sam?'),{kod:409,kolizje})
  return kolizje.length?{decyzja:{wybor:'osobny',dziennik:m.wersja,kolizje:[...uznaneZaOsobne(w),...kolizje]}}:{}
}

// Usunięcie i przesunięcie u zewnętrznego dostawcy (Dyrektor, 31.12.2026): One pokazuje różnicę, a o dzienniku decyduje osoba. Start wpisu jest
// podpisany w Heritage od pierwszej rewizji, także w 1.4.6, więc nie zmieniamy go w miejscu. Dawny wpis zostaje wycofany z całą historią, a nowy ma
// numer źródła z dopiskiem __2, __3… Następne synchronizacje trafiają w ten, który obowiązuje.
const zNumeru=id=>{const [,baza,n]=/^(.+)__(\d{1,3})$/.exec(id)??[,id,1];return {baza,n:+n}}
// numer u źródła -> wpis, który dziś go reprezentuje: czynny, a gdy żaden nie jest czynny, ostatni.
function wpisyZrodla(m,dostawca){
  const mapa=new Map()
  for(const {id,dostawca:d,wersje} of m.historia){
    if(d!==dostawca)continue
    const {baza,n}=zNumeru(id),byl=mapa.get(baza),aktywny=wersje.at(-1).aktywny,ostatni=Math.max(n,byl?.ostatni??0)
    if(!byl||(aktywny===byl.aktywny?n>byl.n:aktywny))mapa.set(baza,{id,n,ostatni,aktywny,wersje})
    else byl.ostatni=ostatni
  }
  return mapa
}
// Tabele, które wskazują wpis dziennika: rodzaj, ocena, odpowiedzi trenera i wykonanie planu. Idą za wpisem.
const PRZY_WPISIE=['rodzaje_biegow','odczucia_treningu','odpowiedzi_treningu','wykonania_planu']

// Zasada pomiaru 1 (Dyrektor, 31.12.2026; reguły w sport-science/zasady-wysilku.mjs, Cloud II). Dwa urządzenia zmierzyły jeden bieg: podpowiadamy
// pomiar pełniejszy, potem z lepszego źródła, a wybiera osoba. Kolejność importu nie ma znaczenia. Gdy wybierze nowy pomiar, wpis w dzienniku zostaje
// ten sam, razem z oceną, komentarzami i planem, a zmieniają się jego liczby. Dawne liczby są w historii wpisu.
const klasa=w=>w.pomiarZ?.zrodlo??(w.zrodloImportu==='fit'||w.dostawca==='fit'?'sprzet':w.zrodlo)
function wybor(stary,nowy){
  const p=(w,id)=>({id,utc:start(w)==='dzien'?nowy.utc:w.utc,czas:w.czas,luki:(w.lukaMs??0)/1000,metry:w.metry,zrodlo:klasa(w)})
  const a=p(stary,'a'+stary.dostawca+stary.id),b=p(nowy,'a'+nowy.dostawca+nowy.id),n=najlepszy([a,b]),pelny=x=>x.czas-x.luki,calosc=(Math.max(koniec(a),koniec(b))-Math.min(a.utc,b.utc))/1000
  return {co:n===b?'nowy':'duplikat',powod:Math.abs(pelny(a)-pelny(b))*50>calosc?'pełniejszy':a.zrodlo!==b.zrodlo?'źródło':null}
}

// Dziennik decyzji w tym samym SQLite co partie i plan. Nie odtwarzaj
// poprzednich wersji z najnowszego pliku ani z aktualnej daty urządzenia.
export function bramka(db,terminy,{dopuszczona}={}){
  function sprawdz(k){
    let ok=false
    try{
      const odpowiedz=dopuszczona?.(Object.freeze({org:k.org,konto:k.konto,rola:k.rola,rewizja:k.rewizja}))
      if(odpowiedz instanceof Promise)odpowiedz.catch(()=>{})
      ok=odpowiedz===true
    }catch{}
    wymagaj(ok,403)
  }
  db.exec(`CREATE TABLE IF NOT EXISTS przyjete_importy(
    nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,
    dostawca TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,
    zapis TEXT NOT NULL,UNIQUE(org,konto,dostawca,id,wersja)) STRICT;
    CREATE TABLE IF NOT EXISTS decyzje_fit(
    org TEXT,konto TEXT,klucz TEXT,podpis TEXT NOT NULL,wynik TEXT NOT NULL,
    PRIMARY KEY(org,konto,klucz)) STRICT`)
  const lista=db.prepare('SELECT zapis FROM przyjete_importy WHERE org=? AND konto=? ORDER BY nr')
  const dodaj=db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,?,?)')
  function zapisz(k,w){
    dodaj.run(k.org,k.konto,w.dostawca,w.id,w.wersja,JSON.stringify({...w,zapisano:Date.now()}))
  }
  // Wpis z pliku FIT należy do jednostki planu i zmienia się tylko tam, a przy kilku wpisach nie wiadomo, który z nich miałby przejąć pomiar.
  const wymienny=inne=>inne.length===1&&inne[0].dostawca!=='fit'
  function przejmij(k,m,nowy,inne){
    wymagaj(wymienny(inne),409)
    let z=odczyt(k.org,k.konto).findLast(x=>x.dostawca===inne[0].dostawca&&x.id===inne[0].wpis)
    wymagaj(z?.aktywny&&nowy.metry>0,409)
    // Dłuższy pomiar nie może zajść na inny bieg tej osoby.
    wymagaj(!m.wpisy.some(x=>!tenSam(z,x)&&!tenSam(nowy,x)&&start(x)!=='dzien'&&nakladanie({...z,czas:nowy.czas,...(start(nowy)==='dzien'?{}:{utc:nowy.utc})},pora(x))&&!osobne(z,x)&&!osobne(x,z)),409)
    const pomiarZ={dostawca:nowy.dostawca,id:nowy.id,zrodlo:klasa(nowy),...(start(nowy)==='urzadzenie'&&nowy.utc!==z.utc&&start(z)!=='dzien'?{utc:nowy.utc}:{})},bylo=z
    // Wątpliwość należy do pomiaru, a nie do wpisu: nowy pomiar przynosi własną albo zdejmuje dawną.
    const watpliwy={doWyjasnienia:nowy.doWyjasnienia,wyjasniono:undefined,poprawiono:undefined}
    if(nowy.metry!==z.metry)zapisz(k,z={...z,...poKorekcie(z,'dystans',nowy.metry),nazwa:z.nazwa??'',pomiarZ,...watpliwy})
    if(nowy.czas!==z.czas||nowy.ruch!==z.ruch)zapisz(k,z={...z,...poKorekcie(z,'opis',undefined,{nazwa:z.nazwa??'',czas:nowy.czas,ruch:nowy.ruch}),pomiarZ,...watpliwy})
    // Rewizja ma znany typ „dystans”, więc starsze wydanie po powrocie ją przeczyta. Te same liczby nie zmieniają dystansu, ale nowy pomiar mógł przynieść wątpliwość albo ją zdjąć.
    if(z===bylo&&!!nowy.doWyjasnienia!==!!z.doWyjasnienia)zapisz(k,z={...z,typ:'dystans',wersja:z.wersja+1,nazwa:z.nazwa??'',pomiarZ,...watpliwy})
    return z!==bylo
  }
  // Podpowiedź przy pytaniu o ten sam trening. null: nie ma czego podpowiadać, bo wpisu nie da się zamienić.
  function podpowiedz(p,s,nowy,inne){
    if(!wymienny(inne))return null
    const m=p.wykonaj(s,'porownaj',{}),z=m.wpisy.find(x=>x.dostawca===inne[0].dostawca&&x.id===inne[0].wpis)
    const {org,konto}=p.kontekst(s),caly=z&&odczyt(org,konto).findLast(x=>tenSam(x,z))
    return caly?{...wybor(caly,nowy),metry:caly.metry,czas:caly.czas}:null
  }
  function odczyt(org,konto){
    return lista.all(org,konto).map(x=>JSON.parse(x.zapis))
  }
  function transakcja(p,s,fn,potwierdz=()=>{}){
    db.exec('BEGIN IMMEDIATE')
    try{
      const k=p.kontekst(s)
      wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
      const stan=()=>p.wykonaj(s,'porownaj',{})
      const przed=stan()
      wymagaj(!przed.para,409)
      const wynik=fn(k,przed,stan)
      wymagaj(!potwierdz()?.then,409)
      const teraz=p.kontekst(s)
      wymagaj(['rola','org','konto','rewizja'].every(x=>teraz[x]===k[x])&&!teraz.zablokowane,409)
      db.exec('COMMIT')
      return wynik
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  // Wyłącznie zaufany adapter hosta. HTTP nie może deklarować pomiaru GPS. zanotuj() zapisuje notatkę adaptera w tej samej transakcji.
  // watpliwy: telefon sam ocenił pomiar jako słaby. Bieg się liczy, ale dystans ma potwierdzić osoba, tak samo jak przy sprzecznym pliku FIT.
  function telefon(p,s,dane,{osobny,zamiast=false,watpliwy=false,zanotuj=()=>{}}={}){
    return transakcja(p,s,(k,m)=>{
      const d=dziennik().otworz(k.org,k.konto)
      d.port('gps','telefon')(dane)
      const w=d.wpisy()[0]
      wymagaj(w.id!=='proba')
      // Zegar telefonu przestawiony do przodu nie może dodać kilometrów z jutra (NR02-02). Pięć minut to zapas na różnicę zegarów.
      wymagaj(w.utc+w.czas*1000<=Date.now()+300000)
      const pierwszy=odczyt(k.org,k.konto).find(x=>tenSam(x,w))
      if(pierwszy){
        wymagaj(Object.keys(w).every(x=>w[x]===pierwszy[x]),409)
        zanotuj()
        return {powtorzenie:true}
      }
      if(zamiast){
        przejmij(k,m,{...w,...(watpliwy?{doWyjasnienia:true}:{})},m.wpisy.filter(x=>pokrycie(w,x)).map(opisWpisu))
        zanotuj()
        return {powtorzenie:false}
      }
      const decyzja=osobnyTrening(m,w,osobny)
      zapisz(k,{...w,nazwa:'',odbiorca:p.odbiorcaOceny(s,k.konto),wersja:1,typ:'import',aktywny:true,...(watpliwy?{doWyjasnienia:true}:{}),...decyzja})
      zanotuj()
      return {powtorzenie:false}
    })
  }
  // Próba kontraktu w Convergence, do przyjęcia przez właściciela One. Wyłącznie zaufany adapter hosta, tak jak telefon().
  // Partia zapisuje się w całości albo wcale, razem z tym, co adapter zanotuje w zanotuj(). Zasady dla każdej aktywności:
  //   znany identyfikator nigdy nie tworzy drugiego wpisu,
  //   zmiana u źródła to kolejna rewizja, a start i dzień zostają z pierwszego pomiaru,
  //   decyzja człowieka (poprawka, ukrycie) wygrywa ze źródłem,
  //   nakładanie się z innym wpisem czeka na decyzję zawodnika. Niczego nie łączymy sami.
  function zrodlo(p,s,dostawca,partia,zanotuj=()=>{}){
    wymagaj(ZEWNETRZNE.includes(dostawca)&&Array.isArray(partia)&&partia.length>0&&partia.length<=500)
    return transakcja(p,s,(k,m)=>{
      const odbiorca=p.odbiorcaOceny(s,k.konto),aktywne=m.wpisy.slice()
      const znane=wpisyZrodla(m,dostawca)
      const kolizje=w=>aktywne.filter(x=>!tenSam(w,x)&&pokrycie(w,x)).map(opisPodobnego(w))
      const wyniki=partia.map(({zrodlo:rodzaj,urzadzenie=null,decyzja=null,start:znany=null,prywatny=false,...pomiar})=>{
        const d=dziennik().otworz(k.org,k.konto)
        d.port(rodzaj,dostawca)(pomiar)
        const [w]=d.wpisy(),wersje=w&&znane.get(w.id)?.wersje
        wymagaj(w&&[null,'dzien'].includes(znany)&&typeof prywatny==='boolean')
        // Wpis ze starej aplikacji, w którym zegarek dopisał się do ręcznego, zna dzień, a nie godzinę.
        if(znany)w.start=znany
        const wynik=(stan,dodatek={})=>({id:w.id,stan,...dodatek})
        wymagaj(!decyzja||!wersje&&['osobny','duplikat','nowy'].includes(decyzja.wybor)&&decyzja.dziennik===m.wersja,409)
        if(!wersje){
          const inne=kolizje(w)
          wymagaj(!decyzja||inne.length,409)
          if(decyzja?.wybor==='duplikat')return wynik('duplikat',{kolizje:inne})
          if(decyzja?.wybor==='nowy'){
            przejmij(k,m,w,inne)
            return wynik('duplikat',{kolizje:inne})
          }
          if(inne.length&&!decyzja)return wynik('kolizja',{kolizje:inne})
          const nowy={...w,odbiorca:prywatny?null:odbiorca,wersja:1,typ:'import',aktywny:true,urzadzenie,...(decyzja?{decyzja:{...decyzja,kolizje:inne}}:{})}
          zapisz(k,nowy)
          znane.set(w.id,{id:w.id,n:1,ostatni:1,aktywny:true,wersje:[nowy]})
          aktywne.push(w)
          return wynik('zapisana')
        }
        let z=wersje.at(-1)
        if(!z.aktywny)return wynik('ukryta')
        if(Math.abs(w.utc-wersje[0].utc)>120000)return wynik('inny start')
        // Start i strefa zostają z pierwszego pomiaru, ale człowiek ma wiedzieć, że źródło podaje dziś inne (VI-M11, VI-M12). Od minuty, żeby nie zgłaszać zaokrągleń.
        const inaczej=wersje[0].start!=='dzien'&&(Math.abs(w.utc-wersje[0].utc)>=60000||w.strefa!==wersje[0].strefa)?{start:'inny'}:{}
        if(w.metry===z.metry&&w.czas===z.czas&&w.ruch===z.ruch)return wynik('bez zmian',inaczej)
        if(poprawiony(wersje))return wynik('poprawka człowieka')
        const inne=kolizje({...z,czas:w.czas})
        if(inne.length>kolizje(z).length)return wynik('kolizja',{kolizje:inne})
        const rewizja=(typ,...zmiana)=>{
          z={...z,...poKorekcie(z,typ,...zmiana),poprawkaZrodla:z.wersja+1}
          zapisz(k,z)
        }
        if(w.metry!==z.metry)rewizja('dystans',w.metry)
        if(w.czas!==z.czas||w.ruch!==z.ruch)rewizja('opis',undefined,{nazwa:z.nazwa??'',czas:w.czas,ruch:w.ruch})
        aktywne[aktywne.findIndex(x=>tenSam(x,z))]=z
        znane.set(w.id,{...znane.get(w.id),wersje:[...wersje,z]})
        return wynik('poprawiona',inaczej)
      })
      zanotuj(wyniki)
      return wyniki
    })
  }
  // Wybór osoby przy różnicy ze źródłem. co: usun (trening zniknął albo przestał być biegiem), start (inna chwila), pomiar (źródło ma inne liczby niż
  // poprawka człowieka). Zanim osoba wybierze, dziennik się nie zmienia. zanotuj() zapisuje decyzję adaptera w tej samej transakcji.
  function zmianaZrodla(p,s,dostawca,{id,co,dziennik:wersja,pomiar=null},zanotuj=()=>{}){
    wymagaj(ZEWNETRZNE.includes(dostawca)&&typeof id==='string'&&['usun','start','pomiar'].includes(co)&&(co==='usun')===(pomiar===null))
    return transakcja(p,s,(k,m,stan)=>{
      wymagaj(wersja===m.wersja,409)
      const jest=wpisyZrodla(m,dostawca).get(id)
      wymagaj(jest?.aktywny,409)
      let z=odczyt(k.org,k.konto).findLast(x=>x.dostawca===dostawca&&x.id===jest.id)
      const rewizja=(typ,...zmiana)=>zapisz(k,z={...z,...poKorekcie(z,typ,...zmiana)})
      const liczby=w=>{
        if(w.metry!==z.metry)rewizja('dystans',w.metry)
        if(w.czas!==z.czas||w.ruch!==z.ruch||(w.nazwa??'')!==(z.nazwa??''))rewizja('opis',undefined,{nazwa:w.nazwa??'',czas:w.czas,ruch:w.ruch})
      }
      z={...z,nazwa:z.nazwa??''}
      // Podobny bieg o równe godziny obok nie zajmuje tej pory, więc nie zatrzymuje poprawki startu, którą osoba właśnie wybrała.
      const wolne=w=>{
        const kolizje=m.wpisy.filter(x=>!tenSam(z,x)&&!osobne(z,x)&&!osobne(x,z)&&(co==='start'?pokrycie(w,x)&&(nakladanie(w,x)||!przestawionyZegar(w,x)):start(x)!=='dzien'&&nakladanie(w,x))).map(opisWpisu)
        if(kolizje.length)throw Object.assign(Error('O tej porze jest już inny trening.'),{kod:409,kolizje})
      }
      if(co==='usun')rewizja('wycofaj')
      else if(co==='pomiar'){
        wolne({...z,czas:pomiar.czas})
        liczby({...pomiar,nazwa:z.nazwa})
      }else{
        const {zrodlo:rodzaj,urzadzenie=null,...liczbyZrodla}=pomiar,d=dziennik().otworz(k.org,k.konto),dawny=z,reczne=poprawiony(jest.wersje),nowyId=id+'__'+(jest.ostatni+1)
        wymagaj(nowyId.length<=48,409)
        d.port(rodzaj,dostawca)({...liczbyZrodla,id:nowyId})
        const [w]=d.wpisy(),odbiorca=p.odbiorcaOceny(s,k.konto)
        wymagaj(w)
        wolne(reczne?{...w,czas:z.czas}:w)
        rewizja('wycofaj')
        // Pary, które osoba uznała za osobne treningi, zostają osobne.
        const osobneOd=[...uznaneZaOsobne(dawny),...m.wpisy.filter(x=>!tenSam(x,dawny)&&osobne(x,dawny)).map(opisWpisu)]
        z={...w,nazwa:'',odbiorca:dawny.odbiorca===odbiorca?odbiorca:null,wersja:1,typ:'import',aktywny:true,urzadzenie,przeniesionyZ:dawny.id,
          ...(osobneOd.length?{decyzja:{wybor:'osobny',dziennik:m.wersja,kolizje:osobneOd}}:{})}
        zapisz(k,z)
        // Poprawka człowieka zostaje przy treningu, jako jego kolejna rewizja.
        if(reczne)liczby(dawny)
        if(dawny.przypisanie&&dawny.dzien===z.dzien)zapisz(k,z={...z,typ:'przypisanie',wersja:z.wersja+1,przypisanie:dawny.przypisanie})
        for(const t of PRZY_WPISIE)if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t))
          db.prepare(`UPDATE ${t} SET wpis=? WHERE org=? AND konto=? AND dostawca=? AND wpis=?`).run(nowyId,k.org,k.konto,dostawca,dawny.id)
      }
      zanotuj({reczne:co==='start'&&(z.metry!==pomiar.metry||z.czas!==pomiar.czas||z.ruch!==pomiar.ruch)})
      return {wersja:stan().wersja}
    })
  }
  // Klucz pochodzi z pierwotnego zestawu segmentów. Korekta w dzienniku zachowuje go. zrodlo: skąd był plik (gpx bez znacznika, tcx albo fit).
  function gpx(p,s,q,zrodlo){
    // slad: ślad GPS i licznik zegarka się nie zgadzają (F16, F20). Trasa zostaje w przeglądarce, więc mówi o tym ekran, który ją widział.
    const {osobny,zamiast,wPlikuCm,slad,...reszta}=q??{}
    wymagaj(slad===undefined||['fit','tcx'].includes(zrodlo)&&slad===true)
    wymagaj([undefined,true].includes(zamiast)&&!(zamiast&&osobny))
    wymagaj(wPlikuCm===undefined||zrodlo==='fit'&&Number.isSafeInteger(wPlikuCm)&&wPlikuCm>0&&wPlikuCm<=1e9)
    wymagaj(Object.keys(reszta).sort().join()==='lapy,potwierdzam,wersja'&&q.potwierdzam===true&&Number.isSafeInteger(q.wersja)&&[undefined,true].includes(osobny))
    return transakcja(p,s,(k,m,stan)=>{
      sprawdz(k)
      let wynik
      try{wynik=zrodlo==='fit'?podsumujFit(q.lapy):podsumujGpx(q.lapy)}catch{wymagaj(false)}
      const {utc,metry,czas,ms,cm,lukaMs,ruch=null}=wynik
      wymagaj(utc+ms<=Date.now())
      const id=createHash('sha256').update(JSON.stringify(q.lapy)).digest('hex').slice(0,48)
      const d=dziennik().otworz(k.org,k.konto)
      d.port('recznie','gpx')({id,utc,metry,czas,ruch,strefa:'Europe/Warsaw'})
      const [w]=d.wpisy()
      const istnieje=m.historia.find(x=>tenSam(x,w))
      if(istnieje){
        wymagaj(istnieje.wersje.at(-1).aktywny,409)
        // Plik zapisany, zanim One sprawdzało ślad, dostaje znak przy ponownym dodaniu. Dystans podany później przez osobę zostaje jej decyzją.
        const z=odczyt(k.org,k.konto).findLast(x=>tenSam(x,w))
        if(slad&&!z.doWyjasnienia&&!istnieje.wersje.some(x=>x.typ==='dystans'))zapisz(k,{...z,typ:'dystans',wersja:z.wersja+1,nazwa:z.nazwa??'',doWyjasnienia:true,poprawkaZrodla:z.wersja+1})
        return {id,powtorzenie:true}
      }
      wymagaj(q.wersja===m.wersja,409)
      if(zamiast){
        przejmij(k,m,{...w,lukaMs,...(slad?{doWyjasnienia:true}:{}),...(zrodlo?{zrodloImportu:zrodlo}:{})},m.wpisy.filter(x=>pokrycie(w,x)).map(opisWpisu))
        return {id,powtorzenie:false,zamiast:true}
      }
      zapisz(k,{...w,...(zrodlo?{zrodloImportu:zrodlo}:{}),nazwa:'',odbiorca:p.odbiorcaOceny(s,k.konto),wersja:1,typ:'import',aktywny:true,...osobnyTrening(m,w,osobny),
        pochodzenie:zrodlo==='fit'?'FIT · zapis zegarka potwierdzony ręcznie':zrodlo==='tcx'?'TCX · szacunek potwierdzony ręcznie':'GPX · szacunek potwierdzony ręcznie',cm,ms,lukaMs,segmenty:q.lapy.length,...(wPlikuCm!==undefined&&wPlikuCm!==cm?{wPlikuCm}:{}),...(slad?{doWyjasnienia:true}:{})})
      wymagaj(stan().wpisy.filter(x=>tenSam(x,w)).length===1,409)
      return {id,powtorzenie:false}
    })
  }
  // Ręczny wpis nie potwierdza pomiaru ani nie przyjmuje właściciela z formularza.
  function reczny(p,s,q,zrodlo){
    const {osobny,rodzaj,odcinkiReczne,ruch=null,...reszta}=q??{}
    wymagaj(rodzaj===undefined||BIEGI.includes(rodzaj))
    wymagaj(Object.keys(reszta).sort().join()==='czas,metry,potwierdzam,utc,wersja'&&q.potwierdzam===true&&[undefined,true].includes(osobny))
    const {utc,metry,czas,wersja}=q
    wymagaj(ruch===null||Number.isSafeInteger(ruch)&&ruch>=0&&ruch<=czas)
    wymagaj([utc,metry,czas,wersja].every(Number.isSafeInteger)&&wersja>=0&&metry>0&&metry<=10000000&&
      czas>0&&czas<=172800&&utc>=Date.UTC(2000,0,1)-3600000&&utc+czas*1000<=Date.now())
    let seria
    if(odcinkiReczne!==undefined){
      try{seria=odcinki(odcinkiReczne,{metry,czas}).wiersze}catch{wymagaj(false)}
    }
    return transakcja(p,s,(k,m,stan)=>{
      const id=createHash('sha256').update(JSON.stringify([utc,metry,czas])).digest('hex').slice(0,48)
      const d=dziennik().otworz(k.org,k.konto)
      d.port('recznie','reczny')({id,utc,metry,czas,ruch,strefa:'Europe/Warsaw'})
      const [w]=d.wpisy()
      const znany=m.historia.find(x=>tenSam(x,w))
      if(znany){
        if(ruch!==null)wymagaj(znany.wersje.at(-1).ruch===ruch,409)
        if(seria)wymagaj(JSON.stringify(znany.wersje.at(-1).odcinkiReczne)===JSON.stringify(seria),409)
        wymagaj(znany.wersje.at(-1).aktywny,409)
        // RC3-06: ten sam bieg z innym rodzajem. Niczego nie zmieniamy i nie przemilczamy: różnica wraca, a zmianę potwierdza osoba poleceniem rodzajBiegu.
        const oznaczenie=rodzaj&&db.prepare("SELECT rodzaj,wersja FROM rodzaje_biegow WHERE org=? AND konto=? AND dostawca='reczny' AND wpis=? ORDER BY wersja DESC LIMIT 1").get(k.org,k.konto,id)
        return {id,powtorzenie:true,...(rodzaj&&oznaczenie?.rodzaj!==rodzaj?{roznica:{rodzaj:{jest:oznaczenie?.rodzaj??null,podany:rodzaj,wersja:oznaczenie?.wersja??0}}}:{})}
      }
      wymagaj(wersja===m.wersja,409)
      zapisz(k,{...w,...(zrodlo==='ocr'?{zrodloImportu:'ocr'}:{}),...(seria?{odcinkiReczne:seria}:{}),nazwa:'',odbiorca:p.odbiorcaOceny(s,k.konto),wersja:1,typ:'import',aktywny:true,...osobnyTrening(m,w,osobny)})
      wymagaj(stan().wpisy.filter(x=>tenSam(x,w)).length===1,409)
      // Brak odpowiedzi HTTP nie może rozdzielić wpisu od jego rodzaju.
      if(rodzaj)db.prepare(`INSERT INTO rodzaje_biegow(org,konto,dostawca,wpis,wersja,rodzaj,zapisano)
        VALUES(?,?,'reczny',?,1,?,?)`).run(k.org,k.konto,id,rodzaj,Date.now())
      return {id,powtorzenie:false}
    })
  }
  // Tę samą listę wyliczamy podczas wyświetlenia i pod blokadą zapisu.
  function wybory(p,s,plan,m=p.wykonaj(s,'porownaj',{})){
    if(!plan||m.para||!m.wpisy.length)return []
    const {org,konto}=p.kontekst(s)
    const odbiorca=p.odbiorcaOceny(s,konto)
    if(!odbiorca)return []
    const daty=[...new Set(m.wpisy.map(w=>kluczDnia(new Date(w.utc).toISOString())))]
    const dni=kalendarzBiegow(plan)({org,konto,daty})?.plany??[]
    const wpisy=m.wpisy.map(w=>w.odbiorca===odbiorca?w:{...w,bieg:null,przypisanie:null})
    const poDacie=new Map()
    for(const b of dni){
      if(!poDacie.has(b.date))poDacie.set(b.date,[])
      poDacie.get(b.date).push(b)
    }
    const wynik=zestaw(dni,wpisy)
    const zajete=new Map()
    wynik.forEach((w,i)=>{
      if(w.domkniecie&&(w.dostawca==='fit'||w.decyzja==='wybrano'))zajete.set(w.domkniecie,i)
    })
    const stan=createHash('sha256').update(JSON.stringify([org,konto,odbiorca,p.okresPlanu(s),plan.wersja,m.wersja])).digest('hex')
    const opcje=[]
    wpisy.forEach((w,i)=>{
      if(w.odbiorca!==odbiorca||(w.rodzaj??'bieg')!=='bieg'||!['reczny','telefon','gpx','intervals','biegamy'].includes(w.dostawca))return
      const tegoDnia=poDacie.get(wynik[i].data)??[]
      if(tegoDnia.length<2&&!Object.hasOwn(w,'przypisanie'))return
      const wolne=tegoDnia.filter(b=>!zajete.has(b.id)||zajete.get(b.id)===i)
      opcje.push({dostawca:w.dostawca,id:w.id,utc:start(w)==='dzien'?null:w.utc,wersja:m.wersja,stan,
        plany:wolne.map(b=>Number(b.id.slice(5)))})
    })
    return opcje
  }
  function popraw(p,s,q){
    return transakcja(p,s,(k,m)=>{
      wymagaj(q.wersja===m.wersja,409)
      if(q.operacja==='przypisz'){
        wymagaj(Object.keys(q).sort().join()==='dostawca,id,operacja,plan,stan,wersja'&&
          (q.plan===null||Number.isSafeInteger(q.plan)))
        const plan=terminy.czytaj(p,s)
        const opcja=wybory(p,s,plan,m).find(w=>tenSam(w,q))
        wymagaj(opcja&&opcja.stan===q.stan&&(q.plan===null||opcja.plany.includes(q.plan)),409)
        const w=odczyt(k.org,k.konto).findLast(x=>tenSam(x,q))
        wymagaj(w?.aktywny,409)
        const b=plan.plan.find(x=>x.id===q.plan)
        const przypisanie=b?{id:b.id,wersja:b.wersja,okres:p.okresPlanu(s)}:null
        if(JSON.stringify(w.przypisanie)===JSON.stringify(przypisanie))return {wersja:m.wersja}
        zapisz(k,{...w,typ:'przypisanie',wersja:w.wersja+1,przypisanie})
        return {wersja:m.wersja+1}
      }
      // Osoba zna trasę i potwierdza dystans z licznika. Zdejmuje to tylko wątpliwość, więc liczby, start i przypisanie do planu zostają te same.
      // W dzienniku to zwykła rewizja „dystans”: starsze wydanie i społeczność czytają ją jak dotąd.
      if(q.operacja==='potwierdz'){
        wymagaj(Object.keys(q).sort().join()==='dostawca,id,operacja,wersja')
        const w=odczyt(k.org,k.konto).findLast(x=>tenSam(x,q))
        wymagaj(w?.aktywny&&w.doWyjasnienia,409)
        const {doWyjasnienia,...pewny}=w
        zapisz(k,{...pewny,nazwa:w.nazwa??'',typ:'dystans',wersja:w.wersja+1,wyjasniono:true})
        return {wersja:m.wersja+1}
      }
      const pole=q.operacja==='opis'?'opis':q.operacja==='dystans'?'metry':null,{osobny,...reszta}=q
      wymagaj(Object.keys(reszta).sort().join()===['id','dostawca','operacja','wersja',...(pole?[pole]:[])].sort().join()&&
        (osobny===undefined||osobny===true&&q.operacja==='przywroc'))
      const w=odczyt(k.org,k.konto).findLast(x=>tenSam(x,q))
      wymagaj(w&&(w.dostawca==='reczny'||['telefon','gpx',...ZEWNETRZNE].includes(w.dostawca)))
      let z
      try{z=poKorekcie(w,q.operacja,q.metry,q.opis)}catch{wymagaj(false,409)}
      wymagaj(w.aktywny?q.operacja!=='przywroc':q.operacja==='przywroc',409)
      if(w.dostawca==='reczny'&&z.aktywny)wymagaj(z.metry>0&&z.czas<=172800&&w.utc+z.czas*1000<=Date.now())
      const nowy={...w,...z,nazwa:q.opis?.nazwa??w.nazwa??'',wersja:w.wersja+1}
      // Dystans podany przez człowieka to już jego decyzja, a nie sprzeczny odczyt.
      if(q.operacja==='dystans'){delete nowy.doWyjasnienia;nowy.poprawiono=true}
      if(nowy.odcinkiReczne&&nowy.aktywny){
        try{odcinki(nowy.odcinkiReczne,nowy)}catch{wymagaj(false,409)}
      }
      // Treningi, które osoba uznała za osobne, nie blokują się nawzajem. Każde inne nakładanie w czasie nadal jest odmową. Poprawka
      // dystansu, po której bieg tylko przypomina wpis znany z samej daty, jest decyzją zawodnika. Przywracany wpis to to samo pytanie co nowy.
      // Przywrócony bieg nie odbiera jednostki planu, którą zawodnik oddał w międzyczasie innemu biegowi.
      if(q.operacja==='przywroc'){
        Object.assign(nowy,osobnyTrening(m,nowy,osobny))
        if(nowy.przypisanie&&m.wpisy.some(x=>x.przypisanie&&JSON.stringify(x.przypisanie)===JSON.stringify(nowy.przypisanie)))nowy.przypisanie=null
      }else wymagaj(!m.wpisy.some(x=>!tenSam(w,x)&&[w,x].every(y=>start(y)!=='dzien')&&nakladanie(nowy,x)&&!osobne(w,x)&&!osobne(x,w)),409)
      zapisz(k,nowy)
      return {wersja:m.wersja+1}
    })
  }
  const zapamietaj=db.prepare('INSERT INTO decyzje_fit VALUES(?,?,?,?,?)')
  const pokwitowanie=db.prepare('SELECT podpis,wynik FROM decyzje_fit WHERE org=? AND konto=? AND klucz=?')
  const poprzednia=db.prepare(`SELECT wynik FROM decyzje_fit WHERE org=? AND konto=?
    AND json_extract(wynik,'$.id')=? AND json_extract(wynik,'$.wersja')=? LIMIT 1`)
  function zatwierdz(p,s,ref,potwierdz,wybor=null){
    wymagaj(ref&&Object.keys(ref).sort().join()==='id,klucz,plan,wersja'&&
      typeof ref.id==='string'&&/^[a-f0-9]{64}$/.test(ref.id)&&
      typeof ref.klucz==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(ref.klucz)&&
      [ref.plan,ref.wersja].every(x=>Number.isSafeInteger(x)&&x>0)&&typeof potwierdz==='function')
    return transakcja(p,s,(k,m,stan)=>{
      const w=terminy.partiaDziennika(p,s,ref)
      sprawdz(k)
      const args=[k.org,k.konto],klucz=[...args,(wybor?'rozstrzygnijFit/':'zatwierdzImport/')+ref.klucz]
      const podpis=JSON.stringify([ref.id,ref.plan,ref.wersja,wybor])
      const zapis=pokwitowanie.get(...klucz)
      wymagaj(!zapis||zapis.podpis===podpis,409)
      const wczesniej=zapis??poprzednia.get(...args,w.id,w.partia)
      if(wczesniej){
        const wynik=JSON.parse(wczesniej.wynik)
        const aktywny=m.wpisy.find(x=>x.id===wynik.wpis&&x.dostawca===wynik.dostawca)
        wymagaj(aktywny&&(!wybor||zapis)&&m.wersja>=wynik.dziennik,409)
        wymagaj(wynik.stan==='duplikat'?pokrycie(w,aktywny):aktywny.partia===w.partia,409)
        if(!zapis)zapamietaj.run(...klucz,podpis,wczesniej.wynik)
        return wynik
      }
      const stary=m.historia.find(x=>tenSam(w,x))?.wersje.at(-1)
      const kolizje=m.wpisy.filter(x=>!tenSam(w,x)&&pokrycie(w,x))
      // Ultra bywa w dzienniku w kilku częściach. Wersja dziennika poświadcza, że osoba widziała je wszystkie, a wskazuje jedną z nich.
      const inny=kolizje.find(x=>wybor?.dostawca===x.dostawca&&wybor.wpis===x.id)
      wymagaj(wybor?inny&&wybor.dziennik===m.wersja:!kolizje.length,409)
      if(kolizje.length>1)wybor={...wybor,kolizje:kolizje.map(opisWpisu)}
      const duplikat=['duplikat','nowy'].includes(wybor?.wybor)
      wymagaj(!duplikat||!stary?.aktywny,409)
      if(!duplikat){
        const odbiorca=p.odbiorcaOceny(s,k.konto)
        // Ten sam dystans, który osoba już potwierdziła. Inne przypisanie odcinków nie pyta drugi raz.
        if(w.doWyjasnienia&&stary?.wyjasniono&&stary.metry===w.metry){delete w.doWyjasnienia;w.wyjasniono=true}
        zapisz(k,{...w,nazwa:'',odbiorca:stary&&stary.odbiorca!==odbiorca?null:odbiorca,wersja:(stary?.wersja??0)+1,aktywny:true,
          typ:stary?'korekta FIT':'import',decyzja:wybor})
      }
      if(wybor?.wybor==='nowy')przejmij(k,m,w,kolizje.map(opisWpisu))
      const cel=duplikat?inny:w
      const po=stan()
      wymagaj(!po.para&&po.wpisy.filter(x=>tenSam(x,cel)).length===1&&
        po.historia.find(x=>tenSam(x,cel))?.wersje.at(-1)?.aktywny,409)
      const wynik={id:w.id,plan:w.plan,wersja:w.partia,stan:duplikat?'duplikat':'zatwierdzona',
        dostawca:cel.dostawca,wpis:cel.id,dziennik:po.wersja}
      zapamietaj.run(...klucz,podpis,JSON.stringify(wynik))
      return wynik
    },()=>{
      const wynik=potwierdz()
      sprawdz(p.kontekst(s))
      return wynik
    })
  }
  // Odpowiedź zawodnika na pytanie o powtórzenia w historii. Wpis uznany za powtórzenie znika odwracalnie, a zmieniona odpowiedź go przywraca.
  // Wpis z planem wycofuje się tylko przez przypisanie w planie. zanotuj() zapisuje odpowiedź w tej samej transakcji.
  function powtorzenia(p,s,{wersja,wycofaj,przywroc},zanotuj){
    return transakcja(p,s,(k,m)=>{
      wymagaj(wersja===m.wersja,409)
      for(const [lista,typ] of [[wycofaj,'wycofaj'],[przywroc,'przywroc']])for(const q of lista){
        const w=odczyt(k.org,k.konto).findLast(x=>tenSam(x,q))
        wymagaj(w&&w.dostawca!=='fit',409)
        if(w.aktywny===(typ==='wycofaj'))zapisz(k,{...w,...poKorekcie(w,typ),nazwa:w.nazwa??'',...(typ==='przywroc'?osobnyTrening(m,w,true):{})})
      }
      return zanotuj()
    })
  }
  function rozstrzygnij(p,s,q){
    const {dziennik,wybor,dostawca,wpis,...ref}=q
    wymagaj(['osobny','duplikat','nowy'].includes(wybor)&&typeof wpis==='string'&&typeof dostawca==='string')
    return zatwierdz(p,s,ref,()=>{},{dziennik,wybor,dostawca,wpis})
  }
  function wycofaj(org,konto,id,partia){
    const w=odczyt(org,konto).findLast(x=>x.dostawca==='fit'&&x.id===id)
    if(w?.aktywny)zapisz({org,konto},{...w,nazwa:w.nazwa??'',typ:'wycofaj',aktywny:false,wersja:w.wersja+1,wycofanoW:partia})
  }
  function podglad(p,s,ref){
    wymagaj(ref&&Object.keys(ref).sort().join()==='id,plan,wersja')
    const k=p.kontekst(s)
    const w=terminy.partiaDziennika(p,s,ref)
    const m=p.wykonaj(s,'porownaj',{})
    wymagaj(!m.para,409)
    const wpis=m.wpisy.find(x=>tenSam(x,w))
    const decyzja=poprzednia.get(k.org,k.konto,w.id,w.partia)
    const kolizje=m.wpisy.filter(x=>!tenSam(w,x)&&pokrycie(w,x))
    const wynik=decyzja&&JSON.parse(decyzja.wynik)
    if(wynik)wymagaj(wynik.stan==='duplikat'?
      kolizje.some(x=>x.id===wynik.wpis&&x.dostawca===wynik.dostawca):wpis?.partia===w.partia,409)
    return {dziennik:m.wersja,stan:wynik?wynik.stan:wpis?'korekta':'nowy',
      kolizje:kolizje.map(opisPodobnego(w)),...(kolizje.length&&!wynik&&!wpis?{podpowiedz:podpowiedz(p,s,w,kolizje.map(opisWpisu))}:{})}
  }
  function port(p){
    return {kontekst:s=>p.kontekst(s),wykonaj:(...args)=>p.wykonaj(...args),
      zatwierdz:(s,ref,potwierdz)=>zatwierdz(p,s,ref,potwierdz)}
  }
  const ostatni=db.prepare("SELECT zapis FROM przyjete_importy WHERE org=? AND konto=? AND dostawca='fit' AND id=? ORDER BY wersja DESC LIMIT 1")
  function wlasny(org,konto,id){
    const w=ostatni.get(org,konto,id)
    return w&&JSON.parse(w.zapis)
  }
  return {wybory,wlasny,odczyt,podpowiedz,telefon,gpx,reczny,zrodlo,zmianaZrodla,wpisyZrodla,popraw,port,podglad,rozstrzygnij,powtorzenia,wycofaj}
}
