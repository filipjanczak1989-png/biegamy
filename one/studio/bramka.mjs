// Inteligentna recepcja: identyfikatory, jedna decyzja o wejściu z powodami, obecni w obiekcie, goście, praca po awarii i prywatne powitanie.
// Zamka ani bramki tu nie ma. Decyzja jest informacją dla człowieka albo ekranu.
import {createHash,randomInt} from 'node:crypto'
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,wPolsce,dodajDni,numer,naGodzine} from './wspolne.mjs'

export const RODZAJE_IDENTYFIKATOROW=Object.freeze({rfid:'Karta albo opaska RFID',nfc:'Znacznik NFC',kod:'Kod kreskowy'})
const POBYT_MS=4*3600000
export function bramkaStudia(db,{zegar,dziennik,obiekt,karnety,kasa,terminy}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_identyfikatory(org TEXT NOT NULL,id TEXT NOT NULL,konto TEXT NOT NULL,rodzaj TEXT NOT NULL,skrot TEXT NOT NULL,koncowka TEXT NOT NULL,wydal TEXT,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE UNIQUE INDEX IF NOT EXISTS studio_identyfikatory_skrot ON studio_identyfikatory(org,skrot);
  CREATE TABLE IF NOT EXISTS studio_wyjscia(nr INTEGER PRIMARY KEY,org TEXT NOT NULL,konto TEXT NOT NULL,lokalizacja TEXT NOT NULL,czas INTEGER NOT NULL,dzien TEXT NOT NULL,sposob TEXT NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS studio_wyjscia_dnia ON studio_wyjscia(org,dzien);
  CREATE TABLE IF NOT EXISTS studio_limity(org TEXT NOT NULL,lokalizacja TEXT NOT NULL,osob INTEGER,zaproszen INTEGER NOT NULL,wersja INTEGER NOT NULL,PRIMARY KEY(org,lokalizacja)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_goscie(org TEXT NOT NULL,id TEXT NOT NULL,zaprosil TEXT,skrot TEXT NOT NULL,do TEXT NOT NULL,wszedl INTEGER,lokalizacja TEXT,czas INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT`)
  const skrot=(org,n)=>createHash('sha256').update('biegamy-identyfikator/'+org+'/'+n).digest('hex')
  const teraz=()=>wPolsce(zegar())
  // Czytniki dopisują spacje, dwukropki i różną wielkość liter do tego samego numeru.
  const czysty=n=>{const t=typeof n==='string'?n.replace(/[\s:-]/g,'').toUpperCase():'';wymagaj(/^[A-Z0-9]{6,32}$/.test(t),400,'Numer ma od 6 do 32 znaków.');return t}
  const limit=(org,lok)=>db.prepare('SELECT * FROM studio_limity WHERE org=? AND lokalizacja=?').get(org,lok)??{osob:null,zaproszen:0,wersja:0}
  function obecni(k,lok){
    const d=teraz().dzien,wy=db.prepare('SELECT konto,MAX(czas) AS czas FROM studio_wyjscia WHERE org=? AND dzien=? AND lokalizacja=? GROUP BY konto').all(k.org,d,lok),kiedy=new Map(wy.map(x=>[x.konto,x.czas])),m=new Map()
    for(const w of karnety.wejsciaDnia({...k,miejsca:[lok]},d,d))if(w.czas>(kiedy.get(w.konto)??0)&&zegar()-w.czas<POBYT_MS&&w.czas>(m.get(w.konto)??0))m.set(w.konto,w.czas)
    const goscie=db.prepare('SELECT COUNT(*) AS n FROM studio_goscie WHERE org=? AND lokalizacja=? AND wszedl>?').get(k.org,lok,zegar()-POBYT_MS).n
    return {osoby:m,goscie,razem:m.size+goscie}
  }
  // Pełny obiekt nie wpuszcza nikogo nowego. Kto już jest w środku, może zeskanować kod ponownie.
  function pelny(k,konto,lok){
    const l=limit(k.org,lok).osob
    if(l===null||l===undefined)return null
    const o=obecni(k,lok)
    return o.razem>=l&&!o.osoby.has(konto)?'W obiekcie jest komplet osób ('+l+'). Poczekaj, aż ktoś wyjdzie.':null
  }
  const poNumerze=(org,n)=>db.prepare('SELECT * FROM studio_identyfikatory WHERE org=? AND skrot=?').get(org,skrot(org,czysty(n)))
  function decyzja(k,konto,lok){
    const t=teraz(),kl=karnety.klientOk(k,konto),l=karnety.karnety(k.org,konto).map(w=>({w,o:karnety.opisKarnetu(k,w)})),g=obiekt.otwarteW(k.org,lok,t.dzien),powody=[]
    const dodaj=(co,ok,opis)=>powody.push({co,ok,opis})
    dodaj('godziny',!!g&&t.minuta>=g[0]-60&&t.minuta<=g[1],g?'Obiekt czynny '+naGodzine(g[0])+'–'+naGodzine(g[1]):'Obiekt jest dziś zamknięty.')
    const czynne=l.filter(({o})=>['czynny','zawieszony','wykorzystany'].includes(o.stan))
    const dobry=karnety.wybierz(k.org,konto,{dzien:t.dzien,miejsce:lok,rodzaj:'sala',minuta:t.minuta},k.port.uzycieKarnetu)
    if(dobry){const o=karnety.opisKarnetu(k,dobry);dodaj('karnet',true,o.nazwa+', do '+o.do+(o.zostalo===null?'':', wejść '+o.zostalo))}
    else if(kl.wejscia>0)dodaj('karnet',true,'Wejścia przyznane w recepcji: '+kl.wejscia)
    else if(!czynne.length)dodaj('karnet',false,l.some(({o})=>o.stan==='zakonczony')?'Karnet się skończył.':l.some(({o})=>o.stan==='przyszly')?'Karnet zaczyna się później.':'Brak karnetu.')
    for(const {w,o} of dobry?[]:czynne){
      if(o.stan==='zawieszony')dodaj('pauza',false,o.nazwa+': zawieszony do '+o.pauza[1])
      else if(o.stan==='wykorzystany')dodaj('wejscia',false,o.nazwa+': wejścia wykorzystane')
      else if(o.lokalizacje&&!o.lokalizacje.includes(lok))dodaj('lokalizacja',false,o.nazwa+': nie obejmuje tej lokalizacji')
      else if(!['wszystko','sala'].includes(o.obejmuje))dodaj('zakres',false,o.nazwa+': tylko '+(o.obejmuje==='grupowe'?'zajęcia grupowe':'treningi indywidualne'))
      else dodaj('czas',false,o.nazwa+': '+(kasa.ograniczenie(k.org,w,t)??'nie działa teraz'))
    }
    const komplet=pelny(k,konto,lok)
    dodaj('komplet',!komplet,komplet??'Są wolne miejsca w obiekcie')
    const saldo=kasa.saldoOsoby(k.org,konto)
    // Zaległość jest informacją dla recepcji, a nie powodem odmowy.
    return {wolno:powody.every(p=>p.ok||['pauza','wejscia','lokalizacja','zakres','czas'].includes(p.co)&&(!!dobry||kl.wejscia>0)),powody,naZajecia:karnety.terminyDni({...k,miejsca:[lok]},t.dzien,t.dzien).some(({z,t:x})=>!x.odwolany&&z.lista.includes(konto)),doZaplaty:Math.max(0,saldo)}
  }
  function wyjdz(k,konto,lok,sposob){
    karnety.klientOk(k,konto)
    wymagaj(obecni(k,lok).osoby.has(konto),409,'Ta osoba nie ma dziś otwartej wizyty.')
    db.prepare('INSERT INTO studio_wyjscia(org,konto,lokalizacja,czas,dzien,sposob) VALUES(?,?,?,?,?,?)').run(k.org,konto,lok,zegar(),teraz().dzien,sposob)
    return {wyszedl:true}
  }
  const polecenia={
    identyfikatory:['WMR','bramka',(k,q)=>{pola(q,'konto');karnety.klientOk(k,q.konto);return db.prepare('SELECT id,rodzaj,koncowka,czas FROM studio_identyfikatory WHERE org=? AND konto=? ORDER BY czas').all(k.org,q.konto)}],
    dodajIdentyfikator:['WMR','bramka',(k,q)=>{
      pola(q,'konto rodzaj numer')
      karnety.klientOk(k,q.konto);zListy(q.rodzaj,Object.keys(RODZAJE_IDENTYFIKATOROW))
      const n=czysty(q.numer),juz=poNumerze(k.org,n)
      wymagaj(!juz||juz.konto===q.konto,409,'Ten numer należy do innej osoby.')
      if(juz)return {id:juz.id}
      wymagaj(db.prepare('SELECT COUNT(*) AS n FROM studio_identyfikatory WHERE org=? AND konto=?').get(k.org,q.konto).n<5,409)
      const id='i-'+numer().slice(0,12)
      db.prepare('INSERT INTO studio_identyfikatory VALUES(?,?,?,?,?,?,?,?)').run(k.org,id,q.konto,q.rodzaj,skrot(k.org,n),n.slice(-4),k.konto,zegar())
      dziennik(k,'identyfikator.dodany',q.konto)
      return {id}
    }],
    usunIdentyfikator:['WMRZ','bramka',(k,q)=>{
      pola(q,'id')
      const x=db.prepare('SELECT * FROM studio_identyfikatory WHERE org=? AND id=?').get(k.org,String(q.id))
      wymagaj(x&&(k.kim!=='Z'||x.konto===k.konto),404)
      db.prepare('DELETE FROM studio_identyfikatory WHERE org=? AND id=?').run(k.org,x.id)
      dziennik(k,'identyfikator.usuniety',x.konto)
      return true
    }],
    // Odprawa z powodami: jedna odpowiedź niezależnie od tego, czy to telefon, karta, kod czy nazwisko.
    sprawdzWejscie:['WMR','bramka',(k,q)=>{
      pola(q,'miejsce','konto kod numer')
      const l=obiekt.moja(k,q.miejsce)
      wymagaj([q.konto,q.kod,q.numer].filter(x=>x!==undefined).length===1)
      if(q.numer!==undefined){const x=poNumerze(k.org,q.numer);wymagaj(x,404,'Nie znam tego numeru.');return {...karnety.odprawaOsoby(k,x.konto,l.id,x.rodzaj),konto:x.konto,decyzja:decyzja(k,x.konto,l.id)}}
      const o=karnety.polecenia.odprawa[2](k,{miejsce:l.id,...(q.kod===undefined?{konto:q.konto}:{kod:q.kod})}),konto=karnety.osobaOdprawy(o.odprawa)
      return {...o,konto,decyzja:decyzja(k,konto,l.id)}
    }],
    obecniTeraz:['WMR','bramka',(k,q)=>{
      pola(q,'miejsce')
      const l=obiekt.moja(k,q.miejsce),o=obecni(k,l.id),nazwy=new Map(k.port.klienci().map(x=>[x.id,x.nazwa]))
      return {limit:limit(k.org,l.id).osob,razem:o.razem,goscie:o.goscie,osoby:[...o.osoby].map(([konto,od])=>({konto,nazwa:nazwy.get(konto)??'Dawny klient',od})).sort((a,b)=>b.od-a.od)}
    }],
    odnotujWyjscie:['WMR','bramka',(k,q)=>{pola(q,'konto miejsce');return wyjdz(k,q.konto,obiekt.moja(k,q.miejsce).id,'recepcja')}],
    limitOsob:['WM','bramka',(k,q)=>{
      pola(q,'miejsce','osob zaproszen wersja')
      const l=obiekt.moja(k,q.miejsce),x=limit(k.org,l.id)
      if(q.wersja===undefined){pola(q,'miejsce');return {osob:x.osob,zaproszen:x.zaproszen,wersja:x.wersja}}
      wymagaj(k.kim==='W'||!k.kierownik,403)
      db.prepare('INSERT OR REPLACE INTO studio_limity VALUES(?,?,?,?,?)').run(k.org,l.id,q.osob===undefined||q.osob===null?null:liczba(q.osob,1,20000),liczba(q.zaproszen??x.zaproszen,0,10),obiekt.wersja(x.wersja,q))
      dziennik(k,'limit.osob',l.id)
      return true
    }],
    // Gość nie ma konta, więc studio zapisuje tylko, że ktoś wszedł. Bez imienia i bez kontaktu.
    zaprosGoscia:['Z','bramka',(k,q)=>{
      pola(q)
      karnety.klientOk(k,k.konto)
      const d=teraz().dzien,ile=Math.max(...obiekt.lokalizacje(k.org).map(l=>limit(k.org,l.id).zaproszen)),uzyte=db.prepare('SELECT COUNT(*) AS n FROM studio_goscie WHERE org=? AND zaprosil=? AND czas>?').get(k.org,k.konto,zegar()-30*86400000).n
      wymagaj(ile>uzyte,409,ile?'Zaproszenia na ten miesiąc są wykorzystane.':'To studio nie wydaje zaproszeń.')
      let kod
      do kod='G'+String(randomInt(0,1e8)).padStart(8,'0');while(db.prepare('SELECT 1 FROM studio_goscie WHERE org=? AND skrot=?').get(k.org,skrot(k.org,kod)))
      db.prepare('INSERT INTO studio_goscie VALUES(?,?,?,?,?,NULL,NULL,?)').run(k.org,numer(),k.konto,skrot(k.org,kod),dodajDni(d,14),zegar())
      return {kod,do:dodajDni(d,14),zostalo:ile-uzyte-1}
    }],
    wpuscGoscia:['WMR','bramka',(k,q)=>{
      pola(q,'kod miejsce')
      const l=obiekt.moja(k,q.miejsce),kod=tekst(q.kod,12,9).toUpperCase(),g=db.prepare('SELECT * FROM studio_goscie WHERE org=? AND skrot=?').get(k.org,skrot(k.org,kod)),komplet=pelny(k,'',l.id)
      wymagaj(g&&!g.wszedl&&g.do>=teraz().dzien,409,'Zaproszenie wygasło albo było już użyte.')
      wymagaj(!komplet,409,komplet)
      wymagaj(db.prepare('UPDATE studio_goscie SET wszedl=?,lokalizacja=? WHERE org=? AND id=? AND wszedl IS NULL').run(zegar(),l.id,k.org,g.id).changes===1,409)
      dziennik(k,'gosc.wszedl',l.id)
      return true
    }],
    // Lista na wypadek awarii: recepcja drukuje ją rano i ma z czym pracować bez sieci.
    listaAwaryjna:['WMR','bramka',(k,q)=>{
      pola(q,'miejsce')
      const l=obiekt.moja(k,q.miejsce),t=teraz()
      return {dzien:t.dzien,miejsce:l.nazwa,osoby:k.port.klienci().map(o=>{
        const w=karnety.wybierz(k.org,o.id,{dzien:t.dzien,miejsce:l.id,rodzaj:'sala'},k.port.uzycieKarnetu),z=karnety.terminyDni({...k,miejsca:[l.id]},t.dzien,t.dzien).filter(({z,t:x})=>!x.odwolany&&z.lista.includes(o.id)).map(({t:x})=>x.godzina+' '+x.nazwa)
        return w||o.wejscia>0||z.length?{nazwa:o.nazwa,karnet:w?karnety.koniec(w):o.wejscia>0?'wejścia: '+o.wejscia:null,zajecia:z}:null
      }).filter(Boolean).sort((a,b)=>a.nazwa.localeCompare(b.nazwa,'pl'))}
    }],
    // Wejścia zapisane na kartce podczas awarii. Najwyżej z ostatnich dwóch dni, każde z własnym kluczem, więc powtórka niczego nie dubluje.
    dopiszWejscia:['WMR','bramka',(k,q)=>{
      pola(q,'miejsce wejscia')
      const l=obiekt.moja(k,q.miejsce)
      wymagaj(Array.isArray(q.wejscia)&&q.wejscia.length&&q.wejscia.length<=200)
      return q.wejscia.map(w=>{
        pola(w,'klucz konto czas');kluczOk(w.klucz);liczba(w.czas,zegar()-48*3600000,zegar())
        try{return {klucz:w.klucz,...karnety.zalegle(k,w,l.id)}}catch(e){if(!e.kod)throw e;return {klucz:w.klucz,zapisano:false,powod:e.message}}
      })
    }],
    // Pełne powitanie widzi tylko ta osoba na swoim telefonie. Na wspólnym ekranie zostaje samo imię.
    powitanie:['Z','bramka',(k,q)=>{
      pola(q)
      const kl=karnety.klientOk(k,k.konto),t=teraz(),imie=kl.nazwa.split(' ')[0],plan=k.plan?.()??[],rez=karnety.rezerwacje(k.org,t.dzien,t.dzien).filter(r=>r.konto===k.konto&&r.stan!=='odwolana'&&r.do>t.minuta)[0],st=rez&&obiekt.stanowiska(k.org).find(s=>s.id===rez.stanowisko)
      const zaj=karnety.terminyDni({...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},t.dzien,t.dzien).find(({z,t:x})=>!x.odwolany&&z.lista.includes(k.konto)&&x.do>t.minuta)?.t
      const zdania=['Cześć, '+imie+'!']
      if(plan[0])zdania.push('Dzisiaj masz w planie: '+plan[0].opis+'.')
      if(zaj)zdania.push(zaj.od>t.minuta?'O '+zaj.godzina+' zaczynają się Twoje zajęcia: '+zaj.nazwa+'.':'Trwają Twoje zajęcia: '+zaj.nazwa+'.')
      if(st){const za=rez.od-t.minuta;zdania.push(za>0?'Twoje stanowisko, '+st.nazwa+', będzie Twoje za '+za+' min.':'Twoje stanowisko, '+st.nazwa+', czeka na Ciebie do '+naGodzine(rez.do)+'.')}
      if(!plan[0]&&!zaj&&!st)zdania.push('Nie masz dziś nic zarezerwowanego. Wybierz wolne stanowisko albo zajęcia.')
      return {tekst:zdania.join(' '),pytanie:plan[0]?'Czy przygotować trening?':null,plan:plan[0]?.nr??null,stanowisko:st?.id??null,publicznie:'Cześć, '+imie+'!'}
    }]
  }
  return {polecenia,decyzja,obecni,pelny,wyjdz,poNumerze,limit,czysty,terminy}
}
