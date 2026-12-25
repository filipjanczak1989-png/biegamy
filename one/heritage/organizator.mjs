import {panorama} from './dzielnice.mjs'
import {sumaPoUsunieciu} from './miasto-one.mjs'
import {rozlicz} from '../akcje.mjs'
import {odczytAkcji} from './akcje.mjs'
import {wymagaj} from './reguly.mjs'

// Wyłącznie zaufany operator. Katalog i uchwyty są poza HTTP, z aktualną zgodą
// na udział publiczny. Konto jest ustalane przez port aktywności One.
const klucz=x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x)
function nazwa(x){
  wymagaj(typeof x==='string'&&x.trim()&&x.length<=96&&!/[<>\p{Cc}\p{Cf}]/u.test(x))
  return x
}
const km=m=>(m/1000).toLocaleString('pl-PL')+' km'
const kwota=g=>(g/100).toLocaleString('pl-PL',{style:'currency',currency:'PLN'})
const budynki=['brama-start-meta','szkola','domek-urodzinowy','ulica-zbudowana']
export function organizator(db,{katalog,odczyt,zegar=Date.now}){
  const {suma}=sumaPoUsunieciu(db)
  function znajdz(id){
    const lista=katalog().filter(e=>e.id===id)
    const e=lista[0]
    if(lista.length!==1||!klucz(id)||e.publiczna!==true||e.zatwierdzone!==true)return null
    wymagaj(klucz(e.org)&&Number.isSafeInteger(e.wersja)&&e.wersja>0)
    return e
  }

  // Zamknięcie to decyzja operatora. GET nie może utrwalić niepełnego wyniku.
  db.exec('CREATE TABLE IF NOT EXISTS heritage_ulice_publiczne(org TEXT,id TEXT,nazwa TEXT,html TEXT,PRIMARY KEY(org,id))')
  const arch=db.prepare('SELECT nazwa,html FROM heritage_ulice_publiczne WHERE org=? AND id=?')
  function zamknij(id){
    const e=znajdz(id)
    wymagaj(e&&e.okno.zamknieta===true&&Number.isSafeInteger(e.metryKoncowe)&&e.metryKoncowe>=0)
    db.exec('SAVEPOINT koniec_ulicy')
    try{
      const html=arch.get(e.org,id)?.html??renderuj(e)
      db.prepare('INSERT OR IGNORE INTO heritage_ulice_publiczne VALUES (?,?,?,?)').run(e.org,id,e.nazwa,html)
      db.exec('RELEASE koniec_ulicy')
    }catch(err){
      db.exec('ROLLBACK TO koniec_ulicy; RELEASE koniec_ulicy')
      throw err
    }
  }
  function strona(id){
    const e=znajdz(id)
    if(!e)return null
    const historia=arch.get(e.org,id)
    if(historia)return historia.html
    if(rozlicz(e.okno,[],zegar()).stan==='archiwum')return null
    return renderuj(e)
  }
  function renderuj(e){
    const {id,okno:o}=e
    wymagaj([o.start,o.koniec].every(x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)))
    wymagaj(Number.isSafeInteger(o.limitM)&&o.limitM>0&&Number.isSafeInteger(o.celM)&&o.celM>0)
    const grupy=new Map()
    for(const g of e.druzyny){
      wymagaj(klucz(g.id)&&!grupy.has(g.id))
      grupy.set(g.id,{opis:nazwa(g.nazwa)+(g.firma?' · '+nazwa(g.firma):''),n:0,m:0})
    }
    let starty=0
    const teraz=zegar()
    const stan=rozlicz(o,[],teraz).stan
    const uczestnicy=stan==='otwarte'?[...e.uczestnicy]:[]
    const migawka={id,org:e.org,wersja:e.wersja,okno:o,zatwierdzone:true,progi:e.progi,metryKoncowe:e.metryKoncowe,uczestnicy}
    const raport=odczytAkcji(db,{wydarzenie:()=>migawka,odczyt,zegar:()=>teraz})
    const wynik=raport(id,metry=>{
      for(const [i,m] of metry.entries()){
        const u=uczestnicy[i]
        wymagaj(u.publikacja===true&&(u.akcja===undefined||u.akcja===id))
        if(u.bieg===true&&m>=e.dystansM)starty++
        if(u.druzyna==null)continue
        const g=grupy.get(u.druzyna)
        wymagaj(g)
        g.n++
        g.m+=m
      }
    })
    wymagaj(stan===rozlicz(o,[],zegar()).stan)
    if(o.zamknieta)wymagaj(wynik.stan==='archiwum'&&wynik.metry===e.metryKoncowe)
    wymagaj(znajdz(id)?.wersja===e.wersja&&Number.isSafeInteger(e.dystansM)&&e.dystansM>0)
    const otwarte=wynik.stan==='otwarte'
    // Przy małej grupie nie pokazujemy podziału, również przez odejmowanie.
    const anonim=suma(e.org,id)
    const jawne=otwarte&&uczestnicy.length+anonim.n>=3
    const metry=otwarte?(jawne?wynik.metry:null):wynik.metry
    wymagaj(metry===null||Number.isSafeInteger(metry))
    const tablica=uczestnicy.filter(u=>u.tablica===true).map(u=>nazwa(u.alias)).slice(0,40)
    const czlonkowie=[...grupy.values()]
    const reszta=uczestnicy.length-czlonkowie.reduce((n,g)=>n+g.n,0)
    // Suma obejmuje też wkład osób, które usunęły konto. Razem z podziałem dałaby ich kilometry przez odejmowanie.
    const podzial=jawne&&!wynik.odeszli&&!anonim.n&&czlonkowie.every(g=>g.n>=3)&&(reszta===0||reszta>=3)
    const sponsorzy=e.sponsorzy.map(s=>{
      wymagaj([s.groszeKm,s.limitGr].every(x=>Number.isSafeInteger(x)&&x>=0))
      const tekst=(s.tablica===true?nazwa(s.nazwa):'Sponsor anonimowy')+' · '+kwota(s.groszeKm)+'/km · do '+kwota(s.limitGr)
      if(metry===null)return tekst
      const gr=BigInt(metry)*BigInt(s.groszeKm)/1000n
      return tekst+' · deklaracja '+kwota(gr>BigInt(s.limitGr)?s.limitGr:Number(gr))
    })
    const postep=metry===null?0:Math.min(4,Math.floor(metry*4/o.celM))
    const etapy=['Park','Stadion','Dom pomocy','Dzielnica sportowa']
    const inwestycje=etry=>etry.map((opis,i)=>'<li>'+opis+' · '+km(Math.ceil((i+1)*o.celM/4))+' · '+(i<postep?'osiągnięto':'w planie')+'</li>').join('')
    return '<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Miasto Dobra</title><link rel="stylesheet" href="/styl.css"><main>'+
      '<small>MIASTO DOBRA / DANE TESTOWE</small><h1>'+nazwa(e.nazwa)+'</h1><p>'+o.start+' – '+o.koniec+' · '+wynik.stan+'</p>'+
      '<h2>'+(metry===null?'Brak publicznego wyniku':km(metry))+' / '+km(o.celM)+'</h2>'+
      (metry===null?'':'<progress aria-label="Cel ulicy" value="'+metry+'" max="'+o.celM+'"></progress>'+
       '<section class="ulica3" aria-label="Rozbudowa miasta">'+
       panorama(postep)+
       budynki.slice(0,postep).map(b=>'<img width="72" alt="" src="/assets/miasto/'+b+'.webp">').join('')+'</section><p>'+['Wytyczamy ulicę','Dzielnica parkowa','Dzielnica sportowa','Dzielnica pomocy','Miasto zbudowane'][postep]+'</p>')+
      (metry===null?'':'<section><h2>Inwestycje ulicy</h2><ol>'+inwestycje(etapy)+'</ol><p>Dziękujemy za wspólną drogę. Progi odzwierciedlają bieżące korekty do zamknięcia akcji.</p></section>')+
      '<p>Źródło · dziennik One po kwalifikacji przez licznik akcji. World nie zwiększa sumy.</p>'+
      (tablica.length?'<h2>Tablica uczestników</h2><p>'+tablica.join(' · ')+'</p>':'')+
      '<p>Wirtualny bieg etapowy · '+km(e.dystansM)+' z zatwierdzonych aktywności · limit dzienny '+km(o.limitM)+
      (jawne&&uczestnicy.filter(u=>u.bieg===true).length>=3?' · ukończenia '+starty:'')+'</p>'+
      '<h2>Drużyny i firmy</h2>'+czlonkowie.map(g=>'<p>'+g.opis+(podzial?' · '+km(g.m):'')+'</p>').join('')+
      '<details open><summary>Panel partnerów</summary><h2>Deklaracje sponsorów</h2><p>Wpłaty potwierdzone · brak danych. Płatności wyłączone.</p>'+sponsorzy.map(x=>'<p>'+x+'</p>').join('')+'</details></main></html>'
  }
  return {strona,zamknij,lista:org=>katalog().filter(e=>e.org===org&&znajdz(e.id)&&
    (arch.get(org,e.id)||rozlicz(e.okno,[],zegar()).stan!=='archiwum'))
    .map(e=>({id:e.id,nazwa:arch.get(org,e.id)?.nazwa??nazwa(e.nazwa),archiwum:!!arch.get(org,e.id)}))}

}

// Konsola lokalnego operatora. Baza rejestru zawiera wyłącznie publiczne dane
// akcji. Uczestników i ich bieżące zgody dostarcza host przy każdym odczycie.
export function rejestrUlic(db,{uczestnicy,odczyt,zegar=Date.now}){
  db.exec('CREATE TABLE IF NOT EXISTS historia_ulic(id TEXT,wersja INTEGER,dane TEXT NOT NULL,PRIMARY KEY(id,wersja))')
  const ostatnia=db.prepare('SELECT dane FROM historia_ulic WHERE id=? ORDER BY wersja DESC LIMIT 1')
  const lista=db.prepare('SELECT dane FROM historia_ulic JOIN (SELECT id,max(wersja) AS wersja FROM historia_ulic GROUP BY id) USING(id,wersja)')
  const katalog=()=>lista.all().map(r=>{
    const e=JSON.parse(r.dane)
    // Nie odczytuj listy uczestników przy wyświetlaniu spisu wydarzeń.
    return {...e,get uczestnicy(){
      return e.okno.zamknieta?[]:uczestnicy(e.org,e.id)
    }}
  })
  const widok=organizator(db,{katalog,odczyt,zegar})
  function zapisz(e){
    db.exec('SAVEPOINT zmiana_ulicy')
    try{
      const stare=JSON.parse(ostatnia.get(e.id)?.dane??'null')
      wymagaj(klucz(e.org)&&klucz(e.id)&&(!stare||stare.org===e.org)&&e.wersja===(stare?.wersja??0)+1)
      wymagaj(typeof e.publiczna==='boolean'&&typeof e.okno.zamknieta==='boolean'&&typeof e.okno.wystartowala==='boolean')
      const {start,koniec,limitM,celM,wystartowala,zamknieta}=e.okno
      const okno={start,koniec,limitM,celM,wystartowala,zamknieta}
      rozlicz(okno,[],zegar())
      wymagaj(Number.isSafeInteger(celM)&&celM>0&&celM<=1e9&&Number.isSafeInteger(e.dystansM)&&e.dystansM>0)
      const druzyny=e.druzyny.map(g=>{
        wymagaj(klucz(g.id))
        return {id:g.id,nazwa:nazwa(g.nazwa),firma:g.firma?nazwa(g.firma):null}
      })
      wymagaj(new Set(druzyny.map(g=>g.id)).size===druzyny.length)
      const sponsorzy=e.sponsorzy.map(s=>{
        wymagaj([s.limitGr,s.groszeKm].every(n=>Number.isSafeInteger(n)&&n>=0))
        return {tablica:s.tablica===true,nazwa:s.tablica===true?nazwa(s.nazwa):"Sponsor anonimowy",limitGr:s.limitGr,groszeKm:s.groszeKm}
      })
      const dane={id:e.id,org:e.org,nazwa:nazwa(e.nazwa),okno,dystansM:e.dystansM,druzyny,sponsorzy,zatwierdzone:true,
        metryKoncowe:zamknieta?e.metryKoncowe:null}
      if(stare?.okno.zamknieta){
        const {wersja,publiczna,...arch}=stare
        wymagaj(JSON.stringify(arch)===JSON.stringify(dane))
      }else if(zamknieta)wymagaj(e.publiczna&&Number.isSafeInteger(e.metryKoncowe)&&e.metryKoncowe>=0)
      db.prepare('INSERT INTO historia_ulic VALUES (?,?,?)').run(e.id,e.wersja,JSON.stringify({...dane,wersja:e.wersja,publiczna:e.publiczna}))
      if(zamknieta&&e.publiczna)widok.zamknij(e.id)
      db.exec('RELEASE zmiana_ulicy')
    }catch(err){
      db.exec('ROLLBACK TO zmiana_ulicy; RELEASE zmiana_ulicy')
      throw err
    }
  }
  return {zapisz,publiczny:{strona:widok.strona,lista:widok.lista}}
}
