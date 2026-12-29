import {przeniesObrazy} from '../heritage/import-obrazow.mjs'
import {mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {serwer} from '../serwer.mjs'
import {klub} from '../klub.mjs'
import {archiwum} from '../archiwum.mjs'
import {seriaSQLite} from '../seria-sqlite.mjs'
import {dane as wzorzec} from '../dane.mjs'
import {genesis,SYSTEM} from '../genesis/genesis.mjs'
import {wykonaj as przeniesTozsamosc} from '../genesis/migracja.mjs'
import {nowyNumer} from '../genesis/uwierzytelnienie.mjs'
import {ZAKRESY_MIGRACJI as ZAKRESY} from '../genesis/zdarzenia.mjs'
import {tozsamosc} from '../convergence/tozsamosc.mjs'
import {przydzialProfili} from '../convergence/profile.mjs'
import {wygaszanie} from '../convergence/wygaszanie.mjs'
import {pakietyOrganizacji} from '../convergence/pakiety.mjs'
import {tabeleDawne,wyciszSkrzynke} from '../convergence/dawne.mjs'
import {start} from '../ten-sam-bieg.mjs'
import {terminy} from '../terminy.mjs'
import {ODPOWIEDZI,odpowiedzi,ulozPytania} from '../convergence/powtorzenia.mjs'
import {plikiW} from '../hosting/kopie.mjs'
import {MIGRACJA_DOZWOLONA} from './decyzje.mjs'
import {blad} from './paczka.mjs'
import {dzienW,grupaLosu,przeklad,skrot,ustaloneStarty,zestawienie} from './przeklad.mjs'
import {osobyZOne,ostateczna,treningiZOne} from './biegi.mjs'
import {numeryPowrotu} from './powrot.mjs'

// Wczytanie paczki do One. Powtarzalne: drugi raz ta sama paczka niczego nie zmienia, a nowsza dopisuje tylko różnice.
// Kolejność ma znaczenie: numer konta zapisujemy najpierw, więc przerwane wczytanie wraca do tych samych kont.
export const ZRODLO='biegamy-run',DOSTAWCA='biegamy',TEKST_PROSBY='biegamy-prosba-trenera-v1'
const UDOKUMENTOWANE=['plan','treningi']

// Ta sama kompozycja co w działającym serwerze, tylko bez portu i bez logowania.
// dopuszczona: decyzja o biegach z pliku, potrzebna tylko próbom. Przejście niczego z pliku nie zapisuje.
export function otworzOne(katalog,{zegar=Date.now,dopuszczona}={}){
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const pliki=plikiW(katalog),g=genesis(pliki.genesis,{zegar}),heritage=new DatabaseSync(pliki.heritage,{timeout:5000})
  const zapis=archiwum(pliki.proba),serie=seriaSQLite(pliki.serie),uslugi=klub(pliki.klub,{dopuszczona})
  const wspolna=tozsamosc(g,wzorzec,{beta:'Przejście z BiegaMy.run',numer:przydzialProfili(heritage),wygaszanie:wygaszanie(),pakiety:pakietyOrganizacji(heritage,wzorzec.katalog)})
  const {p,heritage:spolecznosc,historia}=serwer(zapis,serie,undefined,undefined,uslugi,null,heritage,wspolna).wnetrze
  return {g,p,spolecznosc,historia,uslugi,pliki,zamknij(){uslugi.zamknij();heritage.close();serie.zamknij();zapis.zamknij();g.zamknij()}}
}
const polacz=plik=>new DatabaseSync(plik,{timeout:5000})
function razem(db,fn){
  db.exec('BEGIN IMMEDIATE')
  try{const w=fn();db.exec('COMMIT');return w}catch(e){db.exec('ROLLBACK');throw e}
}

// Tożsamość: istniejące logowanie prowadzi do konta One. Kto usunął konto w One, nie wraca z żadnej paczki.
function osobyWOne({g,db,w,org,nazwaOrg,wlasciciel,teraz,syntetyczne}){
  const zarezerwowane=new Map(db.prepare('SELECT zrodlo,konto FROM dawne_osoby WHERE org=?').all(org).map(r=>[r.zrodlo,r.konto]))
  const konta=new Map(),nowe=[],usuniete=[],polaczone=[]
  for(const o of w.osoby){
    const odcisk=g.odcisk(DOSTAWCA,o.sub),byla=g.migracja(ZRODLO,'osoba/'+odcisk)!==null,powiazane=g.kontoPodmiotu(DOSTAWCA,o.sub),rezerwacja=zarezerwowane.get(o.ath)
    if(byla&&(!powiazane||powiazane!==rezerwacja)){usuniete.push(o.ath);continue}
    if(byla){konta.set(o.ath,powiazane);continue}
    let konto=powiazane??rezerwacja
    while(!konto||/\d{9,}/.test(konto))konto=nowyNumer()
    if(powiazane)polaczone.push(o.ath)
    konta.set(o.ath,konto)
    nowe.push({...o,konto,odcisk,istnieje:!!powiazane})
  }
  const wlasc=konta.get(wlasciciel)
  const jestOrg=g.spis(SYSTEM).organizacje.includes(org)
  if(!jestOrg&&!wlasc)throw blad(422,'Wskaż właściciela organizacji: profil osoby, która przechodzi. Nie zgadujemy go.')
  const zapiszOsobe=db.prepare('INSERT INTO dawne_osoby(org,konto,zrodlo,trener,stan,czas) VALUES(?,?,?,?,?,?) ON CONFLICT(org,konto) DO NOTHING')
  razem(db,()=>{for(const o of nowe)zapiszOsobe.run(org,o.konto,o.ath,konta.get(o.trener)??null,o.trener&&!o.zgoda?'czeka':'gotowe',teraz)})
  const rekordy=[],decyzje=[],kluczZgody=(o,t)=>'zgoda/'+org+'/'+o.konto+'/'+t
  for(const o of nowe)if(!o.istnieje)rekordy.push({rodzaj:'konto',klucz:'konto/'+o.konto,id:o.konto,nazwa:o.nazwa})
  if(!jestOrg){
    rekordy.push({rodzaj:'organizacja',klucz:'org/'+org,id:org,nazwa:nazwaOrg,wlasciciel:wlasc})
    decyzje.push({klucz:'org/'+org+'/wlasciciel',decyzja:'decyzja-operatora',powod:'właściciela wskazał dyrektor przy przejściu'})
  }
  for(const o of nowe){
    for(const rola of ['zawodnik',...(o.jestTrenerem?['trener']:[])])rekordy.push({rodzaj:'rola',klucz:'rola/'+org+'/'+o.konto+'/'+rola,org,konto:o.konto,rola})
    const trener=konta.get(o.trener)
    if(!trener||o.istnieje&&jestOrg&&g.trenerzy(SYSTEM,{org,zawodnik:o.konto}).length)continue
    rekordy.push({rodzaj:'relacja',klucz:'relacja/'+org+'/'+o.konto+'/'+trener,org,zawodnik:o.konto,trener})
    if(o.zgoda)rekordy.push({rodzaj:'zgoda',klucz:kluczZgody(o,trener),org,zawodnik:o.konto,odbiorca:trener,zakresy:[...UDOKUMENTOWANE],tekst:TEKST_PROSBY})
    for(const zakres of ZAKRESY)if(!o.zgoda||!UDOKUMENTOWANE.includes(zakres))decyzje.push({klucz:kluczZgody(o,trener)+'/'+zakres,decyzja:'wymaga-potwierdzenia',
      powod:o.zgoda?'przyjęta prośba do trenera nie obejmuje tego zakresu':'brak zapisanej prośby zawodnika do tego trenera'})
  }
  if(nowe.length)g.razem(SYSTEM,()=>{
    przeniesTozsamosc(g,{zrodlo:ZRODLO,syntetyczne,rekordy,pominiete:[],decyzje})
    for(const o of nowe){
      if(!o.istnieje)g.powiazKonto(SYSTEM,{konto:o.konto,dostawca:DOSTAWCA,podmiot:o.sub})
      g.odnotujMigracje(SYSTEM,{zrodlo:ZRODLO,klucz:'osoba/'+o.odcisk,skrot:skrot('osoba\n'+o.odcisk)})
    }
  })
  return {konta,nowe,usuniete,polaczone}
}

const tozsamy=(a,b)=>!!a&&!!b&&a.dostawca===b.dostawca&&a.id===b.id
function historiaOsoby({db,w,o,konta,org,zegarekWOne,uwagi,zamkniete,kalendarz,teraz}){
  const konto=konta.get(o.ath),jest=new Map(db.prepare('SELECT rodzaj,id,stan,odcisk,dane FROM dawne WHERE org=? AND konto=?').all(org,konto).map(r=>[r.rodzaj+'/'+r.id,r]))
  const zapisz=db.prepare(`INSERT INTO dawne(org,konto,rodzaj,id,dzien,inny,stan,odcisk,dane) VALUES(?,?,?,?,?,?,?,?,?)
    ON CONFLICT(org,konto,rodzaj,id) DO UPDATE SET dzien=excluded.dzien,inny=excluded.inny,stan=excluded.stan,odcisk=excluded.odcisk,dane=excluded.dane`)
  const wiersze=w.historia.get(o.ath)
  const przeczytany=db.prepare("INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc) VALUES(?,?,'odczytBiegow',?,?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING")
  const ile={nowe:0,zmienione:0,bezZmian:0},odciski=new Map(wiersze.map(x=>[x,skrot([x.dzien,x.inny&&konta.has(x.inny),x.dane])])),bezZmian=x=>jest.get(x.rodzaj+'/'+x.id)?.odcisk===odciski.get(x)
  // Plan. Kalendarz idzie za starą aplikacją, dopóki nikt nie zmienił jednostki w One: kto zmienił ją tutaj, ten ma pierwszeństwo.
  const wKalendarzu=r=>{
    const [,miejsce,nr]=/^(kalendarz|wlasny|plan-czeka)(?:\/(\d+))?$/.exec(r?.stan??'')??[],k=miejsce&&JSON.parse(r.dane).kalendarz
    // Zmiana własnego planu, której dziennik jeszcze nie zapisał, pamięta numer i poprzednią treść.
    const id=nr?Number(nr):k?.id,dawna=nr?k:k?.dawna
    return id&&dawna?{id,dawna,stan:(miejsce==='kalendarz'?'kalendarz/':'wlasny/')+id,trener:miejsce==='kalendarz'?kalendarz.trener(org,konto,id,dawna):null}:null
  }
  // Dawny plan nie jest nowością. Gdy trener zmienił coś w One i osoba tego jeszcze nie widziała, znaku „przeczytane” nie stawiamy, bo zakryłby tę zmianę.
  const kluczPlanu=trener=>[org,konto,trener??konto],cisza=new Map(),cicho=trener=>{if(trener&&!cisza.has(trener))cisza.set(trener,!kalendarz.nieprzeczytane(kluczPlanu(trener)))}
  const przeczytane=(trener,wersja)=>{if(cisza.get(trener))przeczytany.run(org,konto,w.dzis,'plan/'+trener,'wersja/'+wersja,wersja)}
  // Trening skasowany w starej aplikacji albo zmieniony tak, że kalendarz go nie pokaże, jest w One odwołany. Da się go przywrócić.
  const odwolany=({id,dawna,trener})=>{
    cicho(trener)
    const wersja=kalendarz.odwolaj(kluczPlanu(trener),id,dawna,teraz)
    if(!wersja)return false
    przeczytane(trener,wersja)
    uwagi.odwolanePlany++
    return true
  }
  const plany=new Map(),doWpisania=new Map(),wPaczce=new Set(wiersze.filter(x=>x.rodzaj==='plan').map(x=>x.id)),skasowany=db.prepare("UPDATE dawne SET stan='skasowany' WHERE org=? AND konto=? AND rodzaj='plan' AND id=?")
  for(const r of jest.values())if(r.rodzaj==='plan'&&!wPaczce.has(r.id)){
    // Kto zmienił go w One, temu zostaje w kalendarzu, już bez związku ze starą aplikacją.
    const byl=wKalendarzu(r)
    if(byl)odwolany(byl)
    if(byl||r.stan==='plan-czeka')skasowany.run(org,konto,r.id)
  }
  for(const x of wiersze)if(x.rodzaj==='plan'&&!bezZmian(x)){
    const byl=wKalendarzu(jest.get('plan/'+x.id)),ma=x.dane.kalendarz,trener=x.trener?konta.get(x.trener):null,zostaje=byl&&{stan:byl.stan,dane:{...x.dane,kalendarz:byl.dawna}},sama={stan:'historia',dane:x.dane}
    // Trening już zrobiony albo sprzed tego tygodnia zostaje w kalendarzu One tak, jak wszedł.
    if(!ma)plany.set(x.id,byl&&!(x.dane.powod&&odwolany(byl))?zostaje:sama)
    else if(byl&&byl.trener!==trener)plany.set(x.id,zostaje)
    // Własny plan zapisuje dopiero dziennik, bo to osoba decyduje, czy widzi go trener.
    else if(!x.trener)plany.set(x.id,{stan:x.stan,dane:byl?{...x.dane,kalendarz:{...ma,id:byl.id,dawna:byl.dawna}}:x.dane})
    else if(!trener)plany.set(x.id,sama)
    else{const {czas,...jednostka}=ma;doWpisania.set(trener,[...(doWpisania.get(trener)??[]),{x,zostaje,wpis:{id:byl?.id,dawna:byl?.dawna,czas,jednostka}}])}
  }
  for(const [trener,l] of doWpisania){
    cicho(trener)
    kalendarz.wpisz(kluczPlanu(trener),l.map(y=>y.wpis)).forEach(({id,wersja,powod},i)=>{
      const {x,zostaje}=l[i],{kalendarz:_,...bez}=x.dane
      if(wersja)przeczytane(trener,wersja)
      if(powod==='zajety-dzien')uwagi.planBezMiejsca[powod]=(uwagi.planBezMiejsca[powod]??0)+1
      if(powod==='w-one')uwagi.zmienionePoPrzejsciu++
      plany.set(x.id,!powod||powod==='bez-zmian'?{stan:'kalendarz/'+id,dane:x.dane}:zostaje??{stan:'historia',dane:{...bez,powod}})
    })
  }
  // Zapis albo cel wycofany w starej aplikacji. Start, którego nikt nie ruszył w One, idzie za nią. Ruszony jest już sprawą osoby.
  const naStart=(x,stan)=>stan==='start'?JSON.parse(x.dane).start.id:null,saRekordy=new Set(wiersze.map(x=>x.rodzaj+'/'+x.id))
  for(const r of jest.values())if(['zapis','cel'].includes(r.rodzaj)&&r.stan!=='skasowany'&&!saRekordy.has(r.rodzaj+'/'+r.id)){
    const nr=naStart(r,r.stan),zostal=nr&&wiersze.some(x=>x.dane.start?.id===nr)
    if(nr)uwagi.wycofaneStarty+=db.prepare(zostal?"UPDATE starty_zawodnika SET stan='plan' WHERE org=? AND konto=? AND id=? AND wersja=1":'DELETE FROM starty_zawodnika WHERE org=? AND konto=? AND id=? AND wersja=1').run(org,konto,nr).changes
    db.prepare("UPDATE dawne SET stan='skasowany' WHERE org=? AND konto=? AND rodzaj=? AND id=?").run(org,konto,r.rodzaj,r.id)
  }
  for(const x of wiersze){
    const stary=jest.get(x.rodzaj+'/'+x.id)
    if(bezZmian(x)&&(stary.stan!=='skasowany'||x.rodzaj==='plan')){ile.bezZmian++;continue}
    // Druga osoba rekordu nie przechodzi albo usunęła konto w One. Jej słowa nie wchodzą bez niej.
    if(x.inny&&!konta.has(x.inny))continue
    let {stan,dane}=x
    // Wkład w zakończoną akcję jest historią. Treningi dopisane później do starej bazy niczego w niej nie zmieniają.
    if(x.rodzaj==='akcja'&&stary&&zamkniete.has(x.id))continue
    // Trening inny niż bieg jest już w dzienniku. Zmianę ze starej aplikacji przyjmie dziennik, o ile osoba nie poprawiła go w One.
    if(x.rodzaj==='trening'&&stary?.stan==='aktywnosc'){
      const dawna=JSON.parse(stary.dane).aktywnosc,ta=['rodzaj','dzien','czas','metry'].every(k=>dawna[k]===dane.aktywnosc?.[k])
      if(ta||!dane.aktywnosc||dane.aktywnosc.klucz!==dawna.klucz){
        stan='aktywnosc'
        if(!ta){const {bieg:_,...reszta}=dane;dane={...reszta,aktywnosc:dawna};uwagi.zmienionePoPrzejsciu++}
      }else dane={...dane,aktywnosc:{...dane.aktywnosc,dawna}}
    }
    if(x.rodzaj==='trening'&&stary){
      const dawny=JSON.parse(stary.dane).bieg
      if(stary.stan==='dziennik'){
        const taki=tozsamy(dawny,dane.bieg)&&['utc','metry','czas'].every(k=>dawny[k]===dane.bieg[k])
        // Zmiana w starej aplikacji poprawia wpis w dzienniku. Numer aktywności zostaje z pierwszego wczytania, a połączony zegarek ma pierwszeństwo.
        if(taki||!tozsamy(dawny,dane.bieg)||dawny.dostawca==='intervals'&&zegarekWOne){
          stan='dziennik'
          if(!taki){dane={...dane,bieg:dawny};uwagi.zmienionePoPrzejsciu++}
        }
      }
    }
    if(x.rodzaj==='plan')({stan,dane}=plany.get(x.id))
    // Start jest już na liście i idzie za starą aplikacją, dopóki nikt nie ruszył go w One. Potem nowy termin osoba widzi przy nim i sama go przyjmuje.
    if(stary?.stan==='start'&&naStart(stary,stary.stan)===dane.start?.id){
      stan='start'
      if(dane.start.metry)db.prepare('UPDATE starty_zawodnika SET nazwa=?,dzien=?,metry=? WHERE org=? AND konto=? AND id=? AND wersja=1').run(dane.start.nazwa,dane.start.dzien,dane.start.metry,org,konto,dane.start.id)
    }
    zapisz.run(org,konto,x.rodzaj,x.id,x.dzien,x.inny?konta.get(x.inny):null,stan,odciski.get(x),JSON.stringify(dane))
    ile[stary?'zmienione':'nowe']++
  }
  return ile
}

// Wpis z ręki, o którym osoba już zdecydowała albo który jest już w dzienniku, nie czeka drugi raz.
function juzRozstrzygniete(db,org){
  const odp=odpowiedzi(db.prepare(ODPOWIEDZI).all(org)),konta=new Map(db.prepare('SELECT zrodlo,konto FROM dawne_osoby WHERE org=?').all(org).map(r=>[r.zrodlo,r.konto]))
  const stan=db.prepare("SELECT stan FROM dawne WHERE org=? AND konto=? AND rodzaj='trening' AND id=?")
  return (ath,id)=>konta.has(ath)&&(odp.pytanoO(konta.get(ath),['stary/'+id])||['dziennik','czeka'].includes(stan.get(org,konta.get(ath),id)?.stan))
}

// Kto ma odpowiedzieć i o co. Pary z One i ze starej bazy znamy przed wczytaniem, a pary z samej starej aplikacji dopiero, gdy są w dzienniku.
const ZRODLA_ONE={telefon:'Telefon',gpx:'Plik GPX',fit:'Plik FIT',reczny:'Wpis ręczny',biegamy:'BiegaMy.run'}
function ulozWszystkie({db,w,konta,org,pytania,teraz}){
  const odp=odpowiedzi(db.prepare(ODPOWIEDZI).all(org)),poKoncie=new Map(),dopisz=(konto,a,b)=>poKoncie.set(konto,[...(poKoncie.get(konto)??[]),[a,b]])
  const wDzienniku=db.prepare('SELECT zapis FROM przyjete_importy WHERE org=? AND konto=? AND dostawca=? AND id=? ORDER BY wersja DESC LIMIT 1')
  const zOne=t=>({klucze:[t.klucz,...(t.stary!==undefined?['stary/'+t.stary]:[])],dzien:t.x.dzien,utc:t.x.utc,metry:t.x.metry,czas:t.x.ruch??t.x.czas,start:start(t.x),stoi:t.x.dostawca==='fit',ukryty:!t.x.aktywny,
    skad:t.x.dostawca==='intervals'?'Zegarek'+(t.x.urzadzenie?' · '+t.x.urzadzenie:''):ZRODLA_ONE[t.x.dostawca]??'One'})
  const zeStarej=(ath,id,doDziennika=false)=>{
    const x=w.historia.get(ath)?.find(x=>x.rodzaj==='trening'&&x.id===id)
    // Wpis z dawnej historii, który i tak nie wejdzie do dziennika, niczego w nim nie powtarza.
    if(!x||doDziennika&&x.stan!=='pytanie')return null
    const {dzien,dane}=x,zegarek=dane.skad==='zegarek',{bieg}=dane,powod=x.stan==='pytanie'?undefined:dane.powod
    return {klucze:['stary/'+id,...(bieg?['bieg/'+bieg.dostawca+'/'+bieg.id]:[])],dzien,utc:dane.utc,metry:dane.metry,czas:dane.czas??null,start:zegarek&&bieg?.start!=='dzien'?'urzadzenie':'dzien',
      skad:'BiegaMy.run · '+(zegarek?dane.urzadzenie??'zegarek':'wpis ręczny'),dawny:{...(powod?{powod}:{}),...(bieg?{bieg}:{})}}
  }
  for(const {konto,one,stary} of pytania){const z=zeStarej(stary.l.athlete_id,stary.l.id,one.stary!==undefined);if(z)dopisz(konto,zOne(one),z)}
  for(const {osoba,treningi} of w.pary){
    const konto=konta.get(osoba)
    if(!konto)continue
    const [a,b]=treningi.map(id=>zeStarej(osoba,id)),widac=z=>{const [,dostawca,...id]=z.klucze[1].split('/'),r=wDzienniku.get(org,konto,dostawca,id.join('/'));return !r||JSON.parse(r.zapis).aktywny}
    if(!odp.pytano(konto,a.klucze,b.klucze)&&widac(a)&&widac(b))dopisz(konto,a,b)
  }
  const wynik={osob:0,pytan:0}
  razem(db,()=>{for(const konto of konta.values()){
    const ile=ulozPytania(db,{org,konto,pary:poKoncie.get(konto)??[],teraz})
    wynik.pytan+=ile
    wynik.osob+=ile>0
  }})
  return wynik
}

function spolecznosc({db,w,konta,org,znane,teraz}){
  const ile={profile:0,relacje:0,wpisy:0,komentarze:0,brawa:0,pojedynki:0,odznaki:0},dzien=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  const maja=(...a)=>a.every(x=>konta.has(x)),k=x=>konta.get(x)
  // Tylko to, co naprawdę weszło do One. Rekord odłożony wcześniej, bo brakowało drugiej osoby, wchodzi teraz.
  const byl=z=>{const l=znane.get(z.tabela+'\n'+z.klucz);return l&&grupaLosu(l)==='one'?l:undefined}
  const wstaw=(t,id,rodzic,czas,dane,nr=null)=>db.prepare(`INSERT INTO hv_${t}(nr,org,id,rodzic,dzien,dane) VALUES(?,?,?,?,?,?) ON CONFLICT(org,id) DO NOTHING`).run(nr,org,id,rodzic,czas===null?null:dzien(czas),JSON.stringify(dane)).changes
  const czytaj=(t,id)=>{const r=db.prepare('SELECT dane FROM hv_'+t+' WHERE org=? AND id=?').get(org,id);return r&&JSON.parse(r.dane)}
  const popraw=(t,id,dane)=>db.prepare('UPDATE hv_'+t+' SET dane=? WHERE org=? AND id=?').run(JSON.stringify(dane),org,id)
  razem(db,()=>{
    for(const o of w.osoby)if(maja(o.ath))ile.profile+=wstaw('osoby',k(o.ath),null,null,{id:k(o.ath),nazwa:o.imie,widok:o.widok})
    for(const r of w.relacje){
      if(!maja(r.od,r.do))continue
      const stary=byl(r.z),dane={id:r.id,od:k(r.od),do:k(r.do),typ:r.typ,kiedy:r.kiedy}
      if(!stary)ile.relacje+=wstaw('relacje',r.id,null,r.kiedy,dane)
      // Zaproszenie przyjęte jeszcze w starej aplikacji, między dwoma wczytaniami.
      else if(stary==='zaproszenie'&&r.typ==='znajomi'&&czytaj('relacje',r.id)?.typ==='zapros')popraw('relacje',r.id,dane)
    }
    // Starsze wpisy stają przed tymi, które powstały już w One. Kolejność na tablicy wyznacza numer.
    const nowe=w.wpisy.filter(x=>maja(x.autor)&&!byl(x.z)),pierwszy=db.prepare('SELECT min(nr) n FROM hv_wpisy WHERE org=?').get(org).n,wstecz=![...znane.values()].includes('wpis')&&pierwszy!==null
    nowe.forEach((x,i)=>{ile.wpisy+=wstaw('wpisy',x.id,null,x.kiedy,{id:x.id,autor:k(x.autor),kiedy:x.kiedy,rodzaj:'tekst',tresc:x.tresc,widok:x.widok,...(x.ukryty?{ukryty:true}:{})},wstecz?Math.min(0,pierwszy)-nowe.length+i:null)})
    for(const x of w.komentarze)if(maja(x.autor)&&!byl(x.z)&&czytaj('wpisy',x.wpis))ile.komentarze+=wstaw('komentarze',x.id,x.wpis,x.kiedy,{autor:k(x.autor),tresc:x.tresc,id:x.id,kiedy:x.kiedy,...(x.ukryty?{ukryty:true}:{})})
    // Ukrycie przez moderację w starej aplikacji obowiązuje też w One.
    for(const [t,lista] of [['wpisy',w.wpisy],['komentarze',w.komentarze]])for(const x of lista)if(x.ukryty&&byl(x.z)){const d=czytaj(t,x.id);if(d&&!d.ukryty)popraw(t,x.id,{...d,ukryty:true})}
    const brawo=db.prepare('INSERT INTO hv_reakcje(org,wpis,kto,kiedy) VALUES(?,?,?,?) ON CONFLICT DO NOTHING')
    for(const x of w.brawa)if(maja(x.kto)&&!byl(x.z)&&czytaj('wpisy',x.wpis))ile.brawa+=brawo.run(org,x.wpis,k(x.kto),x.kiedy).changes
    for(const x of w.pojedynki)if(maja(x.od,x.do)&&!byl(x.z)){
      const {z,od,do:drugi,kiedy,...reszta}=x
      ile.pojedynki+=wstaw('pojedynki',x.id,null,kiedy,{...reszta,od:k(od),do:k(drugi),wyslano:kiedy,stan:'koniec',zgodaAutora:false,zgodaAdresata:false})
    }
    // Odznaka wraca z dawną datą. Ujemny numer oceny: sprzed pierwszej oceny w One, w kolejności zdobycia.
    const medal=db.prepare(`INSERT INTO heritage_medale(org,konto,id,nr,czas) VALUES(?,?,?,?,?) ON CONFLICT(org,konto,id) DO UPDATE SET nr=excluded.nr,czas=excluded.czas WHERE excluded.czas<czas OR nr<0 AND nr<>excluded.nr`)
    const ma=db.prepare('SELECT 1 FROM heritage_medale WHERE org=? AND konto=? AND id=?')
    for(const [ath,lista] of w.odznaki)if(maja(ath))lista.forEach((b,i)=>{if(!ma.get(org,k(ath),b.id))ile.odznaki++;medal.run(org,k(ath),b.id,i-lista.length,b.czas)})
  })
  return ile
}

export async function wczytaj({strava,paczka,katalog,odczytajMedia,org='biegamy',nazwaOrg='BiegaMy',wlasciciel=null,fala=null,godziny=null,zegar=Date.now,zglos=()=>{}}){
  if(paczka.manifest.syntetyczna!==true&&!MIGRACJA_DOZWOLONA)throw blad(403,'Prawdziwe dane czekają na zgodę dyrektora. Zamek jest w one/migracja/decyzje.mjs.')
  mkdirSync(katalog,{recursive:true,mode:0o700})
  const pliki=plikiW(katalog),teraz=zegar()
  // Tabele tworzy ich właściciel. Otwieramy całe One raz, zanim cokolwiek zapiszemy.
  otworzOne(katalog,{zegar}).zamknij()
  const db=polacz(pliki.klub),hv=polacz(pliki.heritage),g=genesis(pliki.genesis,{zegar})
  let one=null
  try{
    tabeleDawne(db)
    const kalendarz=terminy(db).zDawnych
    const wczesniej=db.prepare('SELECT zrodlo FROM dawne_osoby WHERE org=?').all(org).map(r=>r.zrodlo)
    // Dogrywka: ten sam trening, zapisany w obu aplikacjach osobno, zostaje w dzienniku One raz. Niepewny czeka na odpowiedź osoby.
    const gen=new DatabaseSync(pliki.genesis,{readOnly:true,timeout:5000})
    let wspolne
    try{
      const czytaj=(n,q,...a)=>({klub:db,genesis:gen})[n].prepare(q).all(...a)
      wspolne=treningiZOne({d:paczka.dane,czytaj,org,teraz,godziny,osoby:osobyZOne({d:paczka.dane,czytaj,org}).osoby})
    }finally{gen.close()}
    const w=przeklad(paczka,{strava,godziny,starty:ustaloneStarty((_,q,...a)=>db.prepare(q).all(...a),org),fala:fala&&new Set([...fala,...wczesniej]),wlasne:numeryPowrotu(db,org),wOne:new Set(wspolne.znane),rozstrzygniete:juzRozstrzygniete(db,org),pyta:new Set(wspolne.pytania.filter(x=>!x.stary.wDzienniku).map(x=>x.stary.l.id))})
    zglos('Przekład gotowy: osób '+w.osoby.length+', rekordów '+w.los.length)
    const {konta,nowe,usuniete,polaczone}=osobyWOne({g,db,w,org,nazwaOrg,wlasciciel,teraz,syntetyczne:paczka.manifest.syntetyczna===true})
    zglos('Konta gotowe: nowych '+nowe.length)
    const ksiega=new Map(db.prepare('SELECT tabela,klucz,los,odcisk FROM dawne_rekordy WHERE org=?').all(org).map(r=>[r.tabela+'\n'+r.klucz,r]))
    const znane=new Map([...ksiega].map(([k,r])=>[k,r.los]))
    const uwagi={...w.uwagi,zmienionePoPrzejsciu:0,odwolanePlany:0,wycofaneStarty:0,zmienioneWyniki:[]},historia={nowe:0,zmienione:0,bezZmian:0}
    const polaczenie=db.prepare("SELECT name FROM sqlite_master WHERE name='intervals_polaczenia'").get()&&db.prepare('SELECT 1 FROM intervals_polaczenia WHERE konto=?')
    const wydarzenie=db.prepare('INSERT INTO dawne_wydarzenia(org,rodzaj,id,dzien,dane) VALUES(?,?,?,?,?) ON CONFLICT(org,rodzaj,id) DO UPDATE SET dzien=excluded.dzien,dane=excluded.dane')
    // Wynik zakończonej akcji jest ostateczny od chwili, gdy One poznało go po dniu rozliczenia. Późniejsza zmiana w starej bazie trafia do raportu.
    const zapisane=new Map(db.prepare("SELECT id,dane FROM dawne_wydarzenia WHERE org=? AND rodzaj='akcja'").all(org).map(r=>[r.id,JSON.parse(r.dane)]))
    const zamkniete=new Set([...zapisane].filter(([,a])=>a.do&&ostateczna({koniec:a.do},a.naDzien)).map(([id])=>id))
    razem(db,()=>{for(const x of w.wydarzenia){
      const bylo=x.rodzaj==='akcja'&&zamkniete.has(x.id)?zapisane.get(x.id):null
      if(bylo){
        if(bylo.metry!==x.dane.metry)uwagi.zmienioneWyniki.push({akcja:x.dane.skrot,bylo:bylo.metry,jest:x.dane.metry})
        continue
      }
      wydarzenie.run(org,x.rodzaj,x.id,x.dzien,JSON.stringify(x.dane))
    }})
    for(const o of w.osoby)if(konta.has(o.ath)){
      const ile=razem(db,()=>historiaOsoby({db,w,o,konta,org,zegarekWOne:!!polaczenie&&!!polaczenie.get(konta.get(o.ath)),uwagi,zamkniete,kalendarz,teraz}))
      for(const k of Object.keys(historia))historia[k]+=ile[k]
    }
    const spolecznie=spolecznosc({db:hv,w,konta,org,znane,teraz})
    const obrazy=await przeniesObrazy({db:hv,org,konta,wpisy:paczka.dane.wpisy,odczytaj:odczytajMedia,teraz})
    if(odczytajMedia||obrazy.wycofane)uwagi.obrazy=obrazy
    // Księga na końcu. Rekordy, o których ktoś ma dopiero zdecydować, zostają poza nią, więc następne wczytanie weźmie je pod uwagę.
    // Rekordów osób, które usunęły konto, One nie zna nawet z numeru.
    const wpisz=db.prepare('INSERT INTO dawne_rekordy(org,tabela,klucz,konto,los,odcisk) VALUES(?,?,?,?,?,?) ON CONFLICT(org,tabela,klucz) DO UPDATE SET konto=excluded.konto,los=excluded.los,odcisk=excluded.odcisk')
    const bez=new Set(usuniete)
    let nowych=0,zmienionych=0
    razem(db,()=>{for(const l of w.los){
      if(grupaLosu(l.los)==='decyzja'||l.los==='usuniete-konto'||bez.has(l.osoba))continue
      const s=ksiega.get(l.tabela+'\n'+l.klucz)
      if(s?.odcisk===l.odcisk&&s.los===l.los)continue
      wpisz.run(org,l.tabela,l.klucz,konta.get(l.osoba)??null,l.los,l.odcisk)
      if(s)zmienionych++
      else nowych++
    }})
    const wPaczce=new Set(w.los.map(l=>l.tabela+'\n'+l.klucz)),zniknely=[...ksiega.values()].filter(r=>!wPaczce.has(r.tabela+'\n'+r.klucz)).map(({tabela,klucz})=>({tabela,klucz}))
    zglos('Historia i społeczność gotowe')
    one=otworzOne(katalog,{zegar})
    const dziennik={zapisane:0,osobne:0,byly:0,aktywnosci:0,podobneAktywnosci:0},stan=db.prepare('SELECT stan FROM dawne_osoby WHERE org=? AND konto=?')
    let czekaOsob=0
    for(const o of w.osoby){
      const konto=konta.get(o.ath)
      if(!konto)continue
      if(stan.get(org,konto).stan==='czeka'){czekaOsob++;continue}
      const r=await one.historia.doDziennika({org,konto})
      for(const k of Object.keys(dziennik))dziennik[k]+=r[k]
    }
    uwagi.pytania=ulozWszystkie({db,w,konta,org,pytania:wspolne.pytania,teraz})
    zglos('Dzienniki gotowe: biegów '+dziennik.zapisane+', pytań do zawodników '+uwagi.pytania.pytan)
    for(const o of nowe){
      const s=one.p.otworz(o.konto,org,'zawodnik')
      try{await wyciszSkrzynke(one.spolecznosc,{id:s,rewizja:one.p.kontekst(s).rewizja})}finally{one.p.zamknij(s)}
    }
    return {org,teraz,osoby:{nowe:nowe.length,wszystkie:konta.size,polaczone:polaczone.length,usunieteWOne:usuniete,czekaNaDecyzje:czekaOsob},historia,spolecznosc:spolecznie,dziennik,
      ksiega:{nowych,zmienionych,zniknely},godziny:w.godziny,uwagi,zestawienie:zestawienie(w)}
  }finally{one?.zamknij();g.zamknij();hv.close();db.close()}
}
