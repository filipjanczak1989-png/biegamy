import {createHash} from 'node:crypto'
import {dziennikOdcinkow} from './pomiar-biegu.mjs'
import {rozpisz,czasPlanu} from './odcinki.mjs'
import {sprawdzBudowe,odcinkiZBudowy} from './trening.mjs'
import {biblioteka} from './platforma.mjs'
import {POZABIEGOWE as inne,PORY,odmianyPlanu} from './rodzaje.mjs'
const limit=30
export const RODZAJE_BIEGU=[...new Set([...biblioteka.filter(x=>!['Mobilność','Odpoczynek'].includes(x)),'Interwały','Progresja','Podbiegi','Fartlek','Trening mieszany'])]
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź termin i wersję planu.'),{kod})
}
// Własne jednostki zawodnika leżą w tej samej tabeli co plan trenera, z zawodnikiem jako autorem. Poza tym plikiem ich numery są
// przesunięte, żeby nigdy nie pomylić ich z numerem jednostki trenera.
export const WLASNE=1e9
const pozabiegowy=w=>inne.includes(w.typ)
// Trening ze strukturą przychodzi jako budowa. Płaską listę odcinków i dystans liczy serwer, więc obie postacie zawsze mówią to samo.
export function zBudowy(q){
  if(!q||!Object.hasOwn(q,'budowa'))return q
  sprawdzBudowe(q.budowa)
  if(pozabiegowy(q))return q
  const odcinki=odcinkiZBudowy(q.budowa)
  wymagaj(!q.odcinki||JSON.stringify(q.odcinki)===JSON.stringify(odcinki))
  return {...q,odcinki,metry:rozpisz(odcinki).metry}
}
function sprawdz(q){
  wymagaj(q&&typeof q==='object')
  if(Object.hasOwn(q,'budowa')){
    const pelna=zBudowy(q)
    wymagaj(pozabiegowy(q)||!!q.odcinki&&pelna.metry===q.metry)
    const {budowa,...reszta}=q
    q=reszta
  }
  for(const [pole,dozwolone] of [['pora',PORY],['odmiana',odmianyPlanu(q.typ)]])if(Object.hasOwn(q,pole)){
    wymagaj(q.typ!=='Dzień wolny'&&dozwolone.includes(q[pole]))
    const {[pole]:_,...reszta}=q
    q=reszta
  }
  if(Object.hasOwn(q,'opis')){
    wymagaj(typeof q.opis==='string'&&q.opis.length<=600&&q.opis.trim()===q.opis&&!/[\u0000-\u0009\u000b-\u001f\u007f]/u.test(q.opis))
    const {opis,...reszta}=q
    q=reszta
  }
  if(pozabiegowy(q)){
    wymagaj(q.metry===null&&!Object.hasOwn(q,'odcinki'))
    wymagaj(q.typ==='Dzień wolny'?q.minuty===null:Number.isSafeInteger(q.minuty)&&q.minuty>0&&q.minuty<=1440)
    const {minuty,...reszta}=q
    q=reszta
  }
  wymagaj(q&&['cel,data,id,metry,typ,wersja','cel,data,id,metry,odcinki,typ,wersja'].includes(Object.keys(q).sort().join(',')))
  wymagaj(typeof q.cel==='string'&&q.cel.length>0)
  wymagaj(Number.isSafeInteger(q.wersja)&&q.wersja>=0)
  wymagaj(q.id===null||Number.isSafeInteger(q.id)&&q.id>0&&q.id<=q.wersja)
  wymagaj(typeof q.data==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(q.data))
  const czas=Date.parse(q.data+'T12:00Z')
  wymagaj(Number.isFinite(czas)&&new Date(czas).toISOString().slice(0,10)===q.data)
  if(Object.hasOwn(q,'odcinki'))wymagaj(rozpisz(q.odcinki).metry===q.metry)
  if(pozabiegowy(q))return
  wymagaj(RODZAJE_BIEGU.includes(q.typ)&&((q.metry===null&&!!q.odcinki)||(Number.isSafeInteger(q.metry)&&q.metry>0&&q.metry<=10000000)))
}

// Dzień wolny stoi sam, a mobilność jest jedna. Reszty nie ograniczamy.
export const kolizjaDnia=(plan,w)=>plan.some(x=>x.data===w.data&&(x.id===undefined||x.id!==w.id)&&x.decyzja!=='odwołano'&&
  (x.typ==='Dzień wolny'||w.typ==='Dzień wolny'||x.typ==='Mobilność'&&w.typ==='Mobilność'))

// Dzień wolny i trening tego samego dnia od dwóch różnych osób (XXXIII-01). Jeden autor takiego dnia nie zapisze, ale trener i zawodnik mają osobne plany.
// Niczego nie blokujemy i nie kasujemy: zawodnik ma prawo pobiec w dzień wolny, a trener ma o tym wiedzieć. Dwa różne treningi jednego dnia to zwykły dzień,
// a ten sam rodzaj i dystans od obu osób to pytanie, czy nie zapisano go dwa razy. Wejście: jednostki już ograniczone do tego, co ta osoba może zobaczyć.
export function sprzeczneDni(jednostki){
  const wynik=[]
  for(const [data,l] of Map.groupBy(jednostki.filter(j=>['zaplanowany','odpoczynek'].includes(j.stan)),j=>j.data)){
    const od=a=>l.filter(j=>j.autor===a),wolne=j=>j.typ==='Dzień wolny'
    for(const a of od('trener'))for(const b of od('zawodnik')){
      if(wolne(a)!==wolne(b))wynik.push({data,rodzaj:'wolne',id:[a.id,b.id]})
      else if(!wolne(a)&&a.typ===b.typ&&a.metry===b.metry&&(a.minuty??null)===(b.minuty??null))wynik.push({data,rodzaj:'powtórka',id:[a.id,b.id]})
    }
  }
  return wynik
}

// Jeden dziennik dla wersji zleceń i porównania z aktywnymi logami.
// zapisano([org,konto,trener]): właśnie powstaje nowa wersja planu. Tak dowiaduje się o niej świadek poza bazą (swiadek-planow.mjs).
export function terminy(db,wycofajImport,wlasnyFit,{zapisano=()=>{}}={}){
  db.exec(`CREATE TABLE IF NOT EXISTS plan_biegow(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,
    wersja INTEGER NOT NULL,id INTEGER NOT NULL,data TEXT NOT NULL,
    typ TEXT NOT NULL,metry INTEGER NOT NULL,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,wersja)
  ) STRICT`)
  // Lokalna baza One. Poprzednie wersje to zwykłe zlecenia.
  db.exec('BEGIN IMMEDIATE')
  try{
    if(!db.prepare('PRAGMA table_info(plan_biegow)').all().some(x=>x.name==='decyzja')){
      db.exec("ALTER TABLE plan_biegow ADD COLUMN decyzja TEXT NOT NULL DEFAULT 'zapis' CHECK(decyzja IN ('zapis','odwołano','przywrócono'))")
    }
    db.exec('COMMIT')
  }catch(e){
    if(db.isTransaction)db.exec('ROLLBACK')
    throw e
  }
  db.exec(`CREATE TABLE IF NOT EXISTS odcinki_biegu(
    org TEXT,konto TEXT,trener TEXT,wersja INTEGER,plan TEXT NOT NULL,
    PRIMARY KEY(org,konto,trener,wersja)
  ) STRICT`)
  const zapiszBlok=db.prepare('INSERT INTO odcinki_biegu VALUES(?,?,?,?,?)')
  // Ten sam klucz wersji i zasady eksportu/usuwania co dla odcinków.
  // Dawne tablice odcinków pozostają czytelne i nie są przepisywane.
  function szczegoly(klucz,nr,w){
    const dane=w.opis||w.budowa||w.pora||w.odmiana||pozabiegowy(w)?{opis:w.opis??'',minuty:w.minuty,odcinki:w.odcinki,budowa:w.budowa,pora:w.pora,odmiana:w.odmiana}:w.odcinki
    if(dane)zapiszBlok.run(...klucz,nr,JSON.stringify(dane))
  }
  const dodatkowe='(SELECT o.plan FROM odcinki_biegu o WHERE o.org=b.org AND o.konto=b.konto AND o.trener=b.trener AND o.wersja=b.wersja) AS daneOdcinkow'
  function zapytanie(sql){
    const stmt=db.prepare(sql)
    function odczytaj(w){
      if(!w)return w
      const {daneOdcinkow,...reszta}=w
      wymagaj(daneOdcinkow!==null||w.metry>0,503)
      if(daneOdcinkow!==null){
        const dane=JSON.parse(daneOdcinkow)
        if(!Array.isArray(dane)){
          wymagaj(typeof dane?.opis==='string',503)
          if(dane.opis)reszta.opis=dane.opis
          for(const pole of ['budowa','pora','odmiana'])if(dane[pole])reszta[pole]=dane[pole]
          if(pozabiegowy(w)){
            wymagaj(w.metry===0&&!dane.odcinki,503)
            return {...reszta,metry:null,minuty:dane.minuty}
          }
          if(!dane.odcinki){wymagaj(w.metry>0,503);return reszta}
        }
        reszta.odcinki=Array.isArray(dane)?dane:dane.odcinki
        // Kolumna NOT NULL zawiera sumę tylko części metrycznych.
        const wynik=rozpisz(reszta.odcinki)
        wymagaj((wynik.metry??0)===w.metry,503)
        reszta.metry=wynik.metry
      }
      return reszta
    }
    return {get:(...q)=>odczytaj(stmt.get(...q)),all:(...q)=>stmt.all(...q).map(odczytaj)}
  }
  const lista=zapytanie(`SELECT wersja,id,data,typ,metry,czas,decyzja, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? ORDER BY wersja DESC LIMIT 1`)
  const archiwum=zapytanie(`SELECT wersja,id,data,typ,metry,czas,decyzja, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? AND wersja<=? ORDER BY wersja DESC LIMIT ?`)
  // Wersja aktualna każdego biegu jest niezależna od oglądanej strony.
  const aktualny=`NOT EXISTS(SELECT 1 FROM plan_biegow AS n WHERE n.org=b.org AND n.konto=b.konto
      AND n.trener=b.trener AND n.id=b.id AND n.wersja>b.wersja)`
  const aktywne=zapytanie(`SELECT wersja,id,data,typ,metry,czas,decyzja, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? AND ${aktualny} ORDER BY data,id`)
  // Próba kontraktu w Convergence, do przyjęcia przez właściciela One. Zawodnik zachowuje otrzymane plany także po zmianie
  // trenera, rozstaniu i cofnięciu zgody. Nowy trener ich nie dostaje, a poprzedni nie ma już dostępu.
  const otrzymane=zapytanie(`SELECT trener,wersja,id,data,typ,metry,czas,decyzja, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener<>konto AND trener<>? AND ${aktualny} AND decyzja IN ('zapis','przywrócono') ORDER BY data,trener,id`)
  function otrzymanePlany(p,s){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik',403)
    return otrzymane.all(k.org,k.konto,p.rozmowa(s,k.konto)??'')
  }
  function dawne(p,s){
    const jednostki=otrzymanePlany(p,s)
    if(!jednostki.length)return []
    // Numer biegu powtarza się u kolejnych trenerów, więc wykonanie wskazuje para trener i bieg.
    const wykonane=new Map(p.wykonaj(s,'porownaj').wpisy.filter(w=>w.dostawca==='fit').map(w=>[JSON.stringify([w.trener,w.bieg]),w.metry]))
    return jednostki.map(({trener,...w})=>{
      const metry=wykonane.get(JSON.stringify([trener,w.id]))
      return {...w,dawny:true,...(metry===undefined?{}:{wykonano:metry})}
    })
  }
  db.exec('CREATE INDEX IF NOT EXISTS historia_biegu ON plan_biegow(org,konto,trener,id,wersja)')
  const wTygodniu=zapytanie(`SELECT id,data,typ,metry, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? AND data BETWEEN ? AND date(?, '+6 days')
    AND ${aktualny} AND decyzja<>'odwołano' ORDER BY id`)
  const poNumerze=zapytanie(`SELECT id,data,typ,metry,decyzja, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? AND id=? ORDER BY wersja DESC LIMIT 1`)
  const nowaWersja=db.prepare('INSERT INTO plan_biegow VALUES(?,?,?,?,?,?,?,?,?,?)'),dopisz={run(...w){zapisano(w.slice(0,3));return nowaWersja.run(...w)}}
  function zakres(p,s,cel){
    const k=p.kontekst(s)
    const trener=k.rola==='trener'
    wymagaj(trener||k.rola==='zawodnik',403)
    wymagaj(trener?typeof cel==='string':cel===undefined,403)
    const konto=trener?cel:k.konto
    const autor=p.rozmowa(s,konto)
    if(trener)wymagaj(autor===k.konto,403)
    return autor?[k.org,konto,autor]:null
  }
  // Odczyt jest prywatny. Trener nie dostaje potwierdzeń przeczytania.
  const ostatniOdczyt=db.prepare(`SELECT MAX(wartosc) AS nr FROM zdarzenia
    WHERE org=? AND konto=? AND autor=? AND rodzaj='odczytBiegow'`)
  const odnotuj=db.prepare(`INSERT INTO zdarzenia(org,konto,autor,rodzaj,data,klucz,wartosc)
    SELECT org,konto,?,'odczytBiegow',?,? ,wersja FROM plan_biegow
    WHERE org=? AND konto=? AND trener=? AND wersja=?
    ON CONFLICT(org,konto,autor,klucz) DO NOTHING`)
  function stanOdczytu(klucz,wersja){
    const [org,konto,trener]=klucz
    const nr=ostatniOdczyt.get(org,konto,'plan/'+trener).nr??0
    return {wersja,nieprzeczytane:wersja-nr}
  }
  function powiadomienie(p,s){
    const klucz=zakres(p,s)
    if(!klucz)return null
    return stanOdczytu(klucz,lista.get(...klucz)?.wersja??0)
  }
  function odczytano(p,s,q){
    const klucz=zakres(p,s)
    wymagaj(klucz,403)
    wymagaj(q&&Object.keys(q).join()==='wersja'&&Number.isSafeInteger(q.wersja)&&q.wersja>0)
    const autor='plan/'+klucz[2]
    const zmiana=odnotuj.run(autor,p.wykonaj(s,'seria').data,'wersja/'+q.wersja,...klucz,q.wersja)
    if(!zmiana.changes)wymagaj(q.wersja<=(lista.get(...klucz)?.wersja??0),409)
    return {powtorzenie:!zmiana.changes}
  }
  function czytaj(p,s,cel){
    const klucz=zakres(p,s,cel)
    if(!klucz)return null
    const wersja=lista.get(...klucz)?.wersja??0
    const zmiany=okresowe(klucz),obecne=aktywne.all(...klucz).filter(w=>!zmiany.znaki.has(w.wersja))
    const plan=obecne.filter(w=>w.decyzja!=='odwołano')
    const odwolane=obecne.filter(w=>w.decyzja==='odwołano').map(w=>zmiany.zdjete.has(w.wersja)?{...w,sprzedPrzerwy:true}:w)
    const kopia=cel&&kopiaDoCofniecia(p,s,klucz)
    return {wersja,plan,odwolane,...(kopia?{kopia}:{}),...strona(klucz,wersja,wersja),biegi:[...RODZAJE_BIEGU]}
  }
  function ostatniaWersja(p,s,cel){
    const klucz=zakres(p,s,cel)
    if(klucz)return lista.get(...klucz)?.wersja??0
  }
  function strona(klucz,wersja,od){
    const {znaki}=okresowe(klucz),historia=archiwum.all(...klucz,od,limit).map(w=>znaki.has(w.wersja)?{...w,nowyOkres:true}:w)
    return {historia,starsze:od>limit?od-limit:null,nowsze:od<wersja?od+limit:null}
  }
  function historiaBiegow(p,s,q){
    const trener=p.kontekst(s).rola==='trener'
    wymagaj(q&&Object.keys(q).sort().join()===(trener?'cel,od,wersja':'od,wersja'))
    const klucz=zakres(p,s,q.cel)
    wymagaj(klucz,403)
    const {od,wersja}=q
    wymagaj(Number.isSafeInteger(od)&&od>0&&Number.isSafeInteger(wersja)&&od<=wersja&&(wersja-od)%limit===0)
    wymagaj(wersja===lista.get(...klucz)?.wersja,409)
    return strona(klucz,wersja,od)
  }
  function zapisz(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    if(q&&Object.hasOwn(q,'tydzien'))return zapiszTydzien(p,s,q)
    q=zBudowy(q)
    sprawdz(q)
    return zmiana(p,s,q,'zapis')
  }
  function wolnyDzien(plan,w){
    wymagaj(!kolizjaDnia(plan,w),409)
  }
  function zapiszTydzien(p,s,q){
    wymagaj(Object.keys(q).sort().join()==='cel,tydzien,wersja'&&Array.isArray(q.tydzien)&&q.tydzien.length===7)
    const dni=q.tydzien.map(w=>{
      wymagaj(w&&Object.keys(w).every(k=>['data','typ','opis','metry','minuty'].includes(k)))
      sprawdz({...w,id:null,cel:q.cel,wersja:q.wersja})
      return w
    })
    wymagaj(new Date(dni[0].data).getUTCDay()===1&&dni.every((w,i)=>w.data===przesun(dni[0].data,i)))
    const klucz=zakres(p,s,q.cel)
    db.exec('BEGIN IMMEDIATE')
    try{
      const obecne=aktywne.all(...klucz)
      const nr=lista.get(...klucz)?.wersja??0
      const ponowienie=nr===q.wersja+7&&dni.every((w,i)=>{
        const x=obecne.find(v=>v.wersja===q.wersja+i+1)
        return x&&x.id===x.wersja&&x.decyzja==='zapis'&&!x.odcinki&&x.data===w.data&&x.typ===w.typ&&
          x.metry===w.metry&&x.minuty===w.minuty&&(x.opis??'')===(w.opis??'')
      })
      if(!ponowienie){
        wymagaj(nr===q.wersja&&!obecne.some(x=>x.decyzja!=='odwołano'&&x.data>=dni[0].data&&x.data<=dni[6].data),409)
        const czas=Date.now()
        dni.forEach((w,i)=>{
          const v=nr+i+1
          dopisz.run(...klucz,v,v,w.data,w.typ,w.metry??0,czas,'zapis')
          szczegoly(klucz,v,w)
        })
      }
      db.exec('COMMIT')
      return {wersja:q.wersja+7,ponowienie}
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  function decyzjaBiegu(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    wymagaj(q&&Object.keys(q).sort().join()==='cel,decyzja,id,wersja')
    wymagaj(Number.isSafeInteger(q.id)&&q.id>0&&Number.isSafeInteger(q.wersja)&&q.wersja>=q.id)
    wymagaj(['odwołano','przywrócono'].includes(q.decyzja))
    return zmiana(p,s,q,q.decyzja)
  }
  function zmiana(p,s,q,decyzja,klucz=zakres(p,s,q.cel),dopisek=null){
    db.exec('BEGIN IMMEDIATE')
    try{
      const ostatni=lista.get(...klucz)
      const wersja=ostatni?.wersja??0
      const id=q.id??q.wersja+1
      const porownaj=w=>w.odcinki?rozpisz(w.odcinki).opis:null
      const tenSam=w=>w?.id===id&&w.typ===q.typ&&w.metry===q.metry&&w.data===q.data&&porownaj(w)===porownaj(q)&&w.minuty===q.minuty&&(w.opis??'')===(q.opis??'')&&JSON.stringify([w.budowa,w.pora,w.odmiana])===JSON.stringify([q.budowa,q.pora,q.odmiana])
      const ponowienie=wersja===q.wersja+1&&ostatni.id===id&&ostatni.decyzja===decyzja&&
        (decyzja!=='zapis'||tenSam(ostatni))
      if(!ponowienie){
        wymagaj(wersja===q.wersja,409)
        const stary=q.id===null?null:poNumerze.get(...klucz,id)
        if(q.id!==null){
          wymagaj(stary,409)
          wymagaj((stary.decyzja==='odwołano')===(decyzja==='przywrócono'),409)
          if(decyzja==='zapis')wymagaj(!tenSam(stary),409)
        }
        const wpis=decyzja==='zapis'?q:stary
        if(decyzja!=='odwołano')wolnyDzien(aktywne.all(...klucz),wpis)
        dopisz.run(...klucz,wersja+1,id,wpis.data,wpis.typ,wpis.metry??0,Date.now(),decyzja)
        szczegoly(klucz,wersja+1,wpis)
        dopisek?.(wersja+1,stary)
      }
      db.exec('COMMIT')
      return {id,wersja:ponowienie?wersja:wersja+1,ponowienie}
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
  }
  // Kto zapisał wersję inną niż trener, z jakiego dnia ją przesunął i komu pokazał własną jednostkę (trener i okres zgody na plan).
  db.exec(`CREATE TABLE IF NOT EXISTS dopiski_planu(
    org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,wersja INTEGER NOT NULL,z_dnia TEXT,odbiorca TEXT,
    PRIMARY KEY(org,konto,trener,wersja)
  ) STRICT`)
  const zapiszDopisek=db.prepare('INSERT INTO dopiski_planu VALUES(?,?,?,?,?,?)')
  const dopiski=db.prepare('SELECT wersja,z_dnia,odbiorca FROM dopiski_planu WHERE org=? AND konto=? AND trener=?')
  // Powrót trenera po przerwie (RC XXXV). Plan leży pod parą zawodnik i trener, więc dawne treningi wracały same, a formularz otwarty przed przerwą
  // miał aktualny numer wersji. Na początku każdego następnego okresu tej samej pary dopisujemy więc wersje: znak nowego okresu, przez który żaden
  // wcześniejszy formularz nie przejdzie, i odwołanie treningów od dziś w przód. Niczego nie kasujemy: trener przywraca je świadomie, każdy osobno,
  // a zawodnik widzi obok to, co zostało po zastępstwie. Treningi minione zostają bez zmian.
  const ZNAK='nowy okres współpracy',ZDJETY='sprzed przerwy we współpracy'
  // Który okres już obsłużono, mówi zdarzenie w tym samym dzienniku co odczyty planu. Trener jest w nim skrótem, więc nie zostaje po usuniętym koncie.
  // Bez nowej tabeli i kolumny: wcześniejsze wydanie po powrocie do niego nadal zna każdą tabelę i umie usunąć dane osoby.
  const kluczOkresu=(trener,okres)=>'okres/'+createHash('sha256').update(trener).digest('hex').slice(0,24)+'/'+okres
  const znanyOkres=db.prepare("SELECT 1 FROM zdarzenia WHERE org=? AND konto=? AND autor='okres' AND klucz=?")
  const zapiszOkres=db.prepare("INSERT INTO zdarzenia(org,konto,autor,rodzaj,data,klucz,wartosc) VALUES(?,?,'okres','okresWspolpracy',?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING")
  const zmianyOkresu=db.prepare("SELECT wersja,odbiorca FROM dopiski_planu WHERE org=? AND konto=? AND trener=? AND odbiorca IN ('"+ZNAK+"','"+ZDJETY+"')")
  function okresowe(klucz){
    const l=zmianyOkresu.all(...klucz)
    return {znaki:new Set(l.filter(w=>w.odbiorca===ZNAK).map(w=>w.wersja)),zdjete:new Set(l.filter(w=>w.odbiorca===ZDJETY).map(w=>w.wersja))}
  }
  // relacje: [{org,konto,trener,okres}] z Genesis, przy starcie i po każdej zmianie. Brak zdarzeń to pierwsze uruchomienie tego wydania: zapisujemy stan
  // zastany i niczego nie odwołujemy, bo trener, który wrócił wcześniej, mógł już ułożyć nowy plan.
  function okresy(relacje){
    const nowe=relacje.filter(w=>w.trener!==w.konto&&w.okres>0&&!znanyOkres.get(w.org,w.konto,kluczOkresu(w.trener,w.okres)))
    if(!nowe.length)return 0
    const zastane=!db.prepare("SELECT 1 FROM zdarzenia WHERE rodzaj='okresWspolpracy' LIMIT 1").get(),dzis=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
    let ile=0
    db.exec('BEGIN IMMEDIATE')
    try{
      for(const {org,konto,trener,okres} of nowe){
        const klucz=[org,konto,trener],ostatnia=lista.get(...klucz)?.wersja??0
        // Także wtedy, gdy ten trener nie zapisał jeszcze niczego: formularz nowego treningu ma wtedy wersję 0 i bez znaku przechodził po powrocie (Astra I, wersja 0).
        if(!zastane&&okres>1){
          const czas=Date.now(),przyszle=aktywne.all(...klucz).filter(w=>w.decyzja!=='odwołano'&&w.data>=dzis)
          let nr=ostatnia
          for(const w of przyszle){
            nr++
            dopisz.run(...klucz,nr,w.id,w.data,w.typ,w.metry??0,czas,'odwołano')
            szczegoly(klucz,nr,w)
            zapiszDopisek.run(...klucz,nr,null,ZDJETY)
          }
          nr++
          const znak={data:dzis,typ:'Dzień wolny',minuty:null}
          dopisz.run(...klucz,nr,nr,znak.data,znak.typ,0,czas,'odwołano')
          szczegoly(klucz,nr,znak)
          zapiszDopisek.run(...klucz,nr,null,ZNAK)
          ile+=przyszle.length
        }
        zapiszOkres.run(org,konto,dzis,kluczOkresu(trener,okres),okres)
        zapisano(klucz)
      }
      db.exec('COMMIT')
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
    return ile
  }
  // Treningi obecnego trenera sprzed przerwy, na które nikt jeszcze nie spojrzał. Zawodnik widzi, że są, i że bez decyzji trenera nie wrócą.
  function sprzedPrzerwy(p,s){
    const klucz=zakres(p,s)
    if(!klucz||klucz[1]===klucz[2])return []
    const {zdjete}=okresowe(klucz)
    return aktywne.all(...klucz).filter(w=>w.decyzja==='odwołano'&&zdjete.has(w.wersja))
  }
  const wersjeJednostki=zapytanie(`SELECT wersja,id,data,typ,metry,czas,decyzja, ${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? AND id=? ORDER BY wersja DESC`)
  const zPrzesunieciem=w=>w&&{...w,id:w.id+WLASNE,wlasny:true}
  function odbiorcaPlanu(p,s,konto){
    const trener=p.rozmowa(s,konto)
    return trener&&p.zakresyRaportu(s,konto).plan===true?JSON.stringify([trener,p.okresPlanu(s,konto)]):null
  }
  const mojKlucz=(p,s)=>{
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane&&p.rozmowa(s,k.konto)!==k.konto,403)
    return [k.org,k.konto,k.konto]
  }
  // Własny plan zawodnika. Trener widzi tylko jednostki zapisane w okresie obecnej zgody na plan.
  function wlasne(p,s,cel){
    const k=p.kontekst(s),trener=k.rola==='trener'
    wymagaj(trener||k.rola==='zawodnik',403)
    wymagaj(trener?typeof cel==='string':cel===undefined,403)
    const konto=trener?cel:k.konto,klucz=[k.org,konto,konto]
    if(trener)wymagaj(p.rozmowa(s,konto)===k.konto,403)
    if(p.rozmowa(s,konto)===konto)return {wersja:0,plan:[],odwolane:[]}
    const odbiorca=odbiorcaPlanu(p,s,konto),dla=new Map(dopiski.all(...klucz).map(w=>[w.wersja,w.odbiorca]))
    const widoczne=aktywne.all(...klucz).filter(w=>!trener||odbiorca&&dla.get(w.wersja)===odbiorca)
      .map(w=>({...zPrzesunieciem(w),...(trener?{}:{dlaTrenera:!!odbiorca&&dla.get(w.wersja)===odbiorca})}))
    return {wersja:lista.get(...klucz)?.wersja??0,plan:widoczne.filter(w=>w.decyzja!=='odwołano'),odwolane:trener?[]:widoczne.filter(w=>w.decyzja==='odwołano')}
  }
  function zapiszWlasny(p,s,q){
    const klucz=mojKlucz(p,s)
    wymagaj(q&&!Object.hasOwn(q,'cel')&&q.typ!=='Mobilność')
    const w={...zBudowy(q),cel:klucz[1],id:q.id===null?null:q.id-WLASNE}
    sprawdz(w)
    const wynik=zmiana(p,s,w,'zapis',klucz,(nr,stary)=>zapiszDopisek.run(...klucz,nr,stary&&stary.data!==w.data?stary.data:null,odbiorcaPlanu(p,s,klucz[1])))
    return {...wynik,id:wynik.id+WLASNE}
  }
  function decyzjaWlasna(p,s,q){
    const klucz=mojKlucz(p,s)
    wymagaj(q&&Object.keys(q).sort().join()==='decyzja,id,wersja'&&Number.isSafeInteger(q.id)&&q.id>WLASNE&&Number.isSafeInteger(q.wersja))
    wymagaj(['odwołano','przywrócono'].includes(q.decyzja))
    const wynik=zmiana(p,s,{...q,id:q.id-WLASNE},q.decyzja,klucz,nr=>zapiszDopisek.run(...klucz,nr,null,odbiorcaPlanu(p,s,klucz[1])))
    return {...wynik,id:wynik.id+WLASNE}
  }
  // Zawodnik przesuwa trening w obu planach. W planie trenera powstaje zwykła nowa wersja z dopiskiem, kto i z jakiego dnia ją przeniósł.
  function przesunTrening(p,s,q,wykonany=()=>false){
    const moj=mojKlucz(p,s)
    wymagaj(q&&Object.keys(q).sort().join()==='data,id,wersja'&&Number.isSafeInteger(q.id)&&q.id>0&&Number.isSafeInteger(q.wersja))
    const wlasna=q.id>WLASNE,klucz=wlasna?moj:zakres(p,s),id=wlasna?q.id-WLASNE:q.id
    wymagaj(klucz,403)
    const w=poNumerze.get(...klucz,id)
    wymagaj(w,404)
    const {decyzja,...tresc}=w,nowa={...tresc,cel:klucz[1],id,wersja:q.wersja,data:q.data}
    sprawdz(nowa)
    wymagaj(Math.abs(Date.parse(q.data)-Date.parse(w.data))<=31*86400000)
    const powtorka=lista.get(...klucz)?.wersja===q.wersja+1
    wymagaj(powtorka||!wykonany(q.id),409)
    const przeczytane=!wlasna&&!stanOdczytu(klucz,q.wersja).nieprzeczytane
    const wynik=zmiana(p,s,nowa,'zapis',klucz,(nr,stary)=>{
      zapiszDopisek.run(...klucz,nr,stary.data,wlasna?odbiorcaPlanu(p,s,klucz[1]):null)
      // Własna zmiana nie jest nowością od trenera.
      if(przeczytane)odnotuj.run('plan/'+klucz[2],p.wykonaj(s,'seria').data,'wersja/'+nr,...klucz,nr)
    })
    return {...wynik,id:q.id}
  }
  // Historia jednej jednostki: każda wersja z autorem. Z cudzej ręki w planie trenera są wyłącznie przesunięcia zawodnika.
  function wersje(org,konto,trener,id){
    const wlasna=id>WLASNE,klucz=[org,konto,wlasna?konto:trener],zmiany=new Map(dopiski.all(...klucz).map(w=>[w.wersja,w]))
    return wersjeJednostki.all(...klucz,wlasna?id-WLASNE:id).map(w=>({...w,id,autor:[ZNAK,ZDJETY].includes(zmiany.get(w.wersja)?.odbiorca)?'zmiana trenera':wlasna||zmiany.has(w.wersja)?'zawodnik':'trener',
      ...(zmiany.get(w.wersja)?.z_dnia?{zDnia:zmiany.get(w.wersja).z_dnia}:{}),...(wlasna?{odbiorca:zmiany.get(w.wersja)?.odbiorca??null}:{})}))
  }
  // Dla warsztatu trenera: te same wersje, te same zasady dnia wolnego i jeden zapis planu.
  const warsztat={
    sprawdz:w=>sprawdz({...w,id:null,cel:'-',data:'2026-01-01',wersja:0}),
    aktywne:klucz=>aktywne.all(...klucz).filter(w=>w.decyzja!=='odwołano'),
    wersja:klucz=>lista.get(...klucz)?.wersja??0,
    zapisana:(klucz,nr)=>poWersji.get(...klucz,nr),
    data:(klucz,id)=>poNumerze.get(...klucz,id),
    dopisz(klucz,w,decyzja,czas=Date.now()){
      const nr=warsztat.wersja(klucz)+1,id=w.id??nr
      dopisz.run(...klucz,nr,id,w.data,w.typ,w.metry??0,czas,decyzja)
      szczegoly(klucz,nr,w)
      return nr
    }
  }
  // Własny plan zapisany naraz: każda wersja mówi też, komu wtedy była pokazana.
  const dopiszWlasny=(klucz,w,decyzja,odbiorca)=>zapiszDopisek.run(...klucz,warsztat.dopisz(klucz,w,decyzja),null,odbiorca)
  // Zmiana wielu jednostek naraz: wszystkie wersje mają ten sam czas, a przesunięcie zawodnika nadal mówi, z jakiego dnia.
  const dopiszZmiane=(klucz,w,decyzja,czas,zDnia,odbiorca)=>{
    const nr=warsztat.dopisz(klucz,w,decyzja,czas)
    if(klucz[1]===klucz[2])zapiszDopisek.run(...klucz,nr,zDnia,odbiorca)
    return nr
  }
  const grupyZmian=db.prepare('SELECT czas,min(wersja) AS od,max(wersja) AS do,count(*) AS ile FROM plan_biegow WHERE org=? AND konto=? AND trener=? GROUP BY czas ORDER BY czas DESC LIMIT ?')
  // Plan z BiegaMy.run: ta sama kontrola, te same zasady dnia i ten sam zapis co przy trenerze. Transakcję prowadzi narzędzie przejścia.
  // dawna: treść, z jaką jednostka weszła poprzednio. Kto zmienił ją od tego czasu w One, ten ma pierwszeństwo.
  const trescDawnej=w=>JSON.stringify([w.data,w.typ,w.metry??null,w.minuty??null,w.odcinki??null,w.opis??''])
  const nietknieta=(klucz,id,dawna)=>{
    const obecna=poNumerze.get(...klucz,id)
    return obecna?.decyzja==='zapis'&&!!dawna&&trescDawnej(obecna)===trescDawnej(dawna)?obecna:null
  }
  const autorzy=db.prepare('SELECT DISTINCT trener FROM plan_biegow WHERE org=? AND konto=? AND id=? AND trener<>konto ORDER BY czas DESC')
  const zDawnych={
    wpisz(klucz,lista,{odbiorca}={}){
      for(const {jednostka} of lista)sprawdz({...jednostka,cel:klucz[1],id:null,wersja:0})
      const powod=({jednostka,id,dawna})=>id==null?null:!nietknieta(klucz,id,dawna)?'w-one':trescDawnej(jednostka)===trescDawnej(dawna)?'bez-zmian':null
      const wynik=lista.map(x=>({id:x.id??null,powod:powod(x)})),wDrodze=new Set(wynik.filter(w=>!w.powod&&w.id!==null).map(w=>w.id))
      // Zamiana dwóch dni to dwie zmiany naraz: jednostki, które też się zaraz przesuną, nie zajmują dnia. Dzień wolny i mobilność wchodzą na końcu.
      const samotna=w=>['Dzień wolny','Mobilność'].includes(w.typ),kolejnosc=lista.map((x,i)=>i).sort((a,b)=>samotna(lista[a].jednostka)-samotna(lista[b].jednostka)||a-b)
      for(const i of kolejnosc)if(!wynik[i].powod){
        const {jednostka:w,dawna,czas}=lista[i],{id}=wynik[i]
        if(kolizjaDnia(aktywne.all(...klucz).filter(x=>x.id===id||!wDrodze.has(x.id)),{...w,...(id===null?{}:{id})})){
          wynik[i].powod='zajety-dzien'
          // Odpoczynek z nieaktualnego dnia nie zostaje obok treningu, który właśnie tam wszedł.
          if(id!==null&&samotna(dawna))zDawnych.odwolaj(klucz,id,dawna,czas)
        }else{
          const wersja=wynik[i].wersja=warsztat.wersja(klucz)+1
          wynik[i].id=id??wersja
          dopisz.run(...klucz,wersja,wynik[i].id,w.data,w.typ,w.metry??0,czas,'zapis')
          szczegoly(klucz,wersja,w)
          if(odbiorca!==undefined)zapiszDopisek.run(...klucz,wersja,null,odbiorca)
        }
        wDrodze.delete(id)
      }
      return wynik
    },
    nieprzeczytane:klucz=>stanOdczytu(klucz,warsztat.wersja(klucz)).nieprzeczytane,
    // W czyim kalendarzu stoi dawna jednostka. Historia osoby nie przechowuje numeru trenera, więc rozpoznajemy ją po treści, z którą weszła.
    trener:(org,konto,id,dawna)=>autorzy.all(org,konto,id).map(w=>w.trener).find(t=>wersjeJednostki.all(org,konto,t,id).some(w=>trescDawnej(w)===trescDawnej(dawna)))??null,
    // Trener skasował trening w starej aplikacji. W One zostaje odwołany, więc da się go przywrócić.
    odwolaj(klucz,id,dawna,czas){
      const obecna=nietknieta(klucz,id,dawna)
      if(!obecna)return null
      const wersja=warsztat.wersja(klucz)+1
      dopisz.run(...klucz,wersja,id,obecna.data,obecna.typ,obecna.metry??0,czas,'odwołano')
      szczegoly(klucz,wersja,obecna)
      return wersja
    }
  }
  // Kopie oraz ich cofnięcie są dodatkowymi wersjami w tym samym planie.
  db.exec(`CREATE TABLE IF NOT EXISTS kopie_planow(
    nr INTEGER PRIMARY KEY, org TEXT NOT NULL, trener TEXT NOT NULL, zrodlo TEXT NOT NULL,
    parametry TEXT NOT NULL, cofnieto INTEGER NOT NULL DEFAULT 0,
    UNIQUE(org,trener,zrodlo,parametry)
  ) STRICT`)
  const ostatniaKopia=db.prepare('SELECT nr,parametry,cofnieto FROM kopie_planow WHERE org=? AND trener=? AND zrodlo=? ORDER BY nr DESC LIMIT 1')
  function uczestnicy(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    wymagaj(q&&Object.keys(q).sort().join()==='cel,dni,doKogo,id,wersja')
    const {cel,wersja,id,dni,doKogo}=q
    wymagaj(typeof cel==='string'&&Number.isSafeInteger(wersja)&&wersja>0)
    wymagaj(Number.isInteger(dni)&&Math.abs(dni)<=366)
    wymagaj(Array.isArray(id)&&id.length>0&&id.length<=31&&new Set(id).size===id.length)
    wymagaj(id.every(n=>Number.isSafeInteger(n)&&n>0&&n<=wersja))
    wymagaj(Array.isArray(doKogo)&&doKogo.length>0&&doKogo.length<=12)
    wymagaj(doKogo.every(a=>a&&Object.keys(a).sort().join()==='cel,wersja'&&typeof a.cel==='string'&&Number.isSafeInteger(a.wersja)&&a.wersja>=0))
    wymagaj(new Set(doKogo.map(a=>a.cel)).size===doKogo.length)
    const klucz=zakres(p,s,cel)
    const cele=doKogo.map(a=>({...a,klucz:zakres(p,s,a.cel)}))
    return {klucz,cele}
  }
  function transakcja(fn){
    db.exec('BEGIN IMMEDIATE')
    try{
      const wynik=fn()
      db.exec('COMMIT')
      return wynik
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
  }
  function przesun(data,dni){
    const po=new Date(Date.parse(data)+dni*86400000).toISOString().slice(0,10)
    wymagaj(po.startsWith('20'))
    return po
  }
  function kopiuj(p,s,q){
    const {klucz,cele}=uczestnicy(p,s,q)
    const [org,cel,trener]=klucz
    const parametry=JSON.stringify({cel,wersja:q.wersja,id:q.id,dni:q.dni,
      doKogo:cele.map(({cel,wersja})=>({cel,wersja}))})
    return transakcja(()=>{
      const poprzednia=ostatniaKopia.get(org,trener,cel)
      if(poprzednia?.parametry===parametry){
        wymagaj(!poprzednia.cofnieto,409)
        return {nr:poprzednia.nr,ponowienie:true}
      }
      wymagaj(lista.get(...klucz)?.wersja===q.wersja,409)
      const wpisy=q.id.map(id=>{
        const w=poNumerze.get(...klucz,id)
        wymagaj(w&&w.decyzja!=='odwołano',409)
        return {...w,data:przesun(w.data,q.dni)}
      })
      // Nie dubluj jednostek przy nakładaniu się bloków. Dwa równe treningi jednego dnia w samym bloku to nadal dwa treningi.
      const sygnatura=w=>[w.data,w.typ,w.minuty,w.metry,czasPlanu(w)].join('/')
      const czas=Date.now()
      for(const a of cele){
        wymagaj((lista.get(...a.klucz)?.wersja??0)===a.wersja,409)
        const zajete=new Set(aktywne.all(...a.klucz).filter(w=>w.decyzja!=='odwołano').map(sygnatura))
        let nr=a.wersja
        for(const w of wpisy){
          wolnyDzien(aktywne.all(...a.klucz),{...w,id:null})
          wymagaj(!zajete.has(sygnatura(w)),409)
          nr++
          dopisz.run(...a.klucz,nr,nr,w.data,w.typ,w.metry??0,czas,'zapis')
          szczegoly(a.klucz,nr,w)
        }
      }
      const wynik=db.prepare('INSERT INTO kopie_planow(org,trener,zrodlo,parametry) VALUES(?,?,?,?)').run(org,trener,cel,parametry)
      return {nr:wynik.lastInsertRowid,ponowienie:false}
    })
  }
  function cofnij(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    wymagaj(q&&Object.keys(q).sort().join()==='cel,nr'&&Number.isSafeInteger(q.nr)&&q.nr>0)
    const [org,cel,trener]=zakres(p,s,q.cel)
    return transakcja(()=>{
      const kopia=ostatniaKopia.get(org,trener,cel)
      wymagaj(kopia?.nr===q.nr,409)
      const parametry=JSON.parse(kopia.parametry)
      const {cele}=uczestnicy(p,s,parametry)
      if(kopia.cofnieto)return {ponowienie:true}
      const czas=Date.now()
      for(const a of cele){
        let wersja=a.wersja+parametry.id.length
        wymagaj(lista.get(...a.klucz)?.wersja===wersja,409)
        for(let i=1;i<=parametry.id.length;i++){
          const w=poNumerze.get(...a.klucz,a.wersja+i)
          wymagaj(w?.decyzja==='zapis',409)
          wersja++
          dopisz.run(...a.klucz,wersja,w.id,w.data,w.typ,w.metry??0,czas,'odwołano')
          szczegoly(a.klucz,wersja,w)
        }
      }
      db.prepare('UPDATE kopie_planow SET cofnieto=1 WHERE nr=?').run(q.nr)
      return {ponowienie:false}
    })
  }
  function grupa(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    const {osoby,stron,strona}=p.wykonaj(s,'pulpit',q)
    return {stron,strona,osoby:osoby.map(({id,nazwa})=>({id,nazwa,wersja:ostatniaWersja(p,s,id)}))}
  }
  function kopiaDoCofniecia(p,s,klucz){
    const [org,cel,trener]=klucz
    const k=ostatniaKopia.get(org,trener,cel)
    if(!k||k.cofnieto)return null
    const q=JSON.parse(k.parametry)
    try{
      const {cele}=uczestnicy(p,s,q)
      if(cele.some(a=>lista.get(...a.klucz)?.wersja!==a.wersja+q.id.length))return null
      const wpisy=q.id.map((_,i)=>poNumerze.get(...cele[0].klucz,cele[0].wersja+i+1))
      const odbiorcy=cele.map(a=>p.nazwaPodopiecznego(s,a.cel))
      return {nr:k.nr,osoby:cele.length,odbiorcy,biegi:q.id.length,wpisy}
    }catch(e){
      if(e.kod===403)return null
      throw e
    }
  }
  function tydzien(p,s,poniedzialek){
    const klucz=zakres(p,s)
    const dni=Array.from({length:7},()=>[])
    if(klucz)for(const {data,...w} of wTygodniu.all(...klucz,poniedzialek,poniedzialek)){
      const indeks=(Date.parse(data)-Date.parse(poniedzialek))/86400000
      dni[indeks].push(w)
    }
    const {org,konto}=p.kontekst(s)
    // Osoba, która jest własnym trenerem (konto laboratoryjne), ma jeden plan, a nie dwa.
    if(klucz?.[2]!==konto)for(const {data,...w} of wTygodniu.all(org,konto,konto,poniedzialek,poniedzialek))
      dni[(Date.parse(data)-Date.parse(poniedzialek))/86400000].push(zPrzesunieciem(w))
    return dni
  }
  // Tydzień dla ekranów, które znają siedem nazw: prowadzenie mobilności, tablica grupy i żywienie. Numerem zlecenia jest chwila
  // zaplanowania, bo numery biegów powtarzają się u kolejnych trenerów. Dzień bez wpisu zostaje pusty, a nie „odpoczynek”.
  const zaplanowano=db.prepare('SELECT czas FROM plan_biegow WHERE org=? AND konto=? AND trener=? AND wersja=?')
  function siatka(org,konto,trener,poniedzialek){
    const klucz=[org,konto,trener],plan=Array(7).fill(''),zlecenia=Array(7).fill(0)
    for(const w of wTygodniu.all(...klucz,poniedzialek,poniedzialek)){
      const i=(Date.parse(w.data)-Date.parse(poniedzialek))/86400000
      if(plan[i]&&w.typ!=='Mobilność')continue
      plan[i]=w.typ
      zlecenia[i]=zaplanowano.get(...klucz,w.id).czas
    }
    return {plan,zlecenia,wersja:lista.get(...klucz)?.wersja??0}
  }
  const poWersji=zapytanie(`SELECT id,typ,metry,decyzja,${aktualny} AS aktualna,${dodatkowe} FROM plan_biegow AS b
    WHERE org=? AND konto=? AND trener=? AND wersja=?`)
  return {...dziennikOdcinkow(db,zakres,poWersji,wycofajImport,wlasnyFit),mojKlucz,dopiszWlasny,dopiszZmiane,zmianyNaraz:(klucz,limit)=>grupyZmian.all(...klucz,limit),kopiuj,cofnij,grupa,czytaj,dawne,otrzymanePlany,zapisz,decyzjaBiegu,historiaBiegow,ostatniaWersja,okresy,sprzedPrzerwy,jednostka:(...q)=>poWersji.get(...q),tydzien,siatka,powiadomienie,odczytano,wlasne,zapiszWlasny,decyzjaWlasna,przesunTrening,wersje,odbiorcaPlanu,warsztat,zDawnych}
}

// Identyfikatory są lokalne dla jednej relacji, nie są identyfikatorami kont.
export function kalendarzBiegow(stan){
  return ({org,konto,daty})=>{
    if(!stan?.plan.length)return null
    const zawodnik='profil-lokalny'
    // Nie dopasowuj importu do innej jednostki w niejednoznacznym dniu.
    const mieszane=new Set(stan.plan.filter(czasPlanu).map(w=>w.data))
    const plany=stan.plan.filter(w=>!pozabiegowy(w)&&daty.includes(w.data)&&!mieszane.has(w.data)).map(w=>({
      id:'bieg-'+w.id,wersja:w.wersja,athlete_id:zawodnik,date:w.data,type:w.typ,status:'planned',distance_km:w.metry/1000
    }))
    return {org,konto,zawodnik,plany}
  }
}
