// Kontrakt trwałego magazynu stanu Wiesława i dwie implementacje laboratoryjne. To NIE jest drugi backend ani system kont:
// w One ten kontrakt ma spełnić istniejący serwer (jedna tabela albo istniejące repozytorium danych), a konto podaje sesja One.
//
//   czytaj(przestrzen, konto)                      → null | {wersja, dane}        rzuca BladMagazynu('niedostepny' | 'uszkodzony')
//   zapisz(przestrzen, konto, dane, oczekiwana)    → {wersja}                     rzuca BladMagazynu('konflikt' | 'niedostepny')
//   usun(przestrzen, konto)                        → true | false
//   usunKonto(konto)                               → liczba usuniętych rekordów
//
// oczekiwana: wersja, którą piszący ostatnio widział (0, gdy rekordu nie było; -1 wyłącznie po błędzie „uszkodzony”: nadpisz zepsuty rekord). Inna wersja w magazynie to konflikt: ktoś zapisał wcześniej
// (druga sesja, drugie urządzenie). Dzięki temu nieaktualna kopia nigdy nie nadpisze nowszego stanu, na przykład alarmu.
// Wywołujący używają `await`, więc implementacja serwerowa może być asynchroniczna.
// Każdy rekord należy do jednego konta. Nie ma metody, która czyta bez konta ani listuje cudze rekordy.
import {createHash} from 'node:crypto'
import {dziennikWPamieci} from './dziennik.mjs'
import {mkdirSync,readFileSync,writeFileSync,renameSync,rmSync,existsSync,readdirSync} from 'node:fs'
import {join} from 'node:path'

export const KONTRAKT_MAGAZYNU=1
export const PRZESTRZENIE=Object.freeze(['bezpieczenstwo','budzet','pamiec','cache'])
export const WSPOLNE='*'
export class BladMagazynu extends Error{constructor(rodzaj,opis=''){super('Magazyn: '+rodzaj+(opis?' ('+opis+')':''));this.rodzaj=rodzaj}}
const sprawdz=(przestrzen,konto)=>{
  if(!PRZESTRZENIE.includes(przestrzen))throw new BladMagazynu('zadanie','nieznana przestrzeń')
  if(typeof konto!=='string'||!konto||konto.length>200)throw new BladMagazynu('zadanie','brak konta')
}
const kopia=x=>JSON.parse(JSON.stringify(x)),suma=d=>createHash('sha256').update(JSON.stringify(d)).digest('hex')
export function sprawdzMagazyn(m){return ['czytaj','zapisz','usun','usunKonto'].filter(x=>typeof m?.[x]!=='function').map(x=>'brak '+x)}

// W pamięci procesu. Przeżywa „restart aplikacji” w próbach, bo żyje dłużej niż obiekt Wiesława. Nie przeżywa restartu Node.
export function magazynWPamieci(){
  const dane=new Map(),k=(p,konto)=>p+'\u0000'+konto
  return Object.freeze({
    czytaj(p,konto){sprawdz(p,konto);const r=dane.get(k(p,konto));return r?{wersja:r.wersja,dane:kopia(r.dane)}:null},
    zapisz(p,konto,d,oczekiwana=0){
      sprawdz(p,konto)
      const r=dane.get(k(p,konto))
      if(oczekiwana===-1)oczekiwana=r?.wersja??0
      if((r?.wersja??0)!==oczekiwana)throw new BladMagazynu('konflikt')
      const wersja=oczekiwana+1
      dane.set(k(p,konto),{wersja,dane:kopia(d)})
      return {wersja}
    },
    usun(p,konto){sprawdz(p,konto);return dane.delete(k(p,konto))},
    usunKonto(konto){let n=0;for(const x of [...dane.keys()])if(x.endsWith('\u0000'+konto)){dane.delete(x);n++}return n},
    // Tylko do prób: surowy dostęp, żeby zasymulować uszkodzenie albo starą wersję schematu.
    _surowe:dane
  })
}

// W plikach. Jeden plik na konto i przestrzeń, nazwa to skrót konta (nazwa pliku nie zdradza, czyje to dane). Zapis przez plik tymczasowy i zmianę nazwy:
// po awarii w trakcie zapisu zostaje stary, cały rekord, nigdy połowa nowego. Suma kontrolna wykrywa uszkodzenie.
export function magazynWPlikach(katalog){
  const plik=(p,konto)=>join(katalog,p,createHash('sha256').update(konto).digest('hex').slice(0,32)+'.json')
  const wez=(p,konto)=>{
    const sciezka=plik(p,konto)
    if(!existsSync(sciezka))return null
    let r
    try{r=JSON.parse(readFileSync(sciezka,'utf8'))}catch{throw new BladMagazynu('uszkodzony')}
    if(!Number.isInteger(r?.wersja)||r.wersja<1||r.suma!==suma(r.dane))throw new BladMagazynu('uszkodzony')
    return r
  }
  return Object.freeze({
    czytaj(p,konto){sprawdz(p,konto);const r=wez(p,konto);return r?{wersja:r.wersja,dane:r.dane}:null},
    zapisz(p,konto,d,oczekiwana=0){
      sprawdz(p,konto)
      let r
      // Uszkodzony rekord wolno zastąpić tylko wtedy, gdy piszący wie o uszkodzeniu (oczekiwana = -1).
      try{r=wez(p,konto)}catch(e){if(oczekiwana!==-1)throw e;r=null;oczekiwana=0}
      if(oczekiwana===-1)oczekiwana=r?.wersja??0
      if((r?.wersja??0)!==oczekiwana)throw new BladMagazynu('konflikt')
      const wersja=oczekiwana+1,sciezka=plik(p,konto),tymczasowy=sciezka+'.'+process.pid+'.tmp'
      try{
        mkdirSync(join(katalog,p),{recursive:true})
        writeFileSync(tymczasowy,JSON.stringify({kontrakt:KONTRAKT_MAGAZYNU,wersja,suma:suma(d),dane:d}),{mode:0o600})
        renameSync(tymczasowy,sciezka)
      }catch(e){rmSync(tymczasowy,{force:true});throw new BladMagazynu('niedostepny',e.code??'')}
      return {wersja}
    },
    usun(p,konto){sprawdz(p,konto);const s=plik(p,konto),jest=existsSync(s);rmSync(s,{force:true});return jest},
    usunKonto(konto){let n=0;for(const p of PRZESTRZENIE){const s=plik(p,konto);if(existsSync(s)){rmSync(s,{force:true});n++}}return n},
    _plik:plik,_katalog:katalog,_sprzataj(){for(const p of PRZESTRZENIE){const d=join(katalog,p);if(existsSync(d))for(const f of readdirSync(d))if(f.endsWith('.tmp'))rmSync(join(d,f),{force:true})}}
  })
}

// Opakowanie do prób odporności. ustaw(tryb) przełącza usterkę:
//   'niedostepny' (nic nie działa), 'czytaj-niedostepny', 'zapisz-niedostepny', 'uszkodzony' (odczyt zwraca błąd uszkodzenia),
//   'po-zapisie' (najbliższy zapis się udaje, ale piszący dostaje błąd; jednorazowe), 'stara-kopia' (odczyty zwracają stan z chwili przełączenia),
//   null (sprawny).
// Dodatki laboratoryjne dla świata prób: jedna instancja na „urządzenie”, przeżywa restart procesu Wiesława.
// WIESLAW_PROPOZYCJE=1 włącza łagodzenia czekające na decyzję integratora (dokumenty/PROPOZYCJE.md), domyślnie są wyłączone.
export function dodatkiLaboratoryjne(){return {dziennik:dziennikWPamieci(),propozycje:process.env.WIESLAW_PROPOZYCJE==='1',wiedzaOffline:process.env.WIESLAW_WIEDZA_OFFLINE==='1'}}
export function zAwariami(m){
  const licznik={czytaj:0,zapisz:0}
  let tryb=null,migawka=null
  return Object.freeze({licznik,
    ustaw(t){tryb=t;migawka=t==='stara-kopia'?new Map([...(m._surowe??new Map())].map(([k,v])=>[k,JSON.parse(JSON.stringify(v))])):null},
    czytaj(p,konto){
      licznik.czytaj++
      if(tryb==='niedostepny'||tryb==='czytaj-niedostepny')throw new BladMagazynu('niedostepny')
      if(tryb==='uszkodzony')throw new BladMagazynu('uszkodzony')
      if(tryb==='stara-kopia'){const r=migawka.get(p+'\u0000'+konto);return r?{wersja:r.wersja,dane:r.dane}:null}
      return m.czytaj(p,konto)
    },
    zapisz(p,konto,d,oczekiwana){
      licznik.zapisz++
      if(tryb==='niedostepny'||tryb==='zapisz-niedostepny')throw new BladMagazynu('niedostepny')
      const w=m.zapisz(p,konto,d,oczekiwana)
      if(tryb==='po-zapisie'){tryb=null;throw new BladMagazynu('niedostepny','po zapisie')}
      return w
    },
    usun:(p,konto)=>m.usun(p,konto),usunKonto:konto=>m.usunKonto(konto),_surowe:m._surowe,_plik:m._plik})
}
