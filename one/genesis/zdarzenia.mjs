import {createHash} from 'node:crypto'

// Wspólny kontrakt zdarzeń One i Heritage. Koperta jest stała, katalog typów zamknięty.
// Dziennik jest dopisywany i spięty łańcuchem skrótów. Projekcje da się z niego odtworzyć.
export const SCHEMAT=1
export const ROLE=['zawodnik','trener','wlasciciel','pracownik','administrator','klub','operator']
export const ZAKRESY=['plan','treningi','tetno','odczucia','zywienie','wizyty']
export const PLATFORMA='platforma'
// Bramki, do których organizacja wymaga osobnego dopuszczenia operatora. Tryb mówi, na jakich danych.
// Dziś istnieje wyłącznie tryb syntetyczny. Dane rzeczywiste wymagają nowej decyzji i zmiany kontraktu.
export const BRAMKI=['import-fit']
export const TRYBY=['syntetyczny']
export const DECYZJE=['pominieto','decyzja-operatora','wymaga-potwierdzenia','korekta']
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
  'organizacja.utworzona':{org:true,pola:['nazwa'],ok:d=>etykieta(d.nazwa)===d.nazwa},
  'organizacja.zmieniona':{org:true,pola:['nazwa'],ok:d=>etykieta(d.nazwa)===d.nazwa},
  'konto.powiazane':{org:false,pola:['dostawca','odcisk'],ok:d=>nazwa(d.dostawca)&&/^[a-f0-9]{64}$/.test(d.odcisk)},
  'zaproszenie.wyslane':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'zaproszenie.przyjete':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'zaproszenie.odrzucone':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'zaproszenie.cofniete':{org:true,pola:['rola'],ok:d=>ROLE.includes(d.rola)},
  'dopuszczenie.nadane':{org:true,pola:['bramka','tryb','powod'],ok:d=>BRAMKI.includes(d.bramka)&&TRYBY.includes(d.tryb)&&etykieta(d.powod,200)===d.powod},
  'dopuszczenie.cofniete':{org:true,pola:['bramka','powod'],ok:d=>BRAMKI.includes(d.bramka)&&etykieta(d.powod,200)===d.powod},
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

export function kanon(x){
  if(x===null||typeof x!=='object')return JSON.stringify(x)
  if(Array.isArray(x))return '['+x.map(kanon).join()+']'
  return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+kanon(x[k])).join()+'}'
}
export const skrot=tekst=>createHash('sha256').update(tekst).digest('hex')
export const POCZATEK='0'.repeat(64)

export function sprawdzKoperte(z){
  wymagaj(z&&tylko(z,['id','typ','schemat','org','podmiot','autor','czas','dane','zadanie']))
  wymagaj(z.zadanie===null||/^[a-f0-9]{64}$/.test(z.zadanie))
  const t=katalog[Object.hasOwn(katalog,z.typ)?z.typ:'']
  wymagaj(t&&z.schemat===SCHEMAT&&/^[a-f0-9]{64}$/.test(z.id))
  wymagaj(t.org?nazwa(z.org):z.org===null)
  wymagaj(z.typ.startsWith('organizacja.')?z.podmiot===z.org&&idOrg(z.org):
    z.typ.startsWith('dopuszczenie.')?z.podmiot===z.org&&idOrg(z.org)&&z.org!==PLATFORMA:
    z.typ.startsWith('migracja.')?z.podmiot==='system'&&z.autor==='system':idKonta(z.podmiot))
  wymagaj(z.autor==='system'||idKonta(z.autor))
  wymagaj(Number.isSafeInteger(z.czas)&&z.czas>=0&&Number.isFinite(+new Date(z.czas)))
  wymagaj(tylko(z.dane,t.pola)&&t.ok(z.dane))
  return z
}
export const idOrg=x=>nazwa(x)&&x!=='system'

export function dziennik(db){
  db.exec(`CREATE TABLE IF NOT EXISTS g_zdarzenia(
    nr INTEGER PRIMARY KEY,id TEXT NOT NULL UNIQUE,typ TEXT NOT NULL,schemat INTEGER NOT NULL,
    org TEXT,podmiot TEXT NOT NULL,autor TEXT NOT NULL,czas INTEGER NOT NULL,
    dane TEXT NOT NULL,zadanie TEXT,poprzedni TEXT NOT NULL,skrot TEXT NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS g_zdarzenia_podmiot ON g_zdarzenia(org,podmiot,nr)`)
  const ostatnie=db.prepare('SELECT nr,skrot,czas FROM g_zdarzenia ORDER BY nr DESC LIMIT 1')
  const poId=db.prepare('SELECT * FROM g_zdarzenia WHERE id=?')
  const wstaw=db.prepare('INSERT INTO g_zdarzenia(nr,id,typ,schemat,org,podmiot,autor,czas,dane,zadanie,poprzedni,skrot) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
  const wiersz=w=>({nr:w.nr,id:w.id,typ:w.typ,schemat:w.schemat,org:w.org,podmiot:w.podmiot,autor:w.autor,czas:w.czas,dane:JSON.parse(w.dane),zadanie:w.zadanie})
  const tresc=z=>kanon({typ:z.typ,schemat:z.schemat,org:z.org,podmiot:z.podmiot,autor:z.autor,dane:z.dane,zadanie:z.zadanie})

  // Zwraca null, gdy to samo zdarzenie już zapisano pod tym identyfikatorem.
  const zadanie=id=>poId.get(id)?.zadanie
  function dopisz(z){
    sprawdzKoperte(z)
    const stare=poId.get(z.id)
    if(stare){
      wymagaj(tresc(wiersz(stare))===tresc(z),409,'Klucz użyty dla innej operacji')
      return null
    }
    const p=ostatnie.get()
    wymagaj(!p||z.czas>=p.czas,409,'Zegar cofnął się względem dziennika')
    const nr=(p?.nr??0)+1,poprzedni=p?.skrot??POCZATEK
    const dane=kanon(z.dane)
    const {id,typ,schemat,org,podmiot,autor,czas,zadanie}=z
    const s=skrot(poprzedni+kanon({nr,id,typ,schemat,org,podmiot,autor,czas,dane:z.dane,zadanie}))
    wstaw.run(nr,id,typ,schemat,org,podmiot,autor,czas,dane,zadanie,poprzedni,s)
    return {...z,nr}
  }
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
  // Pełne sprawdzenie numeracji, łańcucha i kontraktu każdego wpisu.
  function sprawdzLancuch(){
    let nr=0,poprzedni=POCZATEK,czas=0
    for(const w of db.prepare('SELECT * FROM g_zdarzenia ORDER BY nr').iterate()){
      const z=wiersz(w)
      const {nr:_,...koperta}=z
      try{sprawdzKoperte(koperta)}catch{return {ok:false,nr:w.nr,powod:'kontrakt'}}
      if(w.nr!==nr+1)return {ok:false,nr:w.nr,powod:'numeracja'}
      if(w.poprzedni!==poprzedni||w.czas<czas||w.dane!==kanon(z.dane)||
        w.skrot!==skrot(poprzedni+kanon({nr:w.nr,...koperta})))return {ok:false,nr:w.nr,powod:'skrot'}
      nr=w.nr;poprzedni=w.skrot;czas=w.czas
    }
    return {ok:true,nr,skrot:poprzedni}
  }
  const stan=()=>{const p=ostatnie.get();return {nr:p?.nr??0,skrot:p?.skrot??POCZATEK}}
  return {dopisz,czytaj,wszystkie,sprawdzLancuch,stan,zadanie}
}
