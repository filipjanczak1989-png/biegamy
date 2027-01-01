import {createHash} from 'node:crypto'
import {sprzedZgody} from './dzien-polski.mjs'
import {zmiana} from './odczucia.mjs'

// Odczucia zawodnika i odpowiedź trenera pod każdym treningiem z dziennika: bieg z zegarka, z pliku, z ręki, z planem i bez planu, rower, siła i pozostałe.
// Kto widzi sam trening, rozstrzygają istniejące bramki One (porownaj, raportBiegu). Tutaj dochodzi wyłącznie rozmowa pod nim.
const STRONA=10
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź trening i wpis.'),{kod})
}
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const bezSterujacych=t=>!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(t)

export function rozmowaTreningu(db,{jednostka},aktywnosci,plan){
  // Każda zmiana to nowa wersja. „dla” wskazuje trenera i okres zgody, więc udostępnienie wygasa razem z nią.
  db.exec(`CREATE TABLE IF NOT EXISTS odczucia_treningu(
    org TEXT NOT NULL,konto TEXT NOT NULL,dostawca TEXT NOT NULL,wpis TEXT NOT NULL,wersja INTEGER NOT NULL,
    feel TEXT NOT NULL,comment TEXT NOT NULL,dla TEXT,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,dostawca,wpis,wersja)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS odpowiedzi_treningu(
    nr INTEGER PRIMARY KEY AUTOINCREMENT,org TEXT NOT NULL,konto TEXT NOT NULL,dostawca TEXT NOT NULL,wpis TEXT NOT NULL,
    wersja INTEGER NOT NULL,trener TEXT NOT NULL,tekst TEXT NOT NULL,czas INTEGER NOT NULL,odczyt INTEGER,
    UNIQUE(org,konto,dostawca,wpis,wersja)
  ) STRICT`)
  const wersje=db.prepare('SELECT wersja,feel,comment,dla,czas FROM odczucia_treningu WHERE org=? AND konto=? AND dostawca=? AND wpis=? ORDER BY wersja DESC')
  const wszystkieWersje=db.prepare('SELECT dostawca,wpis,wersja,feel,comment,dla,czas FROM odczucia_treningu WHERE org=? AND konto=? ORDER BY wersja DESC')
  const wszystkieOdpowiedzi=db.prepare('SELECT dostawca,wpis,nr,wersja,trener,tekst,czas,odczyt FROM odpowiedzi_treningu WHERE org=? AND konto=? ORDER BY nr')
  const dopisz=db.prepare('INSERT INTO odczucia_treningu VALUES(?,?,?,?,?,?,?,?,?)')
  const odpowiedzi=db.prepare('SELECT nr,wersja,trener,tekst,czas,odczyt FROM odpowiedzi_treningu WHERE org=? AND konto=? AND dostawca=? AND wpis=? ORDER BY nr')
  const odpowiedz=db.prepare('INSERT INTO odpowiedzi_treningu(org,konto,dostawca,wpis,wersja,trener,tekst,czas) VALUES(?,?,?,?,?,?,?,?)')
  const nieprzeczytane=db.prepare('SELECT dostawca,wpis FROM odpowiedzi_treningu WHERE org=? AND konto=? AND odczyt IS NULL')
  const przeczytaj=db.prepare('UPDATE odpowiedzi_treningu SET odczyt=? WHERE org=? AND konto=? AND dostawca=? AND wpis=? AND nr<=? AND odczyt IS NULL')
  const poWpisie=l=>{
    const m=new Map()
    for(const {dostawca,wpis,...x} of l){
      const k=dostawca+'/'+wpis
      if(m.has(k))m.get(k).push(x)
      else m.set(k,[x])
    }
    return m
  }
  function transakcja(fn){
    db.exec('BEGIN IMMEDIATE')
    try{
      const wynik=fn()
      db.exec('COMMIT')
      return wynik
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  // Trener dostaje tylko treningi z bieżącego okresu zgody, dokładnie te same, co w raporcie biegów.
  function strona(p,s,cel){
    const k=p.kontekst(s),trener=k.rola==='trener'
    wymagaj(trener||k.rola==='zawodnik',403)
    wymagaj(trener?typeof cel==='string':cel===undefined,403)
    const konto=trener?cel:k.konto,dziennik=p.wykonaj(s,trener?'raportBiegu':'porownaj',trener?{cel}:{})
    // Sama zgoda na plan nie wystarcza. Ekran nie obiecuje, że trener coś zobaczy, dopóki nie może czytać treningów.
    const zakresy=p.zakresyRaportu(s,konto)
    const odbiorca=zakresy.treningi===true?p.odbiorcaOceny(s,konto):null,oznaczenia=aktywnosci.oznaczenia(k.org,konto)
    // Aktywność spoza biegania ma tego samego adresata co bieg: trenera z okresu zgody, w którym powstała.
    const inne=aktywnosci.lista(k.org,konto).filter(w=>!trener||!!odbiorca&&w.odbiorca===odbiorca)
    const biegi=dziennik.wpisy.map(w=>{
      const o=oznaczenia.get(w.dostawca+'/'+w.id)
      return {...w,grupa:'bieg',rodzaj:o?.rodzaj??w.typTreningu??null,skad:o?'zawodnik':w.typTreningu?'plik':null,rewizja:o?.rewizja??0}
    })
    const z={k,trener,konto,wpisy:[...biegi,...inne.filter(w=>w.aktywna)],inne,dziennik,odbiorca,relacja:p.rozmowa(s,konto),
      ukryte:trener&&zakresy.odczucia===false,
      // Ocena zapisana przed ponownym nadaniem zakresu „odczucia” nie wraca do trenera sama. Zawodnik może ją zapisać jeszcze raz.
      odZgody:trener?0:p.chwilaZgody?.(s,konto)??0,pomiarCzeka:p.zasady?.niepewnyPomiar==='czeka',
      odOdczuc:p.poczatekZakresu?.(s,konto,'odczucia')??0}
    // Rodzaj biegu: najpierw słowo zawodnika, potem plik, na końcu jednostka planu, którą ten bieg wykonał, także
    // z planu poprzedniego trenera. Inaczej zostaje nieoznaczony.
    z.slowa=poWpisie(wszystkieWersje.all(k.org,konto))
    z.odpowiedzi=poWpisie(wszystkieOdpowiedzi.all(k.org,konto))
    const zPlanem=plan().projekcja(p,s,z),wynik=plan().licz(zPlanem.wejscie)
    const uzupelnij=rodzaje=>{for(const w of biegi)if(!w.rodzaj&&rodzaje.has(w.dostawca+'/'+w.id))Object.assign(w,{rodzaj:rodzaje.get(w.dostawca+'/'+w.id),skad:'plan'})}
    uzupelnij(wynik.rodzaje)
    uzupelnij(plan().dawneRodzaje(p,s,z))
    return {...z,plan:{...zPlanem,wynik}}
  }
  const klucz=(z,w)=>[z.k.org,z.konto,w.dostawca,w.id]
  // Bieg z pliku FIT przypisany do planu obecnego trenera ma już rozmowę przy odcinkach. Druga obok niej tylko by myliła.
  const przyOdcinkach=(z,w)=>{
    const b=w.dostawca==='fit'&&w.trener===z.relacja&&jednostka(z.k.org,z.konto,w.trener,w.plan)
    return b?.odcinki&&b.decyzja!=='odwołano'?{...b,wersja:w.plan}:null
  }
  const znacznik=(kl,n)=>createHash('sha256').update(JSON.stringify([...kl,n.wersja,n.czas,n.dla])).digest('hex')
  function rozmowa(z,w){
    const kl=klucz(z,w),wpis=w.dostawca+'/'+w.id,lista=z.slowa.get(wpis)??[],odp=z.odpowiedzi.get(wpis)??[],n=lista[0],widoczna=!!z.odbiorca&&n?.dla===z.odbiorca&&n.czas>z.odOdczuc
    if(z.trener){
      if(!widoczna||z.ukryte)return {ocena:null,odpowiedzi:[]}
      const moje=odp.filter(x=>x.trener===z.k.konto&&lista.some(v=>v.wersja===x.wersja&&v.dla===z.odbiorca&&v.czas>z.odOdczuc))
      return {ocena:{feel:n.feel||null,comment:n.comment,czas:n.czas},...(moje.some(x=>x.wersja===n.wersja)?{}:{znacznik:znacznik(kl,n)}),
        odpowiedzi:moje.map(x=>({tekst:x.tekst,czas:x.czas,aktualna:x.wersja===n.wersja}))}
    }
    return {ocena:n?{feel:n.feel||null,comment:n.comment,wersja:n.wersja,dlaTrenera:widoczna}:null,
      historia:lista.slice(1).filter((v,i)=>v.feel!==lista[i].feel||v.comment!==lista[i].comment).map(({feel,comment,czas})=>({feel:feel||null,comment,czas})),
      odpowiedzi:odp.map(x=>({nr:x.nr,tekst:x.tekst,czas:x.czas,nowa:!x.odczyt,aktualna:widoczna&&x.wersja===n?.wersja}))}
  }
  function opis(z,w){
    const b=przyOdcinkach(z,w)
    return {...(w.zrodloImportu?{zrodloImportu:w.zrodloImportu}:{}),...(w.odcinkiReczne?{odcinkiReczne:w.odcinkiReczne}:{}),...(w.wPlikuCm?{wPlikuCm:w.wPlikuCm}:{}),...(w.doWyjasnienia?{doWyjasnienia:(w.pomiarZ??w).dostawca==='telefon'?'telefon':true}:{}),...(w.doWyjasnienia&&z.pomiarCzeka?{czekaOdznaka:true}:{}),...(w.poprawiono?{poprawiono:true}:{}),...(w.pomiarZ&&w.pomiarZ.dostawca!==w.dostawca?{pomiarZ:w.pomiarZ.dostawca}:{}),dostawca:w.dostawca,id:w.id,dzien:w.dzien,utc:w.start==='dzien'?null:w.utc,metry:w.metry,czas:w.czas,ruch:w.ruch,nazwa:w.nazwa??'',
      // Trener ma dziś zgodę, ale tego wpisu nie dostał: jest sprzed niej albo powstał, gdy jej nie było.
      ...(!z.trener&&z.odbiorca&&w.odbiorca!==undefined&&w.odbiorca!==z.odbiorca?{tylkoMoj:true}:{}),
      ...(!z.trener&&z.odbiorca&&w.odbiorca===z.odbiorca&&sprzedZgody(w,z.odZgody)?{sprzedZgody:true}:{}),grupa:w.grupa,rodzaj:w.rodzaj,...(w.skad?{skad:w.skad}:{}),rewizja:w.rewizja,...(w.zegarek?.startsWith('stara/')?{dawny:true}:w.zegarek?{zegarek:true}:{}),
      ...(b?{odcinki:b}:{mozna:!!z.odbiorca,...rozmowa(z,w)})}
  }
  const znajdz=(z,q)=>{
    wymagaj(typeof q.dostawca==='string'&&typeof q.id==='string')
    const w=z.wpisy.find(x=>x.dostawca===q.dostawca&&x.id===q.id)
    wymagaj(w,404)
    return w
  }
  const czekaja=z=>[...z.wpisy].sort((a,b)=>b.utc-a.utc||(a.id<b.id?1:-1)).filter(w=>!przyOdcinkach(z,w)&&rozmowa(z,w).znacznik).map(({dostawca,id,dzien})=>({dostawca,id,dzien}))
  // Oceny, które ta osoba może tu zobaczyć: zawodnik swoje, trener udostępnione jemu. null to brak dostępu, a nie brak ocen.
  const oceny=z=>z.ukryte?null:z.wpisy.filter(w=>!przyOdcinkach(z,w)).map(w=>({dzien:w.dzien,feel:rozmowa(z,w).ocena?.feel??null})).filter(o=>o.feel)
  function treningi(p,s,q){
    const {cel,...reszta}=q??{},z=strona(p,s,cel)
    if(klucze(reszta,'dostawca','id'))return {wpisy:[opis(z,znajdz(z,reszta))],od:0,ile:1}
    wymagaj(klucze(reszta)||klucze(reszta,'od')&&Number.isSafeInteger(reszta.od)&&reszta.od>=0)
    const od=reszta.od??0,wszystkie=[...z.wpisy].sort((a,b)=>b.utc-a.utc||(a.id<b.id?1:-1))
    const wynik={wpisy:wszystkie.slice(od,od+STRONA).map(w=>opis(z,w)),od,ile:wszystkie.length,...(od+STRONA<wszystkie.length?{dalej:od+STRONA}:{}),...(od?{}:{tydzien:aktywnosci.tydzien(z.wpisy)})}
    if(z.trener){
      wynik.podopieczny=p.nazwaPodopiecznego(s,z.konto)
      wynik.czekaja=czekaja(z)
      // Własne uprawnienie trenera, nie dane zawodnika: bez zakresu „odczucia” ekran ma powiedzieć, czego brakuje, zamiast milczeć.
      wynik.odczucia=!z.ukryte
    }else{
      const n=nowe(z)
      wynik.nowe=n.length
      wynik.noweDni=[...new Set(n.map(w=>w.dzien))]
      // Wycofany trening (na przykład uznany za powtórzenie) znika z dziennika, ale słowa człowieka przy nim nie giną.
      if(!od){
        wynik.propozycje=aktywnosci.propozycje(z.k.org,z.konto,z.inne)
        wynik.wycofaneAktywnosci=z.inne.filter(w=>!w.aktywna).map(({id,dzien,rodzaj,rewizja})=>({id,dzien,rodzaj,rewizja}))
      }
      if(!od)wynik.wycofane=[...z.dziennik.historia.filter(w=>w.wersje.at(-1).aktywny===false),...z.inne.filter(w=>!w.aktywna)].map(w=>({w,n:wersje.get(...klucz(z,w))})).filter(x=>x.n)
        .map(({w,n})=>({dostawca:w.dostawca,id:w.id,dzien:w.dzien,feel:n.feel||null,comment:n.comment,odpowiedzi:odpowiedzi.all(...klucz(z,w)).map(({tekst,czas})=>({tekst,czas}))}))
    }
    return wynik
  }
  function ocenaTreningu(p,s,q){
    wymagaj(p.kontekst(s).rola==='zawodnik',403)
    wymagaj(klucze(q,'dostawca','id','feel','comment','wersja','dlaTrenera'))
    let stary,nowy
    transakcja(()=>{
      const z=strona(p,s),w=znajdz(z,q)
      wymagaj(!przyOdcinkach(z,w),409)
      stary=rozmowa(z,w).ocena
      wymagaj(stary||q.feel!==null)
      nowy=zmiana(stary,{feel:q.feel,comment:q.comment,wersja:q.wersja,dlaTrenera:q.dlaTrenera},!!z.odbiorca,true)
      if(nowy)dopisz.run(...klucz(z,w),nowy.wersja,nowy.feel??'',nowy.comment,nowy.dlaTrenera?z.odbiorca:null,Date.now())
    })
    // Otwarty ekran trenera nie może trzymać oceny, której już mu nie pokazujemy.
    if(nowy&&stary?.dlaTrenera)p.zmienionoOcene(s)
    return {nowy:!!nowy}
  }
  function odpowiedzTreningu(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    wymagaj(klucze(q,'cel','dostawca','id','znacznik','tekst')&&typeof q.znacznik==='string'&&/^[a-f0-9]{64}$/.test(q.znacznik))
    wymagaj(typeof q.tekst==='string'&&q.tekst.trim()&&q.tekst.length<=500&&bezSterujacych(q.tekst))
    const tekst=q.tekst.trim()
    return transakcja(()=>{
      const z=strona(p,s,q.cel),w=znajdz(z,q),kl=klucz(z,w),r=rozmowa(z,w)
      wymagaj(!przyOdcinkach(z,w),409)
      wymagaj(r.ocena,403)
      const n=wersje.get(...kl)
      wymagaj(znacznik(kl,n)===q.znacznik,409)
      // Jedna odpowiedź na wersję wpisu. Ponowione żądanie nie tworzy drugiej, a inna treść to odmowa.
      const jest=odpowiedzi.all(...kl).find(x=>x.wersja===n.wersja)
      if(jest){
        wymagaj(jest.tekst===tekst&&jest.trener===z.k.konto,409)
        return {nowy:false}
      }
      odpowiedz.run(...kl,n.wersja,z.k.konto,tekst,Date.now())
      return {nowy:true}
    })
  }
  function odczytTreningu(p,s,q){
    wymagaj(p.kontekst(s).rola==='zawodnik',403)
    wymagaj(klucze(q,'dostawca','id','nr')&&Number.isSafeInteger(q.nr)&&q.nr>0)
    const z=strona(p,s),w=znajdz(z,q)
    return {nowy:przeczytaj.run(Date.now(),...klucz(z,w),q.nr).changes>0}
  }
  const nowe=z=>{
    const ma=new Set(nieprzeczytane.all(z.k.org,z.konto).map(x=>x.dostawca+'/'+x.wpis))
    return z.wpisy.filter(w=>ma.has(w.dostawca+'/'+w.id))
  }
  function noweOdpowiedzi(p,s){
    const k=p.kontekst(s)
    return k.rola==='zawodnik'&&nieprzeczytane.get(k.org,k.konto)?nowe(strona(p,s)).length:0
  }
  return {strona,czekaja,oceny,treningi,ocenaTreningu,odpowiedzTreningu,odczytTreningu,noweOdpowiedzi}
}
