import {createHash} from 'node:crypto'
import {sprawdzLapy,przypisz,bilans,czyProbka,bezTetna} from './lapy.mjs'
import {zmiana} from './odczucia.mjs'
// Osobna adnotacja do konkretnej wersji zlecenia. Nie tworzy aktywności.
function wymagaj(ok,kod=400){
  if(!ok)throw Object.assign(Error('Sprawdź odcinek i wersję biegu.'),{kod})
}
const dodatnia=n=>Number.isSafeInteger(n)&&n>0
function ocen(w,bloki){
  const cel=bloki[w.etap-1]
  if(!cel)return {...w,ocena:'Bez dopasowania',roznica:null}
  const miara=cel.metry?'metry':'sekundy'
  const roznica=w[miara]===null?null:w[miara]-cel[miara]
  const tempo=w.metry&&w.sekundy?1000*w.sekundy/w.metry:null
  const wCelu=tempo&&cel.tempo?tempo>=cel.tempo&&tempo<=(cel.tempoDo??cel.tempo):null
  const ocena=!tempo?'Brak tempa':!cel.tempo?'Bez celu tempa':
    wCelu?'W zakresie':tempo<cel.tempo?'Szybciej':'Wolniej'
  return {...w,ocena,roznica,miara,tempo,wCelu}
}

// Tempo łączne jest ważone dystansem. Przerwy, nadmiarowe etapy i stare wersje
// pomiarów nie należą do serii. Jednostronny pomiar liczy się tylko do pokrycia.
function podsumuj(wpisy,bloki){
  const serie=[]
  for(const [i,blok] of bloki.entries()){
    if(blok.powtorzenia===1)continue
    const etap=i+1
    const proby=wpisy.filter(w=>w.etap===etap)
    if(!proby.length)continue
    const pelne=proby.filter(w=>w.tempo!==null)
    const suma=k=>pelne.reduce((n,w)=>n+w[k],0)
    const wCelu=blok.tempo===null?null:pelne.filter(w=>w.wCelu).length
    serie.push({etap,zapisano:proby.length,zTempem:pelne.length,wCelu,
      tempo:pelne.length?1000*suma('sekundy')/suma('metry'):null})
  }
  return serie
}

export function dziennikOdcinkow(db,zakres,wersjaPlanu,wycofajImport,wlasnyFit){
  db.exec(`CREATE TABLE IF NOT EXISTS pomiary_biegu(
    org TEXT,konto TEXT,trener TEXT,plan INTEGER,nr INTEGER,
    etap INTEGER NOT NULL,raz INTEGER NOT NULL,metry INTEGER,sekundy INTEGER,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,plan,nr)
  ) STRICT`)
  const lista=db.prepare(`SELECT nr,etap,raz,metry,sekundy,czas FROM pomiary_biegu
    WHERE org=? AND konto=? AND trener=? AND plan=? ORDER BY nr`)
  const zapisz=db.prepare('INSERT INTO pomiary_biegu VALUES(?,?,?,?,?,?,?,?,?,?)')
  // Klucz obejmuje też wersję planu. Udostępnienie wygasa wraz z okresem zgody.
  db.exec(`CREATE TABLE IF NOT EXISTS oceny_biegu(
    org TEXT,konto TEXT,trener TEXT,plan INTEGER,wersja INTEGER,
    feel TEXT NOT NULL,comment TEXT NOT NULL,dla TEXT,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,plan,wersja)
  ) STRICT`)
  const ostatnia=db.prepare(`SELECT wersja,feel,comment,dla,czas FROM oceny_biegu
    WHERE org=? AND konto=? AND trener=? AND plan=? ORDER BY wersja DESC LIMIT 1`)
  const dodajOcene=db.prepare('INSERT INTO oceny_biegu VALUES(?,?,?,?,?,?,?,?,?)')
  function ocena(args,odbiorca,trener,w=ostatnia.get(...args)){
    if(!w)return null
    const dlaTrenera=!!odbiorca&&w.dla===odbiorca
    // Pusty tekst w bazie: osoba pokazała same okrążenia albo cofnęła zgodę na zapisywanie odczuć.
    const {comment,wersja}=w,feel=w.feel||null
    if(trener)return dlaTrenera?{feel,comment}:null
    return {feel,comment,wersja,dlaTrenera}
  }
  db.exec(`CREATE TABLE IF NOT EXISTS uwagi_biegu(
    org TEXT,konto TEXT,trener TEXT,plan INTEGER,znacznik TEXT,
    nr INTEGER NOT NULL,tekst TEXT NOT NULL,czas INTEGER NOT NULL,
    PRIMARY KEY(org,konto,trener,plan,znacznik)
  ) STRICT`)
  const odpowiedzi=db.prepare(`SELECT nr,tekst,czas,znacznik FROM uwagi_biegu
    WHERE org=? AND konto=? AND trener=? AND plan=? ORDER BY rowid`)
  const odpowiedz=db.prepare('INSERT INTO uwagi_biegu VALUES(?,?,?,?,?,?,?,?)')
  // Znacznik chroni przed zapisem z nieaktualnego widoku. Nie zastępuje kontroli roli i zgody.
  function rozmowa(args,nr,odbiorca,trener){
    const wpis=ostatnia.get(...args)
    const widoczny=!!odbiorca&&wpis?.dla===odbiorca
    const znacznik=widoczny?createHash('sha256')
      .update(JSON.stringify([args,nr,odbiorca,wpis.wersja,wpis.czas])).digest('hex'):null
    const uwagi=[]
    if(!trener||widoczny){
      for(const w of odpowiedzi.all(...args)){
        const aktualna=w.znacznik===znacznik
        if(aktualna||!trener)uwagi.push({nr:w.nr,tekst:w.tekst,czas:w.czas,aktualna})
      }
    }
    return {ocena:ocena(args,odbiorca,trener,wpis),znacznik,uwagi}
  }
  // Klucz odpowiedzi identyfikuje zdarzenie. Brak treści i brak wstecznej
  // wysyłki dla odpowiedzi sprzed uruchomienia powiadomień.
  db.exec(`CREATE TABLE IF NOT EXISTS sygnaly_biegu(
    nr INTEGER PRIMARY KEY AUTOINCREMENT,org TEXT NOT NULL,konto TEXT NOT NULL,trener TEXT NOT NULL,
    plan INTEGER NOT NULL,odpowiedz TEXT NOT NULL UNIQUE,okres TEXT NOT NULL,
    ocena INTEGER NOT NULL,czas INTEGER NOT NULL,odczyt INTEGER
  ) STRICT;
  CREATE INDEX IF NOT EXISTS adresat_biegu ON sygnaly_biegu(org,konto,trener,okres,nr)`)
  const powiadom=db.prepare(`INSERT INTO sygnaly_biegu(org,konto,trener,plan,odpowiedz,okres,ocena,czas)
    VALUES(?,?,?,?,?,?,?,?)`)
  const dostep=` FROM sygnaly_biegu n JOIN uwagi_biegu u
    ON (u.org,u.konto,u.trener,u.plan,u.znacznik)=(n.org,n.konto,n.trener,n.plan,n.odpowiedz)
    JOIN plan_biegow b ON (b.org,b.konto,b.trener,b.wersja)=(n.org,n.konto,n.trener,n.plan)
    WHERE n.org=? AND n.konto=? AND n.trener=? AND n.okres=?
    AND n.ocena=(SELECT MAX(o.wersja) FROM oceny_biegu o
      WHERE (o.org,o.konto,o.trener,o.plan)=(n.org,n.konto,n.trener,n.plan))
    AND u.nr=(SELECT MAX(m.nr) FROM pomiary_biegu m
      WHERE (m.org,m.konto,m.trener,m.plan)=(n.org,n.konto,n.trener,n.plan))`
  const licz=db.prepare('SELECT count(*) AS ile'+dostep+' AND n.odczyt IS NULL')
  const strona=db.prepare('SELECT n.nr,n.odpowiedz,n.plan,n.czas,n.odczyt'+dostep+
    ' AND n.nr<? ORDER BY n.nr DESC LIMIT 21')
  const szczegoly=db.prepare('SELECT n.nr,b.data,b.typ,u.tekst,u.nr AS pomiar'+dostep+
    ' AND n.odpowiedz=? AND n.plan=?')
  const oznacz=db.prepare('UPDATE sygnaly_biegu SET odczyt=? WHERE nr=? AND odczyt IS NULL')
  function adres(p,s){
    wymagaj(p.kontekst(s).rola==='zawodnik',403)
    const klucz=zakres(p,s)
    wymagaj(klucz,403)
    const okres=p.odbiorcaOceny(s,klucz[1])
    wymagaj(okres,403)
    return [...klucz,okres]
  }
  function sygnaly(p,s,q){
    const a=adres(p,s)
    const ile=licz.get(...a).ile
    if(q===undefined)return ile
    wymagaj(q&&['','przed'].includes(Object.keys(q).join())&&(!Object.hasOwn(q,'przed')||dodatnia(q.przed)))
    const lista=strona.all(...a,q.przed??Number.MAX_SAFE_INTEGER)
    return {ile,lista:lista.slice(0,20),przed:lista.length>20?lista[19].nr:null}
  }
  function otworzUwage(p,s,q){
    wymagaj(q&&Object.keys(q).sort().join()==='odpowiedz,plan'&&dodatnia(q.plan)&&
      typeof q.odpowiedz==='string'&&/^[a-f0-9]{64}$/.test(q.odpowiedz))
    db.exec('BEGIN IMMEDIATE')
    try{
      const a=adres(p,s)
      const w=szczegoly.get(...a,q.odpowiedz,q.plan)
      wymagaj(w,409)
      const bieg=wersjaPlanu.get(...a.slice(0,3),q.plan)
      wymagaj(bieg?.odcinki,409)
      const nowy=oznacz.run(Date.now(),w.nr).changes===1
      db.exec('COMMIT')
      return {...w,nowy,bieg:{...bieg,wersja:q.plan}}
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
  }
  function uwagaBiegu(p,s,q){
    wymagaj(p.kontekst(s).rola==='trener',403)
    wymagaj(q&&JSON.stringify(Object.keys(q).sort())==='["cel","plan","tekst","znacznik"]')
    wymagaj(typeof q.znacznik==='string'&&/^[a-f0-9]{64}$/.test(q.znacznik))
    wymagaj(typeof q.tekst==='string'&&q.tekst.trim()&&q.tekst.length<=500&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(q.tekst))
    const tekst=q.tekst.trim()
    db.exec('BEGIN IMMEDIATE')
    try{
      const {args,historia}=dane(p,s,{cel:q.cel,plan:q.plan},false)
      const {znacznik,uwagi}=rozmowa(args,historia.length,p.odbiorcaOceny(s,args[1]),true)
      wymagaj(znacznik,403)
      wymagaj(znacznik===q.znacznik,409)
      if(uwagi.length)wymagaj(uwagi[0].tekst===tekst,409)
      else{
        const czas=Date.now()
        odpowiedz.run(...args,znacznik,historia.length,tekst,czas)
        const wpis=ostatnia.get(...args)
        powiadom.run(...args,znacznik,wpis.dla,wpis.wersja,czas)
      }
      db.exec('COMMIT')
      return {nowy:!uwagi.length}
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
  }
  function ocenaBiegu(p,s,q){
    wymagaj(p.kontekst(s).rola==='zawodnik',403)
    wymagaj(q&&JSON.stringify(Object.keys(q).sort())==='["comment","dlaTrenera","feel","nr","plan","wersja"]')
    let stary,nowy
    db.exec('BEGIN IMMEDIATE')
    try{
      // W archiwum wolno wycofać notatkę, ale nie przepisać wyników na inny plan.
      const {args,historia}=dane(p,s,{plan:q.plan},false)
      wymagaj(historia.length>0&&q.nr===historia.length,409)
      const odbiorca=p.odbiorcaOceny(s,args[1])
      if(q.dlaTrenera){
        const plik=ostatniaPartia.get(...args)
        if(plik)wymagaj(JSON.parse(plik.dane)[2].some(Boolean),409)
      }
      stary=ocena(args,odbiorca,false)
      nowy=zmiana(stary,q,!!odbiorca,true)
      if(nowy)dodajOcene.run(...args,nowy.wersja,nowy.feel??'',nowy.comment,nowy.dlaTrenera?odbiorca:null,Date.now())
      db.exec('COMMIT')
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
    if(nowy&&stary?.dlaTrenera)p.zmienionoOcene(s)
    return {nowy:!!nowy}
  }
  function dane(p,s,q,zapis){
    const trener=p.kontekst(s).rola==='trener'
    wymagaj(!zapis||!trener,403)
    wymagaj(q&&Object.keys(q).sort().join()===(zapis?'etap,metry,nr,plan,raz,sekundy':trener?'cel,plan':'plan'))
    const klucz=zakres(p,s,q.cel)
    wymagaj(klucz,403)
    wymagaj(dodatnia(q.plan))
    const b=wersjaPlanu.get(...klucz,q.plan)
    wymagaj(b?.odcinki&&b.decyzja!=='odwołano',404)
    wymagaj(!zapis||b.aktualna,409)
    const args=[...klucz,q.plan]
    return {args,bloki:b.odcinki,historia:lista.all(...args)}
  }
  // Jeden dziennik. Metadane partii przechowują precyzję źródła i decyzję
  // zawodnika, klucz wskazuje pierwszy numer w pomiarach tej wersji.
  db.exec(`CREATE TABLE IF NOT EXISTS partie_fit(
    org TEXT,konto TEXT,trener TEXT,plan INTEGER,pierwszy INTEGER,
    start INTEGER NOT NULL,dane TEXT NOT NULL,
    PRIMARY KEY(org,konto,trener,plan,pierwszy)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS aktywnosc_fit ON partie_fit(org,konto,start)`)
  const partie=db.prepare('SELECT pierwszy,dane FROM partie_fit WHERE org=? AND konto=? AND trener=? AND plan=? ORDER BY pierwszy')
  const ostatniaPartia=db.prepare('SELECT dane FROM partie_fit WHERE org=? AND konto=? AND trener=? AND plan=? ORDER BY pierwszy DESC LIMIT 1')
  const inny=db.prepare('SELECT 1 FROM partie_fit WHERE org=? AND konto=? AND start=? AND (trener<>? OR plan<>?) LIMIT 1')
  const tozsamosc=db.prepare(`SELECT dane FROM partie_fit WHERE org=? AND konto=?
    AND json_extract(dane,'$[0]')=?`)
  const dodajPlik=db.prepare('INSERT INTO partie_fit VALUES(?,?,?,?,?,?,?)')
  // Jeden import na niezmienną wersję planu. Identyfikator nie zależy od
  // czasu, dystansu, treści pliku ani kolejnych korekt. Nie jest uprawnieniem.
  const idWpisu=(args,format='fit')=>createHash('sha256').update(JSON.stringify([format,...args])).digest('hex')
  const rejestr=db.prepare(`SELECT f.trener,f.plan,f.dane,b.data AS termin,b.typ,b.id AS bieg,
    (SELECT COUNT(*) FROM partie_fit p WHERE (p.org,p.konto,p.trener,p.plan)=(f.org,f.konto,f.trener,f.plan)) AS wersja,
    NOT EXISTS (SELECT 1 FROM plan_biegow n WHERE (n.org,n.konto,n.trener,n.id)=(b.org,b.konto,b.trener,b.id) AND n.wersja>b.wersja) AS aktualna
    FROM partie_fit f JOIN plan_biegow b ON (b.org,b.konto,b.trener,b.wersja)=(f.org,f.konto,f.trener,f.plan)
    WHERE f.org=? AND f.konto=? AND (f.trener,f.plan)<(?,?)
    AND f.pierwszy=(SELECT MAX(p.pierwszy) FROM partie_fit p WHERE (p.org,p.konto,p.trener,p.plan)=(f.org,f.konto,f.trener,f.plan))
    ORDER BY f.trener DESC,f.plan DESC LIMIT 21`)
  function rejestrFit(p,s,q={}){
    const {org,konto,rola}=p.kontekst(s)
    wymagaj(rola==='zawodnik',403)
    wymagaj(q&&['','przed'].includes(Object.keys(q).join()))
    if(Object.hasOwn(q,'przed'))wymagaj(Array.isArray(q.przed)&&q.przed.length===2&&
      typeof q.przed[0]==='string'&&q.przed[0].length<=100&&dodatnia(q.przed[1]))
    const wiersze=rejestr.all(org,konto,...(q.przed??['\uffff',Number.MAX_SAFE_INTEGER]))
    const teraz=zakres(p,s)
    const wpisy=wiersze.slice(0,20).map(w=>{
      const [hash,lapy,mapa,format='fit']=JSON.parse(w.dane)
      const start=Date.UTC(1989,11,31)+lapy[0][0]*1000
      const koniec=Date.UTC(1989,11,31)+lapy.at(-1)[0]*1000+lapy.at(-1)[1]
      const suma=(j,d)=>lapy.every(x=>x[j]!=null)?lapy.reduce((a,x)=>a+x[j],0)/d:null
      const id=idWpisu([org,konto,w.trener,w.plan],format)
      const przyjety=format==='fit'&&wlasnyFit?.(org,konto,id)
      return {id,...(przyjety?.aktywny?{przyjeta:przyjety.partia}:{}),dostawca:format,zewnetrzny:null,
        start,koniec,data:new Date(start).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),
        ...(format==='gpx'?{segmenty:lapy.length,czasSegmentow:suma(1,1000),
          przerwyZapisu:(koniec-start-suma(1,1))/1000}:{}),
        metry:suma(3,100),stoper:suma(2,1000),ruch:null,proba:czyProbka(hash),
        plan:w.plan,bieg:w.bieg,typ:w.typ,termin:w.termin,wersja:w.wersja,
        aktualna:!!w.aktualna,dostep:teraz?.[2]===w.trener,aktywna:mapa.some(Boolean)}
    })
    return {wpisy,przed:wiersze.length>20?[wiersze[19].trener,wiersze[19].plan]:null}
  }
  // Klucz historycznego planu pochodzi z własnego dziennika. Nigdy z pola trener klienta.
  function wlasne(p,s,q,wycofanie=false){
    const k=p.kontekst(s)
    wymagaj(k.rola==='zawodnik'&&!k.zablokowane,403)
    wymagaj(dodatnia(q.plan))
    const w=typeof q.id==='string'&&wlasnyFit?.(k.org,k.konto,q.id)
    if(!w)return dane(p,s,{plan:q.plan},false)
    const args=[k.org,k.konto,w.trener,q.plan]
    wymagaj(w.plan===q.plan&&idWpisu(args)===q.id,409)
    const b=wersjaPlanu.get(...args)
    wymagaj(b?.odcinki,409)
    if(!w.aktywny&&!wycofanie)return dane(p,s,{plan:q.plan},false)
    return {args,bloki:b.odcinki,historia:lista.all(...args),przyjety:w}
  }
  // Odczyt w transakcji zatwierdzenia. Rejestr stronicowany nie jest źródłem decyzji.
  function partiaDziennika(p,s,ref){
    wymagaj(p.kontekst(s).rola==='zawodnik',403)
    const {args,bloki,historia,przyjety}=wlasne(p,s,ref)
    const b=wersjaPlanu.get(...args)
    wymagaj(b.aktualna||przyjety?.aktywny&&ref.wersja>1&&ref.wersja>=przyjety.partia,409)
    const lista=partie.all(...args)
    wymagaj(lista.length===ref.wersja&&ref.id===idWpisu(args),409)
    const {pierwszy,dane:zapis}=lista.at(-1)
    const [hash,lapy,mapa,format='fit',uwagi]=JSON.parse(zapis)
    wymagaj(format==='fit'&&mapa.some(n=>n>0),409)
    const przypisania=przypisz(lapy,bloki,mapa)
    wymagaj(historia.length===pierwszy-1+lapy.length&&przypisania.every((w,i)=>{
      const h=historia[pierwszy-1+i]
      return h.nr===pierwszy+i&&h.etap===w.etap&&h.raz===w.raz&&
        h.metry===(Number.isSafeInteger(w.metry)?w.metry:null)&&
        h.sekundy===(Number.isSafeInteger(w.sekundy)?w.sekundy:null)
    }),409)
    // Tylko zamknięta sesja. Nie zaokrąglamy części sekund ani metrów
    // do całkowitych jednostek wymaganych przez Heritage IV.
    wymagaj(lapy.at(-1)[8]===7&&lapy.every(w=>w[2]!==null&&w[3]!==null),409)
    const suma=i=>lapy.reduce((s,w)=>s+w[i],0)
    const utc=Date.UTC(1989,11,31)+lapy[0][0]*1000
    const koniec=Date.UTC(1989,11,31)+lapy.at(-1)[0]*1000+lapy.at(-1)[1]
    const czas=(koniec-utc)/1000,metry=suma(3)/100,stoperMs=suma(2)
    wymagaj(Number.isSafeInteger(czas)&&czas>0&&czas<=366*86400&&koniec<=Date.now()&&
      Number.isSafeInteger(metry)&&metry>0&&metry<=10000000&&stoperMs>0&&stoperMs<=koniec-utc,409)
    const strefa='Europe/Warsaw'
    return {dostawca:'fit',id:ref.id,plan:ref.plan,partia:ref.wersja,pierwszy,
      bieg:b.id,typPlanu:b.typ,typTreningu:({'Spokojny bieg':'Spokojny','Długi bieg':'Długi','Bieg ciągły':'Tempo'})[b.typ]??b.typ,
      trener:args[2],utc,koniec,czas,metry,stoperMs,ruch:null,strefa,
      dzien:new Date(utc).toLocaleDateString('sv-SE',{timeZone:strefa}),
      proba:czyProbka(hash),zrodlo:'sprzet',pochodzenie:'plik FIT bez weryfikacji urządzenia',...(uwagi?.slad?{doWyjasnienia:true}:{})}
  }
  // Jeden plik to zawsze te same okrążenia. Jedyny wyjątek jest tam, gdzie tętno wymaga zgody: wtedy jeden z zapisów może nie mieć go wcale.
  function teSame(a,b,zaZgoda){
    const jak=JSON.stringify,[bezA,bezB]=[bezTetna(a),bezTetna(b)].map(x=>jak(x))
    return jak(a)===jak(b)||!!zaZgoda&&bezA===bezB&&[jak(a),jak(b)].includes(bezA)
  }
  function importFit(p,s,q){
    wymagaj(p.kontekst(s).rola==='zawodnik',403)
    const gpx=q&&Object.hasOwn(q,'format')
    if(gpx)wymagaj(q.format==='gpx')
    // slad: ślad GPS przeczy licznikowi (F16-PLAN). Mówi o tym ekran, który widział trasę. Starsze wydanie czyta taki zapis i tego pola nie zna.
    if(q&&Object.hasOwn(q,'slad'))wymagaj(q.slad===true&&!gpx)
    const format=gpx?'gpx':'fit'
    wymagaj(q&&['hash,lapy,mapa,nr,plan','hash,id,lapy,mapa,nr,plan','hash,id,lapy,mapa,nr,plan,wycofaj'].includes(Object.keys(q).filter(k=>k!=='format'&&k!=='slad').sort().join()))
    wymagaj(typeof q.hash==='string'&&/^[a-f0-9]{64}$/.test(q.hash)&&Number.isSafeInteger(q.nr)&&q.nr>=0)
    let ukryto=false,powtorzenie
    db.exec('BEGIN IMMEDIATE')
    try{
      const {args,historia,bloki,przyjety}=wlasne(p,s,q,Object.hasOwn(q,'wycofaj'))
      const [org,konto,trener,plan]=args
      wymagaj(przyjety||wersjaPlanu.get(...args).aktualna,409)
      if(gpx)sprawdzLapy(q.lapy,true)
      const wiersze=przypisz(q.lapy,bloki,q.mapa)
      if(gpx)wymagaj(q.lapy.every(w=>w[2]===null&&w[3]>0&&w.slice(4).every(x=>x===null))&&
        wiersze.every(w=>w.etap===0||bloki[Math.abs(w.etap)-1][w.etap<0?'przerwa':'metry']>0))
      const wycofaj=Object.hasOwn(q,'wycofaj')
      if(wycofaj)wymagaj(q.wycofaj===true&&q.mapa.every(n=>n===0))
      else wymagaj(wiersze.some(w=>w.etap>0))
      const start=q.lapy[0][0]
      const poprzednie=partie.all(...args)
      // Sprzeczność należy do pliku. Ponowienie z karty, która jej nie podała, i nowe przypisanie odcinków jej nie zdejmują.
      const watpliwy=!gpx&&(q.slad===true||poprzednie.some(x=>{const d=JSON.parse(x.dane);return d[0]===q.hash&&d[4]?.slad===true}))
      const zapis=JSON.stringify([q.hash,q.lapy,q.mapa,...(gpx?[format]:watpliwy?['fit',{slad:true}]:[])])
      const ostatni=poprzednie.at(-1)
      const nr=historia.length
      if(ostatni)wymagaj((JSON.parse(ostatni.dane)[3]??'fit')===format,409)
      if(wycofaj)wymagaj(ostatni&&JSON.parse(ostatni.dane)[0]===q.hash,409)
      wymagaj(!inny.get(org,konto,start,trener,plan),409)
      const zapisane=tozsamosc.all(org,konto,q.hash),tenSam=zapisane.length>0
      wymagaj(zapisane.every(w=>teSame(JSON.parse(w.dane)[1],q.lapy,p.tetnoZaZgoda)),409)
      if(Object.hasOwn(q,'id'))wymagaj(ostatni&&q.id===idWpisu(args,format),409)
      if(ostatni&&JSON.parse(ostatni.dane)[1][0][0]!==start){
        wymagaj(q.id===idWpisu(args,format)&&(!tenSam||poprzednie.some(x=>JSON.parse(x.dane)[0]===q.hash)),409)
      }
      powtorzenie=ostatni?.dane===zapis
      if(powtorzenie)wymagaj(q.nr===nr||q.nr===ostatni.pierwszy-1,409)
      else{
        wymagaj(q.nr===nr&&(!nr||ostatni)&&nr+wiersze.length<=3000,409)
        dodajPlik.run(...args,nr+1,start,zapis)
        if(wycofaj&&!gpx)wycofajImport?.(org,konto,idWpisu(args),poprzednie.length+1)
        const czas=Date.now()
        const oc=ostatnia.get(...args)
        if(oc?.dla){
          dodajOcene.run(...args,oc.wersja+1,oc.feel,oc.comment,null,czas)
          ukryto=true
        }
        for(const [i,w] of wiersze.entries()){
          const liczba=x=>Number.isSafeInteger(x)?x:null
          zapisz.run(...args,nr+i+1,w.etap,w.raz,liczba(w.metry),liczba(w.sekundy),czas)
        }
      }
      db.exec('COMMIT')
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
    if(ukryto)p.zmienionoOcene(s)
    return {powtorzenie}
  }
  function pomiary(p,s,q){
    const wlasny=Object.hasOwn(q,'id')
    if(wlasny)wymagaj(Object.keys(q).sort().join()==='id,plan'&&p.kontekst(s).rola==='zawodnik',403)
    const {args,bloki,historia,przyjety}=wlasny?wlasne(p,s,q):dane(p,s,q,false)
    if(wlasny)wymagaj(przyjety?.aktywny,403)
    const stan=new Map()
    const importy=partie.all(...args)
    const trener=p.kontekst(s).rola==='trener'
    const odbiorca=p.odbiorcaOceny(s,args[1])
    // Ukryj również fakt importu. Ponowne połączenie nie odnawia zgody.
    if(trener&&importy.length&&!ocena(args,odbiorca,true))
      return {nr:0,historia:[],wpisy:[],serie:[],ocena:null,znacznik:null,uwagi:[]}
    const prawa=trener?p.zakresyRaportu(s,args[1]):{plan:true,tetno:true}
    // Bez zgody zawodnika na zapisywanie odczuć trener widzi okrążenia, które mu pokazano, ale nie ocenę.
    // Ponowne nadanie zakresu nie odsłania dawnych danych: ocena i tętno sprzed bieżącego okresu zakresu zostają dla trenera puste, okrążenia nie.
    const odOdczuc=p.poczatekZakresu?.(s,args[1],'odczucia')??0,odTetna=trener?p.poczatekZakresu?.(s,args[1],'tetno')??0:0
    const rozmowaDla=()=>{
      const w=rozmowa(args,historia.length,odbiorca,trener),dawna=!(ostatnia.get(...args)?.czas>odOdczuc)
      if(trener)return (prawa.odczucia===false||dawna)&&w.ocena?{...w,ocena:{feel:null,comment:''}}:w
      // Okrążenia i ocenę pokazuje jedno zaznaczenie. Gdy trener widzi same okrążenia, bo ocena jest sprzed zgody na odczucia, zawodnik ma to wiedzieć.
      return dawna&&w.ocena?.dlaTrenera&&(w.ocena.feel||w.ocena.comment)?{...w,ocena:{...w.ocena,zakryta:true}}:w
    }
    let plik
    for(const partia of trener?importy.slice(-1):importy){
      const [hash,lapy,mapa,format='fit']=JSON.parse(partia.dane)
      plik={format,proba:czyProbka(hash),...(trener?{}:{hash,lapy,mapa,id:idWpisu(args,format)})}
      for(const [i,w] of przypisz(lapy,bloki,mapa).entries()){
        if(format==='gpx')w.typ='segment GPX'
        else if(w.kadencja!=null)Object.assign(w,{sport:'bieg',jednostkaKadencji:'cykle/min'})
        // Liczy się chwila zapisu okrążenia w One, nie dzień biegu: bieg sprzed zgody zaimportowany po niej jest nową daną.
        const wiersz=historia[partia.pierwszy-1+i]
        if(!prawa.tetno||trener&&!(wiersz.czas>odTetna))w.tetno=null
        if(trener)delete w.start
        Object.assign(wiersz,w,{partia:partia.pierwszy})
      }
    }
    for(const w of historia.slice((importy.at(-1)?.pierwszy??1)-1))stan.set(w.etap+'/'+w.raz,ocen(w,bloki))
    const wpisy=[...stan.values()]
    const widoczne=trener&&plik?historia.slice(importy.at(-1).pierwszy-1):historia
    if(!prawa.plan){
      const pomiar=({roznicaCelu,roznica,miara,wCelu,ocena,...x})=>x
      const {zgodne,razem,...wynik}=plik?bilans(wpisy,bloki):{}
      return {nr:historia.length,historia:widoczne.map(pomiar),wpisy:wpisy.map(pomiar),serie:[],
        ...(plik?{bilans:wynik,plik}:{}),...rozmowaDla()}
    }
    return {...(wlasny?{odcinki:bloki}:{}),nr:historia.length,historia:widoczne,wpisy,...(plik?{bilans:bilans(wpisy,bloki),plik}:{}),serie:podsumuj(wpisy,bloki),
      ...rozmowaDla()}
  }
  function pomiar(p,s,q){
    db.exec('BEGIN IMMEDIATE')
    try{
      const {args,bloki,historia}=dane(p,s,q,true)
      wymagaj(!partie.get(...args),409)
      const {nr,etap,raz,metry,sekundy}=q
      wymagaj(Number.isSafeInteger(nr)&&nr>=0)
      wymagaj(etap===0||dodatnia(etap)&&etap<=bloki.length)
      wymagaj(dodatnia(raz)&&raz<=(etap?bloki[etap-1].powtorzenia:100))
      wymagaj(metry===null||dodatnia(metry)&&metry<=10000000)
      wymagaj(sekundy===null||dodatnia(sekundy)&&sekundy<=172800)
      wymagaj(metry!==null||sekundy!==null)
      const poprzedni=historia[nr]
      const powtorzenie=!!poprzedni&&['etap','raz','metry','sekundy'].every(k=>poprzedni[k]===q[k])
      wymagaj(powtorzenie||nr===historia.length&&nr<3000,409)
      if(!powtorzenie)zapisz.run(...args,nr+1,etap,raz,metry,sekundy,Date.now())
      db.exec('COMMIT')
      return {nr:nr+1,powtorzenie}
    }catch(e){
      if(db.isTransaction)db.exec('ROLLBACK')
      throw e
    }
  }
  return {partiaDziennika,rejestrFit,importFit,pomiary,pomiar,ocenaBiegu,uwagaBiegu,sygnaly,otworzUwage}
}
