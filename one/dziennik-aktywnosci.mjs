import {createHash} from 'node:crypto'
import {AKTYWNOSCI,BIEGI,GRUPY,zZegarka} from './rodzaje.mjs'

// Fundament pełnego dziennika: rower, siła i pozostałe aktywności oraz rodzaj biegu podany przez zawodnika.
// Osobne tabele. Biegi, ich import i rozstrzyganie powtórzeń zostają tam, gdzie były, a ten moduł tylko je czyta.
// Niczego stąd nie bierze licznik kilometrów, odznaki ani akcje. Formę i obciążenie liczy forma.mjs.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź trening.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const dzis=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const data=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&new Date(d+'T00:00:00Z').toJSON()?.slice(0,10)===d
const nrWpisu=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const numerDawnej=(org,trening)=>createHash('sha256').update('aktywnosc\n'+org+'\n'+trening).digest('hex').slice(0,32)

export function dziennikAktywnosci(db){
  db.exec(`CREATE TABLE IF NOT EXISTS aktywnosci(
    org TEXT NOT NULL,konto TEXT NOT NULL,id TEXT NOT NULL,wersja INTEGER NOT NULL,rodzaj TEXT NOT NULL,dzien TEXT NOT NULL,
    czas INTEGER NOT NULL,metry INTEGER,zegarek TEXT,aktywna INTEGER NOT NULL,odbiorca TEXT,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,id,wersja)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS rodzaje_biegow(
    org TEXT NOT NULL,konto TEXT NOT NULL,dostawca TEXT NOT NULL,wpis TEXT NOT NULL,wersja INTEGER NOT NULL,rodzaj TEXT NOT NULL,zapisano INTEGER NOT NULL,
    PRIMARY KEY(org,konto,dostawca,wpis)
  ) STRICT`)
  const wszystkie=db.prepare('SELECT * FROM aktywnosci WHERE org=? AND konto=? ORDER BY id,wersja')
  const ostatnia=db.prepare('SELECT * FROM aktywnosci WHERE org=? AND konto=? AND id=? ORDER BY wersja DESC LIMIT 1')
  const dopisz=db.prepare('INSERT INTO aktywnosci VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
  const rodzaje=db.prepare('SELECT dostawca,wpis,wersja,rodzaj FROM rodzaje_biegow WHERE org=? AND konto=?')
  const oznacz=db.prepare('INSERT OR REPLACE INTO rodzaje_biegow VALUES(?,?,?,?,?,?,?)')
  // Tabelę zakłada adapter zegarka. Bez niego jej nie ma. Tutaj wyłącznie odczyt.
  const jestZegarek=()=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='intervals_aktywnosci'").get()
  const zZegara=(org,konto)=>jestZegarek()?db.prepare("SELECT id,dzien,dane FROM intervals_aktywnosci WHERE org=? AND konto=? AND stan='inna' AND brak IS NULL ORDER BY dzien DESC,id").all(org,konto)
    .map(w=>{const d=JSON.parse(w.dane);return {id:w.id,dzien:w.dzien,rodzaj:zZegarka(d.nazwa),czas:d.czas,metry:d.metry||null}}).filter(w=>w.rodzaj&&w.czas>0):[]
  // Podobne wpisy z poprzedniej aplikacji (convergence/dawne.mjs) czekają na decyzję tak samo jak treningi z zegarka.
  const jestDawna=()=>!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='dawne'").get()
  const zDawnejHistorii=(org,konto)=>jestDawna()?db.prepare("SELECT json_extract(dane,'$.aktywnosc') AS a FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND stan='aktywnosc-podobna' ORDER BY dzien DESC,id").all(org,konto)
    .map(w=>{const {klucz,...a}=JSON.parse(w.a);return {id:klucz,...a,metry:a.metry??null,dawna:true}}):[]
  function transakcja(fn){
    db.exec('BEGIN IMMEDIATE')
    try{
      const wynik=fn()
      db.exec('COMMIT')
      return wynik
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function zawodnik(p,s){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    return k
  }
  // Najnowsza wersja każdej aktywności, w kształcie wpisu dziennika.
  function lista(org,konto){
    const m=new Map()
    for(const w of wszystkie.all(org,konto))m.set(w.id,w)
    return [...m.values()].map(w=>({dostawca:'aktywnosc',id:w.id,dzien:w.dzien,utc:Date.parse(w.dzien+'T12:00:00Z'),start:'dzien',metry:w.metry,czas:w.czas,ruch:null,
      grupa:AKTYWNOSCI[w.rodzaj].grupa,rodzaj:w.rodzaj,rewizja:w.wersja,zegarek:w.zegarek,aktywna:w.aktywna===1,odbiorca:w.odbiorca,zapisano:w.zapisano}))
  }
  function oznaczenia(org,konto){
    return new Map(rodzaje.all(org,konto).map(w=>[w.dostawca+'/'+w.wpis,{rodzaj:w.rodzaj,rewizja:w.wersja}]))
  }
  // Aktywności, które zegarek przysłał, a zawodnik jeszcze o nich nie zdecydował. Widzi je tylko on.
  function propozycje(org,konto,moje=lista(org,konto)){
    const wziete=new Set(moje.map(w=>w.zegarek).filter(Boolean))
    return [...zZegara(org,konto),...zDawnejHistorii(org,konto)].filter(w=>!wziete.has(w.id))
      .map(w=>({...w,podobna:moje.some(m=>m.aktywna&&m.dzien===w.dzien&&m.grupa===AKTYWNOSCI[w.rodzaj].grupa)}))
  }
  // Treningi z poprzedniej aplikacji. Klucz źródła mówi, że to ten sam trening, także gdy przysłał go zegarek. Zmiana zrobiona w One ma pierwszeństwo,
  // a taki sam rodzaj tego samego dnia, wpisany ręką w One, zostaje propozycją: o powtórzeniu decyduje osoba. zanotuj: stan w dawnej historii.
  function zDawnych(p,s,treningi,zanotuj){
    const k=p.kontekst(s),odbiorca=p.odbiorcaOceny(s,k.konto),tresc=w=>JSON.stringify([w.rodzaj,w.dzien,w.czas,w.metry??null])
    return transakcja(()=>{
      const moje=lista(k.org,k.konto),poKluczu=new Map(moje.filter(w=>w.zegarek).map(w=>[w.zegarek,w])),zReki=new Set(moje.filter(w=>w.aktywna&&!w.zegarek).map(w=>w.dzien+w.rodzaj)),wynik={zapisane:0,poprawione:0,podobne:0,byly:0}
      for(const {trening,dawna=null,...w} of treningi){
        const ten=poKluczu.get(w.klucz)
        if(!ten&&zReki.has(w.dzien+w.rodzaj)){wynik.podobne++;zanotuj(trening,'aktywnosc-podobna');continue}
        const zmieniona=ten?.aktywna&&dawna&&tresc(ten)===tresc(dawna)&&tresc(ten)!==tresc(w)
        if(!ten||zmieniona)dopisz.run(k.org,k.konto,ten?.id??numerDawnej(k.org,trening),(ten?.rewizja??0)+1,w.rodzaj,w.dzien,w.czas,w.metry??null,w.klucz,1,ten?ten.odbiorca:w.prywatny?null:odbiorca,Date.now())
        wynik[!ten?'zapisane':zmieniona?'poprawione':'byly']++
        zanotuj(trening,'aktywnosc')
      }
      return wynik
    })
  }
  const pola=w=>JSON.stringify([w.rodzaj,w.dzien,w.czas,w.metry??null,w.zegarek??null])
  function zapiszWersje(p,s,k,id,wersja,w){
    return transakcja(()=>{
      const stara=ostatnia.get(k.org,k.konto,id)
      // Ponowione żądanie. Dopisanie bez zmian niczego nie tworzy.
      if(stara&&stara.wersja===wersja+1&&stara.aktywna===1&&pola(stara)===pola({...w,zegarek:stara.zegarek}))return {id,nowy:false}
      wymagaj((stara?.wersja??0)===wersja&&(!stara||stara.aktywna===1),409)
      dopisz.run(k.org,k.konto,id,wersja+1,w.rodzaj,w.dzien,w.czas,w.metry??null,stara?.zegarek??w.zegarek??null,1,stara?stara.odbiorca:p.odbiorcaOceny(s,k.konto),Date.now())
      return {id,nowy:true}
    })
  }
  function zapiszAktywnosc(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja','rodzaj','dzien','minuty','metry')&&nrWpisu(q.id)&&Number.isSafeInteger(q.wersja)&&q.wersja>=0)
    wymagaj(typeof q.rodzaj==='string'&&Object.hasOwn(AKTYWNOSCI,q.rodzaj)&&data(q.dzien)&&q.dzien<=dzis())
    wymagaj(Number.isSafeInteger(q.minuty)&&q.minuty>0&&q.minuty<=2880)
    wymagaj(q.metry===null||AKTYWNOSCI[q.rodzaj].metry===true&&Number.isSafeInteger(q.metry)&&q.metry>0&&q.metry<=1000000)
    // Czas z zegarka jest co do sekundy. Poprawka innego pola go nie zaokrągla.
    const stara=ostatnia.get(k.org,k.konto,q.id),czas=stara&&Math.round(stara.czas/60)===q.minuty?stara.czas:q.minuty*60
    return zapiszWersje(p,s,k,q.id,q.wersja,{rodzaj:q.rodzaj,dzien:q.dzien,czas,metry:q.metry})
  }
  // Liczby bierzemy z zapisu zegarka na serwerze, nigdy z żądania. Tętna ani obciążenia nie przenosimy.
  function przyjmijZZegarka(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','zegarek')&&nrWpisu(q.id)&&typeof q.zegarek==='string')
    const jest=lista(k.org,k.konto).find(w=>w.zegarek===q.zegarek)
    if(jest)return {id:jest.id,nowy:false}
    const w=propozycje(k.org,k.konto).find(w=>w.id===q.zegarek)
    wymagaj(w,404)
    if(w.dawna)db.prepare("UPDATE dawne SET stan='aktywnosc' WHERE org=? AND konto=? AND rodzaj='trening' AND stan='aktywnosc-podobna' AND json_extract(dane,'$.aktywnosc.klucz')=?").run(k.org,k.konto,w.id)
    return zapiszWersje(p,s,k,q.id,0,{rodzaj:w.rodzaj,dzien:w.dzien,czas:w.czas,metry:AKTYWNOSCI[w.rodzaj].metry?w.metry:null,zegarek:w.id})
  }
  // Aktywności przyjęte z zegarka: numer u źródła -> czynny wpis i wszystkie jego dawne liczby. Liczby, które wpis już kiedyś miał, nie są zmianą u źródła.
  const odcisk=w=>JSON.stringify([w.rodzaj,w.dzien,w.czas,w.metry??null])
  function zeZrodla(org,konto){
    const m=new Map()
    for(const w of wszystkie.all(org,konto))if(w.zegarek){const x=m.get(w.zegarek);m.set(w.zegarek,{...w,znane:(x?.znane??new Set()).add(odcisk(w))})}
    return new Map([...m].filter(([,w])=>w.aktywna===1))
  }
  // Wybór osoby przy różnicy ze źródłem. w: null usuwa z dziennika (odwracalnie), a liczby ze źródła są kolejną wersją wpisu.
  function zmianaZrodla(p,s,{zegarek,wersja,w},zanotuj=()=>{}){
    const k=zawodnik(p,s)
    return transakcja(()=>{
      const jest=zeZrodla(k.org,k.konto).get(zegarek)
      wymagaj(jest&&jest.wersja===wersja,409)
      const z=w??jest
      dopisz.run(k.org,k.konto,jest.id,jest.wersja+1,z.rodzaj,z.dzien,z.czas,z.metry??null,zegarek,w?1:0,jest.odbiorca,Date.now())
      zanotuj({})
      return {nowy:true}
    })
  }
  function wycofajAktywnosc(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'id','wersja','aktywna')&&nrWpisu(q.id)&&Number.isSafeInteger(q.wersja)&&typeof q.aktywna==='boolean')
    return transakcja(()=>{
      const w=ostatnia.get(k.org,k.konto,q.id)
      wymagaj(w,404)
      if(w.wersja===q.wersja+1&&(w.aktywna===1)===q.aktywna)return {nowy:false}
      wymagaj(w.wersja===q.wersja&&(w.aktywna===1)!==q.aktywna,409)
      dopisz.run(k.org,k.konto,w.id,w.wersja+1,w.rodzaj,w.dzien,w.czas,w.metry,w.zegarek,q.aktywna?1:0,w.odbiorca,Date.now())
      return {nowy:true}
    })
  }
  function rodzajBiegu(p,s,q){
    const k=zawodnik(p,s)
    wymagaj(klucze(q,'dostawca','id','rodzaj','wersja')&&BIEGI.includes(q.rodzaj)&&Number.isSafeInteger(q.wersja)&&q.wersja>=0)
    return transakcja(()=>{
      wymagaj(p.wykonaj(s,'porownaj',{}).wpisy.some(w=>w.dostawca===q.dostawca&&w.id===q.id),404)
      const byl=oznaczenia(k.org,k.konto).get(q.dostawca+'/'+q.id)
      if(byl?.rewizja===q.wersja+1&&byl.rodzaj===q.rodzaj)return {nowy:false}
      wymagaj((byl?.rewizja??0)===q.wersja,409)
      oznacz.run(k.org,k.konto,q.dostawca,q.id,q.wersja+1,q.rodzaj,Date.now())
      return {nowy:true}
    })
  }
  // Tydzień według rodzajów, każdy osobno. Nie ma wspólnej sumy, bo godzina siły i godzina biegu to nie to samo.
  function tydzien(wpisy){
    const d=dzis(),t=new Date(d+'T00:00:00Z'),od=new Date(+t-((t.getUTCDay()+6)%7)*86400000).toISOString().slice(0,10)
    const w=wpisy.filter(x=>x.dzien>=od&&x.dzien<=d)
    return {od,bezRodzaju:w.filter(x=>x.grupa==='bieg'&&!x.rodzaj).length,grupy:Object.fromEntries(Object.keys(GRUPY).map(g=>{
      const z=w.filter(x=>x.grupa===g)
      return [g,{ile:z.length,czas:z.reduce((n,x)=>n+x.czas,0),...(['bieg','rower'].includes(g)?{metry:z.reduce((n,x)=>n+(x.metry??0),0)}:{})}]
    }))}
  }
  return {lista,oznaczenia,propozycje,tydzien,zDawnych,zeZrodla,zmianaZrodla,odcisk,zapiszAktywnosc,przyjmijZZegarka,wycofajAktywnosc,rodzajBiegu}
}
