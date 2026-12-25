// Zajęcia na żywo: wspólny scenariusz, uczestnicy w sali i zdalnie, ekran wyników, podsumowanie, wyzwania i ligi studiów.
// Wynik liczy ukończone kroki, a nie prędkość. Metry z maszyn i World zostają w zajęciach: nie trafiają do dziennika sportu, odznak ani akcji.
// Odznaki, pojedynki i społeczność osób należą do Heritage. Tutaj są tylko wspólne liczby grupy i studia.
import {randomBytes} from 'node:crypto'
import {wymagaj,pola,tekst,liczba,zListy,kluczOk,dzienOk,wPolsce,roznicaDni,naGodzine,dodajDni} from './wspolne.mjs'

export const PROG_ANONIMOWOSCI=5
const MIARY={wizyty:'Wizyty na osobę',osoby:'Osoby, które przyszły'}
const czasZajec=(s,t)=>Math.max(0,(s.stan==='pauza'?s.pauza_od:s.stan==='koniec'?s.koniec:t)-s.start-s.przesuniecie)
export function krokW(kroki,ms){
  let od=0
  for(let i=0;i<kroki.length;i++){
    const d=kroki[i].sekundy*1000
    if(ms<od+d)return {nr:i,zostaloMs:od+d-ms,...kroki[i]}
    od+=d
  }
  return null
}
// Kwestia prowadzącego: słowa ze scenariusza, bez wymyślania i bez oceny osoby.
export const kwestia=(krok,nastepny)=>krok?krok.nazwa+'. '+(krok.wskazowka||'Własne tempo.')+(krok.zostaloMs<=15000&&nastepny?' Za chwilę: '+nastepny.nazwa+'.':''):'To już koniec. Dziękuję za wspólny trening.'

export function zajeciaNaZywo(db,{zegar,obiekt,karnety,scenariusze,dziennik,komunikat}){
  db.exec(`CREATE TABLE IF NOT EXISTS studio_sesje(org TEXT NOT NULL,id TEXT NOT NULL,termin TEXT NOT NULL,lokalizacja TEXT NOT NULL,nazwa TEXT NOT NULL,kroki TEXT NOT NULL,tryb TEXT NOT NULL,prowadzi TEXT NOT NULL,prowadzacy TEXT,stan TEXT NOT NULL,start INTEGER NOT NULL,
    pauza_od INTEGER,przesuniecie INTEGER NOT NULL,koniec INTEGER,podsumowanie TEXT,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_uczestnicy(org TEXT NOT NULL,sesja TEXT NOT NULL,konto TEXT NOT NULL,miejsce INTEGER NOT NULL,zdalnie INTEGER NOT NULL,pseudonim TEXT,kroki TEXT NOT NULL,metry INTEGER NOT NULL,PRIMARY KEY(org,sesja,konto)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_wyzwania(org TEXT NOT NULL,id TEXT NOT NULL,nazwa TEXT NOT NULL,cel INTEGER NOT NULL,od TEXT NOT NULL,do TEXT NOT NULL,aktywne INTEGER NOT NULL,PRIMARY KEY(org,id)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_wyzwania_osoby(org TEXT NOT NULL,wyzwanie TEXT NOT NULL,konto TEXT NOT NULL,PRIMARY KEY(org,wyzwanie,konto)) STRICT;
  CREATE TABLE IF NOT EXISTS studio_ligi(id TEXT PRIMARY KEY,nazwa TEXT NOT NULL,miara TEXT NOT NULL,od TEXT NOT NULL,do TEXT NOT NULL,org TEXT NOT NULL,kod TEXT NOT NULL UNIQUE) STRICT;
  CREATE TABLE IF NOT EXISTS studio_ligi_studia(liga TEXT NOT NULL,org TEXT NOT NULL,PRIMARY KEY(liga,org)) STRICT`)
  const jedna=db.prepare('SELECT * FROM studio_sesje WHERE org=? AND id=?'),trwa=db.prepare("SELECT * FROM studio_sesje WHERE org=? AND stan<>'koniec' ORDER BY start DESC")
  const uczestnicy=db.prepare('SELECT * FROM studio_uczestnicy WHERE org=? AND sesja=? ORDER BY miejsce')
  const otworz=s=>s&&{...s,kroki:JSON.parse(s.kroki)}
  const sesja=(org,id)=>{const s=otworz(jedna.get(org,String(id)));wymagaj(s,404);return s}
  const calosc=s=>s.kroki.reduce((n,x)=>n+x.sekundy*1000,0)
  // Porzucone zajęcia kończą się same kwadrans po ostatnim kroku.
  function czynne(org){
    const t=zegar()
    return trwa.all(org).map(otworz).filter(s=>{
      if(s.stan==='trwa'&&czasZajec(s,t)>calosc(s)+900000||t-s.start>6*3600000){zakoncz(s);return false}
      return true
    })
  }
  function tablica(s,{nazwiska=false}={}){
    const l=uczestnicy.all(s.org,s.id).map(u=>({miejsce:u.miejsce,kto:u.pseudonim??'Uczestnik '+u.miejsce,zdalnie:!!u.zdalnie,kroki:JSON.parse(u.kroki).length,metry:u.metry,konto:u.konto}))
    const pelne=s.kroki.length,procent=l.length?Math.round(l.reduce((n,u)=>n+u.kroki/pelne,0)/l.length*100):0
    return {osob:l.length,zdalnie:l.filter(u=>u.zdalnie).length,wspolnie:procent,metry:l.reduce((n,u)=>n+u.metry,0),
      wiersze:l.sort((a,b)=>b.kroki-a.kroki||b.metry-a.metry||a.miejsce-b.miejsce).map(({konto,...u})=>({...u,...(nazwiska?{konto}:{})}))}
  }
  function widok(s,opcje){
    const ms=czasZajec(s,zegar()),krok=s.stan==='koniec'?null:krokW(s.kroki,ms),nast=krok?s.kroki[krok.nr+1]??null:null
    return {id:s.id,termin:s.termin,nazwa:s.nazwa,tryb:s.tryb,prowadzi:s.prowadzi,stan:s.stan,krokow:s.kroki.length,krok,nastepny:nast&&{nazwa:nast.nazwa,sekundy:nast.sekundy},minelo:Math.round(ms/1000),razem:Math.round(calosc(s)/1000),kwestia:s.stan==='pauza'?'Przerwa. Napij się wody.':kwestia(krok,nast),tablica:tablica(s,opcje)}
  }
  function podsumuj(s){
    const t=tablica(s),n=s.kroki.length,
      // Czas z zegara, nie ze scenariusza: przeskoczony krok nie dolicza minut, których nie było.
      min=Math.round(Math.min(zegar()-s.start,calosc(s)+Math.max(0,s.przesuniecie))/60000),pelni=t.wiersze.filter(u=>u.kroki===n).length
    const zdania=[t.osob?'Na zajęciach: '+t.osob+' '+(t.osob===1?'osoba':[2,3,4].includes(t.osob%10)&&![12,13,14].includes(t.osob%100)?'osoby':'osób')+(t.zdalnie?', w tym zdalnie '+t.zdalnie:'')+'.':'Nikt nie dołączył do ekranu zajęć.',min?'Zajęcia trwały '+min+' min.':'Zajęcia trwały krócej niż minutę.']
    if(t.osob)zdania.push('Grupa potwierdziła '+t.wspolnie+'% kroków scenariusza'+(pelni?', cały ukończyło '+pelni:'')+'.')
    if(t.metry)zdania.push('Maszyny i World zapisały razem '+t.metry+' m. To dystans zajęć, bez wpływu na dziennik sportowy.')
    return {osob:t.osob,zdalnie:t.zdalnie,minuty:min,wspolnie:t.wspolnie,ukonczylo:pelni,metry:t.metry,tekst:zdania.join(' ')}
  }
  function zakoncz(s){
    const koncowa={...s,stan:'koniec',koniec:s.stan==='pauza'?s.pauza_od:Math.min(zegar(),s.start+s.przesuniecie+calosc(s)+900000)},p=podsumuj(koncowa)
    if(db.prepare("UPDATE studio_sesje SET stan='koniec',koniec=?,pauza_od=NULL,podsumowanie=? WHERE org=? AND id=? AND stan<>'koniec'").run(koncowa.koniec,JSON.stringify(p),s.org,s.id).changes)
      for(const u of uczestnicy.all(s.org,s.id))komunikat(s.org,u.konto,'podsumowanie',s.nazwa+': '+p.tekst+' Twoje kroki: '+JSON.parse(u.kroki).length+' z '+s.kroki.length+'.',s.id)
    return p
  }
  const prowadziTe=(k,s)=>k.kim!=='T'||s.prowadzacy===k.konto
  function wejscia(k,w){
    const d=wPolsce(zegar()).dzien,koniec=w.do<d?w.do:d
    return w.od>d?[]:karnety.wejsciaDnia(k,w.od,koniec)
  }
  function wynikStudia(k,l){
    const w=wejscia({...k,miejsca:obiekt.lokalizacje(k.org).map(x=>x.id)},l),osob=new Set(w.map(x=>x.konto)).size
    // Przy kilku osobach średnia mówiłaby o konkretnym człowieku.
    if(osob<PROG_ANONIMOWOSCI)return {wynik:null,za_malo:true}
    return {wynik:l.miara==='osoby'?osob:Math.round(10*w.length/osob)/10}
  }
  const polecenia={
    zacznijZajecia:['WMT','zywe',(k,q)=>{
      pola(q,'klucz zajecia scenariusz prowadzi tryb')
      const id=kluczOk(q.klucz),jest=jedna.get(k.org,id)
      if(jest)return {id}
      const z=karnety.znajdzTermin(k,q.zajecia),t=karnety.termin(k,z),c=wPolsce(zegar()),s=scenariusze.jeden(k.org,q.scenariusz)
      wymagaj(s,404)
      wymagaj(k.kim!=='T'||t.prowadzacy===k.konto,403)
      wymagaj(!t.odwolany&&t.data===c.dzien&&c.minuta>=t.od-60&&c.minuta<=t.do+60,409,'Zajęcia można rozpocząć w dniu terminu, do godziny przed i po.')
      wymagaj(!czynne(k.org).some(x=>x.termin===z.id),409,'Te zajęcia już trwają.')
      db.prepare("INSERT INTO studio_sesje VALUES(?,?,?,?,?,?,?,?,?,'trwa',?,NULL,0,NULL,NULL)").run(k.org,id,z.id,z.miejsce,z.nazwa+' · '+s.nazwa,JSON.stringify(s.kroki),zListy(q.tryb,['sala','mieszany','wirtualny']),zListy(q.prowadzi,['trener','czeslaw']),t.prowadzacy,zegar())
      dziennik(k,'zajecia.start',z.id)
      return {id}
    }],
    sterujZajeciami:['WMT','zywe',(k,q)=>{
      pola(q,'id akcja')
      const s=sesja(k.org,q.id),t=zegar()
      wymagaj(prowadziTe(k,s)&&k.miejsca.includes(s.lokalizacja),403)
      wymagaj(s.stan!=='koniec',409)
      zListy(q.akcja,['pauza','wznow','nastepny','koniec'])
      if(q.akcja==='koniec')return zakoncz(s)
      if(q.akcja==='pauza'){
        wymagaj(s.stan==='trwa',409)
        db.prepare("UPDATE studio_sesje SET stan='pauza',pauza_od=? WHERE org=? AND id=?").run(t,k.org,s.id)
      }else if(q.akcja==='wznow'){
        wymagaj(s.stan==='pauza',409)
        db.prepare("UPDATE studio_sesje SET stan='trwa',przesuniecie=przesuniecie+?,pauza_od=NULL WHERE org=? AND id=?").run(t-s.pauza_od,k.org,s.id)
      }else{
        const krok=krokW(s.kroki,czasZajec(s,t))
        wymagaj(krok&&s.stan==='trwa',409)
        db.prepare('UPDATE studio_sesje SET przesuniecie=przesuniecie-? WHERE org=? AND id=?').run(krok.zostaloMs,k.org,s.id)
      }
      return widok(sesja(k.org,s.id))
    }],
    zywe:['WMRTZ',null,(k,q)=>{
      pola(q)
      return czynne(k.org).filter(s=>k.miejsca.includes(s.lokalizacja)&&prowadziTe(k,s)).map(s=>{
        const w=widok(s,{nazwiska:true}),ja=w.tablica.wiersze.find(u=>u.konto===k.konto),z=k.kim==='Z'&&k.port.zajecia().find(x=>x.id===s.termin)
        for(const u of w.tablica.wiersze)delete u.konto
        return {...w,steruje:'WMT'.includes(k.kim),...(z?{ja:ja?{miejsce:ja.miejsce,zdalnie:ja.zdalnie,potwierdzone:JSON.parse(uczestnicy.all(k.org,s.id).find(u=>u.konto===k.konto).kroki)}:null,wSali:z.obecni.includes(k.konto)}:{})}
      })
    }],
    dolaczDoZajec:['Z',null,(k,q)=>{
      pola(q,'id zdalnie pseudonim')
      const s=sesja(k.org,q.id),z=k.port.zajecia().find(x=>x.id===s.termin)
      wymagaj(s.stan!=='koniec',409)
      wymagaj(typeof q.zdalnie==='boolean')
      if(q.pseudonim!==null){
        tekst(q.pseudonim,20,2)
        wymagaj(/^[\p{L}\p{N} .-]+$/u.test(q.pseudonim))
      }
      if(q.zdalnie){
        wymagaj(s.tryb!=='sala',409,'Te zajęcia są tylko w sali.')
        wymagaj(z.lista.includes(k.konto)||karnety.wybierz(k.org,k.konto,{dzien:z.data,miejsce:z.miejsce,rodzaj:'grupowe'},k.port.uzycieKarnetu),409,'Do udziału zdalnego potrzebna jest rezerwacja albo ważny karnet.')
      }else wymagaj(s.tryb!=='wirtualny'&&z.obecni.includes(k.konto),409,'Najpierw potwierdź wejście w recepcji.')
      return obiekt.transakcja(()=>{
        const l=uczestnicy.all(k.org,s.id),ja=l.find(u=>u.konto===k.konto)
        wymagaj(!l.some(u=>u.konto!==k.konto&&u.pseudonim!==null&&u.pseudonim.toLocaleLowerCase('pl')===q.pseudonim?.toLocaleLowerCase('pl')),409,'Ten pseudonim jest zajęty.')
        if(ja)db.prepare('UPDATE studio_uczestnicy SET pseudonim=?,zdalnie=? WHERE org=? AND sesja=? AND konto=?').run(q.pseudonim,Number(q.zdalnie),k.org,s.id,k.konto)
        else db.prepare("INSERT INTO studio_uczestnicy VALUES(?,?,?,?,?,?,'[]',0)").run(k.org,s.id,k.konto,l.reduce((n,u)=>Math.max(n,u.miejsce),0)+1,Number(q.zdalnie),q.pseudonim)
        return true
      })
    }],
    // Krok potwierdza się, gdy trwa albo już minął. Nie da się ukończyć zajęć z góry.
    potwierdzKrok:['Z',null,(k,q)=>{
      pola(q,'id krok')
      const s=sesja(k.org,q.id),u=uczestnicy.all(k.org,s.id).find(x=>x.konto===k.konto)
      wymagaj(u&&s.stan!=='koniec',409)
      liczba(q.krok,0,s.kroki.length-1)
      const teraz=krokW(s.kroki,czasZajec(s,zegar()))
      wymagaj(!teraz||q.krok<=teraz.nr,409,'Ten krok jeszcze się nie zaczął.')
      const l=JSON.parse(u.kroki)
      if(!l.includes(q.krok))db.prepare('UPDATE studio_uczestnicy SET kroki=? WHERE org=? AND sesja=? AND konto=?').run(JSON.stringify([...l,q.krok].sort((a,b)=>a-b)),k.org,s.id,k.konto)
      return true
    }],
    minioneZajecia:['WMTZ',null,(k,q)=>{
      pola(q)
      const l=db.prepare("SELECT * FROM studio_sesje WHERE org=? AND stan='koniec' ORDER BY start DESC LIMIT 60").all(k.org).filter(s=>k.miejsca.includes(s.lokalizacja))
      return l.filter(s=>k.kim==='T'?s.prowadzacy===k.konto:k.kim!=='Z'||uczestnicy.all(k.org,s.id).some(u=>u.konto===k.konto)||karnety.wybierz(k.org,k.konto,{dzien:wPolsce(zegar()).dzien,miejsce:s.lokalizacja,rodzaj:'grupowe'},k.port.uzycieKarnetu))
        .map(s=>({id:s.id,nazwa:s.nazwa,kiedy:wPolsce(s.start).dzien,godzina:naGodzine(wPolsce(s.start).minuta),prowadzi:s.prowadzi,...JSON.parse(s.podsumowanie)}))
    }],
    wyzwania:['WMRTZ',null,(k,q)=>{
      pola(q)
      const wszystkie={...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)}
      return db.prepare('SELECT * FROM studio_wyzwania WHERE org=? AND aktywne=1 ORDER BY do DESC LIMIT 20').all(k.org).map(w=>{
        const osoby=new Set(db.prepare('SELECT konto FROM studio_wyzwania_osoby WHERE org=? AND wyzwanie=?').all(k.org,w.id).map(x=>x.konto)),lista=wejscia(wszystkie,w).filter(x=>osoby.has(x.konto))
        return {id:w.id,nazwa:w.nazwa,cel:w.cel,od:w.od,do:w.do,osob:osoby.size,wynik:lista.length,procent:Math.min(100,Math.round(100*lista.length/w.cel)),...(k.kim==='Z'?{jestem:osoby.has(k.konto),moje:lista.filter(x=>x.konto===k.konto).length}:{})}
      })
    }],
    dodajWyzwanie:['WM','zywe',(k,q)=>{
      pola(q,'klucz nazwa cel od do')
      wymagaj(dzienOk(q.do)>=dzienOk(q.od)&&roznicaDni(q.od,q.do)<=92&&q.do>=wPolsce(zegar()).dzien,400,'Wyzwanie trwa najwyżej trzy miesiące.')
      db.prepare('INSERT INTO studio_wyzwania VALUES(?,?,?,?,?,?,1) ON CONFLICT DO NOTHING').run(k.org,kluczOk(q.klucz),tekst(q.nazwa,60,3),liczba(q.cel,1,100000),q.od,q.do)
      return {id:q.klucz}
    }],
    zakonczWyzwanie:['WM','zywe',(k,q)=>{pola(q,'id');wymagaj(db.prepare('UPDATE studio_wyzwania SET aktywne=0 WHERE org=? AND id=? AND aktywne=1').run(k.org,String(q.id)).changes,404);return true}],
    udzialWWyzwaniu:['Z',null,(k,q)=>{
      pola(q,'id tak')
      wymagaj(typeof q.tak==='boolean')
      wymagaj(db.prepare('SELECT 1 FROM studio_wyzwania WHERE org=? AND id=? AND aktywne=1').get(k.org,String(q.id)),404)
      if(q.tak)db.prepare('INSERT OR IGNORE INTO studio_wyzwania_osoby VALUES(?,?,?)').run(k.org,q.id,k.konto)
      else db.prepare('DELETE FROM studio_wyzwania_osoby WHERE org=? AND wyzwanie=? AND konto=?').run(k.org,q.id,k.konto)
      return true
    }],
    // Liga studiów. Drugie studio wchodzi wyłącznie decyzją swojego właściciela, a widać tylko nazwę i jedną liczbę.
    ligi:['WMZ',null,(k,q)=>{
      pola(q)
      return db.prepare('SELECT l.* FROM studio_ligi l JOIN studio_ligi_studia s ON s.liga=l.id WHERE s.org=? ORDER BY l.do DESC LIMIT 20').all(k.org).map(l=>({id:l.id,nazwa:l.nazwa,miara:MIARY[l.miara],od:l.od,do:l.do,...(k.kim==='W'&&l.org===k.org?{kod:l.kod}:{}),
        studia:db.prepare('SELECT org FROM studio_ligi_studia WHERE liga=? ORDER BY rowid').all(l.id).map(({org})=>{
          const inne=org===k.org?k:k.inna(org)
          return inne&&{nazwa:inne.nazwa,my:org===k.org,...wynikStudia(inne,l)}
        }).filter(Boolean).sort((a,b)=>(b.wynik??-1)-(a.wynik??-1))}))
    }],
    zalozLige:['W','zywe',(k,q)=>{
      pola(q,'klucz nazwa miara od do')
      zListy(q.miara,Object.keys(MIARY))
      wymagaj(dzienOk(q.do)>=dodajDni(dzienOk(q.od),6)&&roznicaDni(q.od,q.do)<=92,400,'Liga trwa od tygodnia do trzech miesięcy.')
      const kod=randomBytes(10).toString('hex')
      obiekt.transakcja(()=>{
        wymagaj(db.prepare('INSERT INTO studio_ligi VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING').run(kluczOk(q.klucz),tekst(q.nazwa,60,3),q.miara,q.od,q.do,k.org,kod).changes,409)
        db.prepare('INSERT INTO studio_ligi_studia VALUES(?,?)').run(q.klucz,k.org)
      })
      dziennik(k,'liga.zalozona',q.klucz)
      return {id:q.klucz,kod}
    }],
    dolaczDoLigi:['W','zywe',(k,q)=>{
      pola(q,'kod')
      const l=typeof q.kod==='string'&&/^[a-f0-9]{20}$/.test(q.kod)?db.prepare('SELECT * FROM studio_ligi WHERE kod=?').get(q.kod):null
      wymagaj(l,404,'Nie ma ligi o takim kodzie.')
      wymagaj(db.prepare('SELECT COUNT(*) AS n FROM studio_ligi_studia WHERE liga=?').get(l.id).n<20,409)
      db.prepare('INSERT OR IGNORE INTO studio_ligi_studia VALUES(?,?)').run(l.id,k.org)
      dziennik(k,'liga.dolaczono',l.id)
      return {id:l.id}
    }],
    opuscLige:['W',null,(k,q)=>{
      pola(q,'id')
      wymagaj(db.prepare('DELETE FROM studio_ligi_studia WHERE liga=? AND org=?').run(String(q.id),k.org).changes,404)
      dziennik(k,'liga.opuszczona',q.id)
      return true
    }]
  }
  const dopiszMetry=(org,s,konto,m)=>db.prepare('UPDATE studio_uczestnicy SET metry=min(200000,metry+?) WHERE org=? AND sesja=? AND konto=?').run(m,org,s.id,konto)
  return {polecenia,czynne,widok,sesja,uczestnicy:(...a)=>uczestnicy.all(...a),
    metry:(org,konto,m)=>{for(const s of czynne(org))dopiszMetry(org,s,konto,m)},
    // World zna tylko numer miejsca na zajęciach. Podaje dystans od początku, więc powtórka niczego nie dodaje.
    metryMiejsca:(org,lok,miejsce,m)=>{const s=czynne(org).find(x=>x.lokalizacja===lok&&x.tryb!=='sala');wymagaj(s,409,'Nie trwają zajęcia z World.');db.prepare('UPDATE studio_uczestnicy SET metry=max(metry,?) WHERE org=? AND sesja=? AND miejsce=?').run(m,org,s.id,miejsce)},
    dlaTrenera:(org,lok)=>{const s=czynne(org).find(x=>x.lokalizacja===lok&&x.prowadzi==='czeslaw');if(!s)return null;const w=widok(s);return {id:w.id,stan:w.stan,krok:w.krok,nastepny:w.nastepny,kwestia:w.kwestia,osob:w.tablica.osob}},
    dlaWorld:(org,lok)=>{const s=czynne(org).find(x=>x.lokalizacja===lok&&x.tryb!=='sala');if(!s)return null;const w=widok(s);return {id:w.id,stan:w.stan,krok:w.krok,minelo:w.minelo,razem:w.razem,wspolnie:w.tablica.wspolnie,uczestnicy:w.tablica.wiersze.map(({miejsce,kto,metry})=>({miejsce,kto,metry}))}}}
}
