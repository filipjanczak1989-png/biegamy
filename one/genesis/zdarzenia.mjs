import {createHash,randomBytes} from 'node:crypto'

// Wspólny kontrakt zdarzeń One i Heritage. Koperta jest stała, katalog typów zamknięty.
// Dziennik jest dopisywany i spięty łańcuchem skrótów. Projekcje da się z niego odtworzyć.
export const SCHEMAT=2
// Schemat 1 powstawał wyłącznie w laboratorium (do 22.12.2026). Czytamy go, ale już nie piszemy.
const SCHEMATY=[1,SCHEMAT]
export const ROLE=['zawodnik','trener','wlasciciel','pracownik','administrator','klub','operator']
export const ZAKRESY=['plan','treningi','tetno','odczucia','zywienie','regeneracja','bol','wizyty']
// Zakresy, które istniały, gdy dane przechodziły ze starej aplikacji i z laboratorium. Migracje liczą na tej liście: skróty dawnych
// rekordów i decyzje „wymaga potwierdzenia” nie mogą się zmienić dlatego, że One dostał później nowy zakres. Tej listy się nie rusza.
export const ZAKRESY_MIGRACJI=Object.freeze(['plan','treningi','tetno','odczucia','zywienie','wizyty'])
export const PLATFORMA='platforma'
// Bramki, do których organizacja wymaga osobnego dopuszczenia operatora. Tryb mówi, na jakich danych.
// Dziś istnieje wyłącznie tryb syntetyczny. Dane rzeczywiste wymagają nowej decyzji i zmiany kontraktu.
export const BRAMKI=['import-fit']
export const TRYBY=['syntetyczny']
// Zakres wyznaczenia do moderacji. Domyślnego nie ma: właściciel za każdym razem mówi, co osoba może.
export const ZAKRESY_MODERACJI=['zdjecia','wszystko']
// Dokumenty, które osoba przyjmuje sama. Wersja to skrót treści, więc wiadomo, co dokładnie przyjęła.
export const DOKUMENTY=['regulamin']
// Rodzaje danych o zdrowiu. O każdy pytamy osobno i o każdym osoba decyduje sama, dla całego One, a nie dla organizacji. To nie jest zakres
// dla trenera o tej samej nazwie: tu chodzi o to, czy One w ogóle przechowuje takie dane, a tam o to, czy zobaczy je trener.
export const ZDROWIE=['tetno','odczucia','zywienie','regeneracja','bol']
// Zgody na przekazanie danych modelowi AI, osobno dla każdego celu. Ten sam mechanizm co przy danych o zdrowiu: decyduje wyłącznie osoba,
// wersja to skrót tekstu, który widziała, cofnięcia są numerowane, a historia leży w dzienniku. Genesis zna same cele. Udzielić zgody da się
// dopiero wtedy, gdy One ma zatwierdzony tekst dla danego celu (convergence/zgody-ai.mjs). Dziś nie ma żadnego.
export const ZGODY_AI=['ai-czeslaw','ai-plan','ai-analiza','ai-raport','ai-zywienie','ai-zdjecia','ai-studio']
export const ZGODY_OSOBY=[...ZDROWIE,...ZGODY_AI]
export const POWODY_COFNIECIA=['decyzja-osoby','wniosek-osoby','odtworzenie-kopii']
// Nazwa cofnięcia w rejestrze poza bazami, obok numerów usuniętych kont. Ukośnika nie ma w żadnym numerze konta, więc nic się nie pomyli.
export const wpisCofniecia=({konto,kategoria,nr})=>[konto,kategoria,nr].join('/')
// Cofnięta zgoda dla trenera (KOP-01). Wskazuje dokładnie tę zgodę, którą cofnięto, przez chwilę jej udzielenia. Nowa zgoda po odtworzeniu ma nową chwilę,
// więc dawny wpis nigdy jej nie odbierze. Usuniętych osób tu nie ma: ich konto i tak ma własny wpis.
export const wpisZgody=({org,zawodnik,odbiorca,zakres,udzielono})=>['zgoda',org,zawodnik,odbiorca,zakres,udzielono].join('/')
export const COFNIETE_ZGODY=`SELECT c.org,c.zawodnik,c.odbiorca,c.zakres,u.czas udzielono,c.czas FROM g_zgody c JOIN g_zgody u ON u.org=c.org AND u.zawodnik=c.zawodnik AND u.odbiorca=c.odbiorca AND u.zakres=c.zakres AND u.wersja=c.wersja-1
  WHERE c.stan='cofnieta' AND u.stan='udzielona' AND c.zawodnik NOT IN (SELECT konto FROM g_usuniecia) AND c.odbiorca NOT IN (SELECT konto FROM g_usuniecia) ORDER BY c.czas,c.org,c.zawodnik,c.odbiorca,c.zakres,c.wersja`
export const OBOWIAZUJACE_ZGODY=`SELECT org,zawodnik,odbiorca,zakres,czas udzielono FROM g_zgody z WHERE stan='udzielona' AND wersja=(SELECT max(wersja) FROM g_zgody WHERE org=z.org AND zawodnik=z.zawodnik AND odbiorca=z.odbiorca AND zakres=z.zakres)
  ORDER BY org,zawodnik,odbiorca,zakres`
export const DECYZJE=['pominieto','decyzja-operatora','wymaga-potwierdzenia','korekta']
export const POWODY_USUNIECIA=['decyzja-uzytkownika','decyzja-operatora','konto-macierzyste','odtworzenie-kopii']
const ZASTRZEZONE=['system',PLATFORMA]

export const blad=(kod,tekst)=>Object.assign(Error(tekst),{kod})
export function wymagaj(ok,kod=400,tekst='Poza kontraktem Genesis'){
  if(!ok)throw blad(kod,tekst)
}
export const nazwa=x=>typeof x==='string'&&/^[a-z0-9_-]{1,48}$/.test(x)
export const idKonta=x=>nazwa(x)&&!ZASTRZEZONE.includes(x)
const niewidoczne=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/
export function etykieta(x,max=80){
  wymagaj(typeof x==='string'&&!niewidoczne.test(x))
  const t=x.trim()
  wymagaj(t.length>0&&[...t].length<=max)
  return t
}
const tylko=(dane,pola)=>dane&&Object.getPrototypeOf(dane)===Object.prototype&&
  Object.keys(dane).sort().join()===[...pola].sort().join()

// Każdy typ: pola danych i sprawdzenie. org===true oznacza zdarzenie w zakresie organizacji.
const katalog={
  'konto.utworzone':{org:false,pola:['nazwa'],ok:d=>etykieta(d.nazwa,48)===d.nazwa},
  'konto.zmienione':{org:false,pola:['nazwa'],ok:d=>etykieta(d.nazwa,48)===d.nazwa},
  'konto.zawieszone':{org:false,pola:['powod'],ok:d=>etykieta(d.powod,200)===d.powod},
  'konto.przywrocone':{org:false,pola:[],ok:()=>true},
  // Usunięcie kasuje treść osobową i odcina dostęp. Wyczyszczenie potwierdza, że zrobiły to pozostałe moduły
  // według wskazanej wersji mapy danych.
  'konto.usuniete':{org:false,pola:['powod'],ok:d=>POWODY_USUNIECIA.includes(d.powod)},
  'konto.wyczyszczone':{org:false,pola:['mapa'],ok:d=>Number.isSafeInteger(d.mapa)&&d.mapa>0},
  'organizacja.utworzona':{org:true,pola:['nazwa'],ok:d=>etykieta(d.nazwa)===d.nazwa},
  'organizacja.zmieniona':{org:true,pola:['nazwa'],ok:d=>etykieta(d.nazwa)===d.nazwa},
  'organizacja.zamknieta':{org:true,pola:[],ok:()=>true},
  'konto.powiazane':{org:false,pola:['dostawca','odcisk'],ok:d=>nazwa(d.dostawca)&&/^[a-f0-9]{64}$/.test(d.odcisk)},
  'dokument.przyjety':{org:false,pola:['dokument','wersja'],ok:d=>DOKUMENTY.includes(d.dokument)&&/^[a-f0-9]{16}$/.test(d.wersja)},
  // Wersja to skrót tekstu, który osoba widziała. Cofnięcia są numerowane, żeby starsza kopia zapasowa wiedziała, których nie zna.
  // Wyczyszczenie potwierdza, że dane tego rodzaju zniknęły z pozostałych modułów.
  'zdrowie.udzielona':{org:false,pola:['kategoria','wersja'],ok:d=>ZGODY_OSOBY.includes(d.kategoria)&&/^[a-f0-9]{16}$/.test(d.wersja)},
  'zdrowie.cofnieta':{org:false,pola:['kategoria','nr','powod'],ok:d=>ZGODY_OSOBY.includes(d.kategoria)&&Number.isSafeInteger(d.nr)&&d.nr>0&&POWODY_COFNIECIA.includes(d.powod)},
  'zdrowie.wyczyszczone':{org:false,pola:['kategoria','nr','mapa'],ok:d=>ZGODY_OSOBY.includes(d.kategoria)&&[d.nr,d.mapa].every(n=>Number.isSafeInteger(n)&&n>0)},
  // Jednorazowy wstęp do zamkniętej Bety. Dziennik zna skrót kodu, nigdy sam kod.
  'wstep.wydany':{org:false,pola:['skrot'],ok:d=>/^[a-f0-9]{64}$/.test(d.skrot)},
  'wstep.cofniety':{org:false,pola:['skrot'],ok:d=>/^[a-f0-9]{64}$/.test(d.skrot)},
  'wstep.uzyty':{org:false,pola:['skrot'],ok:d=>/^[a-f0-9]{64}$/.test(d.skrot)},
  'zaproszenie.wyslane':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'zaproszenie.przyjete':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'zaproszenie.odrzucone':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'zaproszenie.cofniete':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'dopuszczenie.nadane':{org:true,pola:['bramka','tryb','powod'],ok:d=>BRAMKI.includes(d.bramka)&&TRYBY.includes(d.tryb)&&etykieta(d.powod,200)===d.powod},
  'dopuszczenie.cofniete':{org:true,pola:['bramka','powod'],ok:d=>BRAMKI.includes(d.bramka)&&etykieta(d.powod,200)===d.powod},
  'moderator.wyznaczony':{org:true,pola:['zakres'],ok:d=>ZAKRESY_MODERACJI.includes(d.zakres)},
  'moderator.odwolany':{org:true,pola:['powod'],ok:d=>etykieta(d.powod,200)===d.powod},
  'czlonkostwo.nadane':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'czlonkostwo.odebrane':{org:true,pola:['rola','powod'],ok:d=>ROLE.includes(d.rola)&&etykieta(d.powod,200)===d.powod},
  'relacja.utworzona':{org:true,pola:['trener'],ok:d=>idKonta(d.trener)},
  'relacja.zakonczona':{org:true,pola:['trener','powod'],ok:d=>idKonta(d.trener)&&etykieta(d.powod,200)===d.powod},
  'zgoda.udzielona':{org:true,pola:['odbiorca','zakres','wersja','tekst'],
    ok:d=>idKonta(d.odbiorca)&&ZAKRESY.includes(d.zakres)&&Number.isSafeInteger(d.wersja)&&d.wersja>0&&nazwa(d.tekst)},
  'zgoda.cofnieta':{org:true,pola:['odbiorca','zakres','wersja','powod'],
    ok:d=>idKonta(d.odbiorca)&&ZAKRESY.includes(d.zakres)&&Number.isSafeInteger(d.wersja)&&d.wersja>0&&etykieta(d.powod,200)===d.powod},
  'migracja.rekord':{org:false,pola:['zrodlo','klucz','skrot'],
    ok:d=>nazwa(d.zrodlo)&&typeof d.klucz==='string'&&d.klucz.length>0&&d.klucz.length<=200&&/^[a-f0-9]{64}$/.test(d.skrot)},
  'migracja.korekta':{org:false,pola:['zrodlo','klucz','skrot','powod'],
    ok:d=>nazwa(d.zrodlo)&&typeof d.klucz==='string'&&d.klucz.length>0&&d.klucz.length<=200&&/^[a-f0-9]{64}$/.test(d.skrot)&&etykieta(d.powod,200)===d.powod},
  'migracja.decyzja':{org:false,pola:['zrodlo','klucz','decyzja','powod'],
    ok:d=>nazwa(d.zrodlo)&&typeof d.klucz==='string'&&d.klucz.length>0&&d.klucz.length<=200&&DECYZJE.includes(d.decyzja)&&etykieta(d.powod,200)===d.powod}
}
export const TYPY=Object.freeze(Object.keys(katalog))
// Pola z treścią o osobie. W schemacie 2 dziennik trzyma tylko zobowiązanie, czyli skrót treści z losową solą.
// Treść i sól leżą obok, w g_tresci. Usunięcie konta kasuje oba, a łańcuch skrótów zostaje nienaruszony.
// Bez soli zobowiązanie niczego nie zdradza i nie da się go odgadnąć ze słownika nazwisk.
export const USUWALNE=Object.freeze({'konto.utworzone':['nazwa'],'konto.zmienione':['nazwa'],'konto.zawieszone':['powod'],
  'konto.powiazane':['odcisk'],'czlonkostwo.odebrane':['powod'],'relacja.zakonczona':['powod'],'zgoda.cofnieta':['powod'],
  'moderator.odwolany':['powod'],'migracja.rekord':['skrot'],'migracja.korekta':['skrot','powod']})
const usuwalne=typ=>Object.hasOwn(USUWALNE,typ)?USUWALNE[typ]:[]

export function kanon(x){
  if(x===null||typeof x!=='object')return JSON.stringify(x)
  if(Array.isArray(x))return '['+x.map(kanon).join()+']'
  return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+kanon(x[k])).join()+'}'
}
export const skrot=tekst=>createHash('sha256').update(tekst).digest('hex')
export const POCZATEK='0'.repeat(64)
const ZASTEPCZA={nazwa:'x',powod:'x',odcisk:POCZATEK,skrot:POCZATEK}
const zobowiazanie=(pole,sol,wartosc)=>skrot('tresc\n'+pole+'\n'+sol+'\n'+wartosc)
// Wszyscy, których zdarzenie dotyczy: podmiot, autor, druga strona i konta z klucza migracji.
const osoby=({typ,podmiot,autor,dane})=>new Set([podmiot,autor,dane.trener,dane.odbiorca,...(typ.startsWith('migracja.')?dane.klucz.split('/'):[])])

// wymazane: pola, których treść skasowano razem z kontem. Kształt koperty nadal musi się zgadzać.
export function sprawdzKoperte(z,wymazane=[]){
  wymagaj(z&&tylko(z,['id','typ','schemat','org','podmiot','autor','czas','dane','zadanie']))
  wymagaj(z.zadanie===null||/^[a-f0-9]{64}$/.test(z.zadanie))
  const t=katalog[Object.hasOwn(katalog,z.typ)?z.typ:'']
  wymagaj(t&&SCHEMATY.includes(z.schemat)&&/^[a-f0-9]{64}$/.test(z.id))
  wymagaj(t.org?nazwa(z.org):z.org===null)
  wymagaj(z.typ.startsWith('organizacja.')?z.podmiot===z.org&&idOrg(z.org):
    z.typ.startsWith('dopuszczenie.')?z.podmiot===z.org&&idOrg(z.org)&&z.org!==PLATFORMA:
    z.typ.startsWith('migracja.')?z.podmiot==='system'&&z.autor==='system':
    ['wstep.wydany','wstep.cofniety'].includes(z.typ)?z.podmiot==='system':idKonta(z.podmiot))
  wymagaj(z.autor==='system'||idKonta(z.autor)&&!['konto.wyczyszczone','zdrowie.wyczyszczone'].includes(z.typ))
  wymagaj(!['dokument.przyjety','zdrowie.udzielona'].includes(z.typ)||z.autor===z.podmiot)
  // Zgodę cofa sama osoba. Obsługa robi to na jej pisemny wniosek, a serwer po odtworzeniu kopii, która o cofnięciu jeszcze nie wie.
  wymagaj(z.typ!=='zdrowie.cofnieta'||z.autor===(z.dane?.powod==='decyzja-osoby'?z.podmiot:'system'))
  wymagaj(Number.isSafeInteger(z.czas)&&z.czas>=0&&Number.isFinite(+new Date(z.czas)))
  const dane=wymazane.length?{...z.dane,...Object.fromEntries(wymazane.map(p=>[p,ZASTEPCZA[p]]))}:z.dane
  wymagaj(tylko(z.dane,t.pola)&&t.ok(dane))
  return z
}
export const idOrg=x=>nazwa(x)&&x!=='system'

export function dziennik(db){
  db.exec(`CREATE TABLE IF NOT EXISTS g_zdarzenia(
    nr INTEGER PRIMARY KEY,id TEXT NOT NULL UNIQUE,typ TEXT NOT NULL,schemat INTEGER NOT NULL,
    org TEXT,podmiot TEXT NOT NULL,autor TEXT NOT NULL,czas INTEGER NOT NULL,
    dane TEXT NOT NULL,zadanie TEXT,poprzedni TEXT NOT NULL,skrot TEXT NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS g_zdarzenia_podmiot ON g_zdarzenia(org,podmiot,nr);
    CREATE TABLE IF NOT EXISTS g_tresci(nr INTEGER NOT NULL,pole TEXT NOT NULL,sol TEXT NOT NULL,wartosc TEXT NOT NULL,PRIMARY KEY(nr,pole)) STRICT`)
  const ostatnie=db.prepare('SELECT nr,skrot,czas FROM g_zdarzenia ORDER BY nr DESC LIMIT 1')
  const poId=db.prepare('SELECT * FROM g_zdarzenia WHERE id=?')
  const wstaw=db.prepare('INSERT INTO g_zdarzenia(nr,id,typ,schemat,org,podmiot,autor,czas,dane,zadanie,poprzedni,skrot) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
  const tresc=db.prepare('SELECT sol,wartosc FROM g_tresci WHERE nr=? AND pole=?')
  const wstawTresc=db.prepare('INSERT INTO g_tresci VALUES(?,?,?,?)')
  const koperta=(w,dane)=>({id:w.id,typ:w.typ,schemat:w.schemat,org:w.org,podmiot:w.podmiot,autor:w.autor,czas:w.czas,dane,zadanie:w.zadanie})
  // Zdarzenie do odczytu: zobowiązania zastąpione treścią. Treść skasowana razem z kontem to null.
  function wiersz(w){
    const dane=JSON.parse(w.dane)
    if(w.schemat!==1)for(const pole of usuwalne(w.typ))dane[pole]=tresc.get(w.nr,pole)?.wartosc??null
    return {nr:w.nr,...koperta(w,dane)}
  }

  // Czy to samo zadanie już zapisano pod tym identyfikatorem? undefined: nie ma takiego zdarzenia.
  function powtorzenie(id,zadanie){
    const w=poId.get(id)
    if(!w)return undefined
    if(w.schemat===1)return w.zadanie===skrot(zadanie)
    const t=tresc.get(w.nr,'zadanie')
    // Sól skasowana razem z kontem. Zdarzenie istnieje, więc operacja już się odbyła i nie odbędzie się drugi raz.
    return !t||w.zadanie===zobowiazanie('zadanie',t.sol,zadanie)
  }
  // zadanie: treść żądania o tym kluczu. Bywa w niej nazwa osoby, dlatego do dziennika idzie z solą.
  function dopisz(z,zadanie=null){
    wymagaj(z&&z.schemat===SCHEMAT)
    const tresci=[]
    const zobowiaz=(pole,wartosc,przechowaj=wartosc)=>{
      const sol=randomBytes(24).toString('base64url')
      tresci.push([pole,sol,przechowaj])
      return zobowiazanie(pole,sol,wartosc)
    }
    const pelna={...z,zadanie:zadanie===null?null:zobowiaz('zadanie',zadanie,'')}
    sprawdzKoperte(pelna)
    const p=ostatnie.get()
    wymagaj(!p||z.czas>=p.czas,409,'Zegar cofnął się względem dziennika')
    const nr=(p?.nr??0)+1,poprzedni=p?.skrot??POCZATEK
    const dane={...z.dane}
    for(const pole of usuwalne(z.typ))dane[pole]=zobowiaz(pole,dane[pole])
    const {id,typ,schemat,org,podmiot,autor,czas}=z
    const s=skrot(poprzedni+kanon({nr,id,typ,schemat,org,podmiot,autor,czas,dane,zadanie:pelna.zadanie}))
    wstaw.run(nr,id,typ,schemat,org,podmiot,autor,czas,kanon(dane),pelna.zadanie,poprzedni,s)
    for(const t of tresci)wstawTresc.run(nr,...t)
    return {...z,nr}
  }
  const DOTYCZY=`(podmiot=?1 OR autor=?1 OR json_extract(dane,'$.trener')=?1 OR json_extract(dane,'$.odbiorca')=?1
    OR typ LIKE 'migracja.%' AND instr('/'||json_extract(dane,'$.klucz')||'/','/'||?1||'/')>0)`
  // Kasuje treść wszystkich zdarzeń konta sprzed jego usunięcia. Zdarzenia, czasy i skróty zostają.
  const wymaz=(konto,przed)=>db.prepare('DELETE FROM g_tresci WHERE nr IN (SELECT nr FROM g_zdarzenia WHERE nr<?2 AND '+DOTYCZY+')').run(konto,przed).changes
  // Wpisy schematu 1 mają treść wewnątrz łańcucha skrótów. Nie da się jej skasować bez przepisania historii.
  const stareWpisy=konto=>db.prepare('SELECT count(*) n FROM g_zdarzenia WHERE schemat=1 AND '+DOTYCZY+
    " AND (zadanie IS NOT NULL OR typ IN ("+Object.keys(USUWALNE).map(t=>"'"+t+"'").join()+'))').get(konto).n
  function czytaj({od=0,limit=500,org,podmiot}={}){
    wymagaj(Number.isSafeInteger(od)&&od>=0&&Number.isSafeInteger(limit)&&limit>0&&limit<=5000)
    const warunki=['nr>?'],args=[od]
    if(org!==undefined){warunki.push('org IS ?');args.push(org)}
    if(podmiot!==undefined){warunki.push('podmiot=?');args.push(podmiot)}
    return db.prepare('SELECT * FROM g_zdarzenia WHERE '+warunki.join(' AND ')+' ORDER BY nr LIMIT ?').all(...args,limit).map(wiersz)
  }
  function* wszystkie(){
    let od=0
    for(;;){
      const paczka=czytaj({od,limit:5000})
      if(!paczka.length)return
      yield* paczka
      od=paczka.at(-1).nr
    }
  }
  // Pełne sprawdzenie numeracji, łańcucha, kontraktu i treści każdego wpisu. Brak treści jest dozwolony
  // tylko wtedy, gdy tłumaczy go późniejsze usunięcie konta. Treść, która je przeżyła, to też błąd.
  function sprawdzLancuch(){
    let nr=0,poprzedni=POCZATEK,czas=0,tresci=0
    const braki=[],usuniete=new Map(),zyje=new Map()
    for(const w of db.prepare('SELECT * FROM g_zdarzenia ORDER BY nr').iterate()){
      const zapisane=JSON.parse(w.dane),pola=w.schemat===1?[]:usuwalne(w.typ)
      const nowe=pola.map(p=>[p,tresc.get(w.nr,p)]),wymazane=nowe.filter(([,t])=>!t).map(([p])=>p)
      const dane={...zapisane,...Object.fromEntries(nowe.map(([p,t])=>[p,t?.wartosc??null]))}
      try{sprawdzKoperte(koperta(w,dane),wymazane)}catch{return {ok:false,nr:w.nr,powod:'kontrakt'}}
      if(w.nr!==nr+1)return {ok:false,nr:w.nr,powod:'numeracja'}
      if(w.poprzedni!==poprzedni||w.czas<czas||w.dane!==kanon(zapisane)||
        w.skrot!==skrot(poprzedni+kanon({nr:w.nr,...koperta(w,zapisane)})))return {ok:false,nr:w.nr,powod:'skrot'}
      if(nowe.some(([p,t])=>t&&zobowiazanie(p,t.sol,t.wartosc)!==zapisane[p]))return {ok:false,nr:w.nr,powod:'tresc'}
      const sol=w.schemat!==1&&w.zadanie!==null?tresc.get(w.nr,'zadanie'):null
      const jest=nowe.length-wymazane.length+(sol?1:0)
      tresci+=jest
      if(wymazane.length||sol===undefined)braki.push([w.nr,osoby({...w,dane:zapisane})])
      if(jest)for(const o of osoby({...w,dane:zapisane}))if(!zyje.has(o))zyje.set(o,w.nr)
      if(w.typ==='konto.usuniete')usuniete.set(w.podmiot,w.nr)
      nr=w.nr;poprzedni=w.skrot;czas=w.czas
    }
    for(const [n,kto] of braki)if(![...kto].some(k=>usuniete.get(k)>n))return {ok:false,nr:n,powod:'brak tresci'}
    for(const [konto,n] of usuniete)if(zyje.get(konto)<n)return {ok:false,nr:zyje.get(konto),powod:'tresc po usunieciu'}
    if(db.prepare('SELECT count(*) n FROM g_tresci').get().n!==tresci)return {ok:false,nr,powod:'tresc bez zdarzenia'}
    return {ok:true,nr,skrot:poprzedni}
  }
  const stan=()=>{const p=ostatnie.get();return {nr:p?.nr??0,skrot:p?.skrot??POCZATEK}}
  // Dla świadka poza bazą (swiadek.mjs): wpisy takie, jak leżą w dzienniku, razem z treścią i solą obok nich.
  const ogniwo=nr=>nr===0?POCZATEK:db.prepare('SELECT skrot FROM g_zdarzenia WHERE nr=?').get(nr)?.skrot??null
  const surowe=od=>db.prepare('SELECT * FROM g_zdarzenia WHERE nr>? ORDER BY nr').all(od).map(w=>({wpis:{...w},osoby:[...osoby({...w,dane:JSON.parse(w.dane)})],
    tresci:db.prepare('SELECT pole,sol,wartosc FROM g_tresci WHERE nr=? ORDER BY pole').all(w.nr).map(t=>[t.pole,t.sol,t.wartosc])}))
  // Wpis, który baza już kiedyś miała. Wraca tylko jako następne ogniwo tego samego łańcucha.
  function wklej({wpis:w,tresci}){
    const p=stan(),dane=JSON.parse(w.dane)
    wymagaj(w.nr===p.nr+1&&w.poprzedni===p.skrot&&w.dane===kanon(dane)&&w.skrot===skrot(w.poprzedni+kanon({nr:w.nr,...koperta(w,dane)})),503,'Świadek decyzji ma wpis spoza tego łańcucha')
    wstaw.run(w.nr,w.id,w.typ,w.schemat,w.org,w.podmiot,w.autor,w.czas,w.dane,w.zadanie,w.poprzedni,w.skrot)
    for(const t of tresci)wstawTresc.run(w.nr,...t)
    return wiersz(w)
  }
  // Odcina ogon, który powstał przy odtwarzaniu kopii. Zastąpi go ciąg od świadka.
  const utnij=nr=>{db.prepare('DELETE FROM g_tresci WHERE nr>?').run(nr);db.prepare('DELETE FROM g_zdarzenia WHERE nr>?').run(nr)}
  return {skrot:ogniwo,surowe,wklej,utnij,dopisz,czytaj,wszystkie,sprawdzLancuch,stan,powtorzenie,wymaz,stareWpisy}
}
