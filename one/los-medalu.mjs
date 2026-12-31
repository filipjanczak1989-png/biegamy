// Zaufany adapter wywołuje rozliczenie tylko po ocenie pełnego zestawu
// tej samej próby w tym samym oknie. Brak danych nie jest decyzją odmowną.
import {wersje} from './przypiecia.mjs'
const regula=wersje['zawodnik.html']
const konflikt=()=>{throw Object.assign(Error('Wersja próby jest niespójna.'),{kod:409})}
export function dziennikMedali(db,wpis){
  const lista=db.prepare("SELECT nr,klucz,data,wartosc FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='losMedalu' ORDER BY nr")
  const poprzednie=db.prepare("SELECT klucz,wartosc FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='ocenaMedali' AND autor=? ORDER BY nr DESC LIMIT 1")
  function zmiany(zakres){
    return lista.all(...zakres).map(w=>{
      const [zrodlo,id,status,regula]=JSON.parse(w.klucz)
      return {id,zrodlo,regula,status,data:w.data,wersja:w.wartosc,
        powod:status==='unieważniona'?'Po korekcie treningu warunek nie jest już spełniony. Zdobyta odznaka zostaje.':null}
    })
  }
  function zapisz(zakres,zrodlo,wersja,data,wyniki,dodatkowyZapis){
    if(!['import','mobilność'].includes(zrodlo)||!Number.isSafeInteger(wersja)||wersja<0)konflikt()
    const ids=[...new Set(wyniki)].sort()
    // Okna mobilności są niezależne. Nie oceniaj wczorajszego okna dzisiejszym zegarem.
    const autor='ocena/'+zrodlo+'/'+data
    const podpis=JSON.stringify([regula,wersja,ids])
    const nowe=[]
    db.exec('BEGIN IMMEDIATE')
    try{
      dodatkowyZapis?.()
      const ostatni=poprzednie.get(...zakres,autor)
      if(ostatni&&(ostatni.wartosc>wersja||ostatni.wartosc===wersja&&ostatni.klucz!==podpis))konflikt()
      if(!ostatni||ostatni.wartosc!==wersja){
        const stare=ostatni?JSON.parse(ostatni.klucz)[2]:[]
        for(const id of new Set([...ids,...stare])){
          const ma=ids.includes(id)
          if(ma===stare.includes(id))continue
          if(ma&&wpis.run(...zakres,'medalProby',data,'zawodnik','medal-'+id,wersja).changes)nowe.push(id)
          const status=ma?'przyznana':'unieważniona'
          const klucz=JSON.stringify([zrodlo,id,status,regula,wersja,data])
          wpis.run(...zakres,'losMedalu',data,'historia',klucz,wersja)
        }
        wpis.run(...zakres,'ocenaMedali',data,autor,podpis,wersja)
      }
      db.exec('COMMIT')
      return nowe
    }catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
  }
  return {zapisz,zmiany}
}

// Polityka do przeglądu. Klient HTTP nie może zmieniać kategorii ani wydawać decyzji.
export function rozstrzygnij(rodzaj,zdarzenie){
  const kategorie=['sportowa','czasowa','organizacyjna','wydarzenie','charytatywna','wirtualna','demonstracyjna']
  if(!kategorie.includes(rodzaj))throw RangeError()
  switch(zdarzenie){
    case 'zmiana trenera':
    case 'wycofanie zgody':return 'zachowaj'
    case 'koniec członkostwa':return rodzaj==='organizacyjna'?'sprawdź warunki członkostwa':'zachowaj'
    case 'koniec okna':return rodzaj==='czasowa'?'wygasła':'zachowaj'
    case 'potwierdzony błąd':return 'unieważniona'
    case 'korekta':
    case 'usunięcie':
      return ['wydarzenie','charytatywna'].includes(rodzaj)?'sprawdź historyczny regulamin':'ponów ocenę'
    default:throw RangeError()
  }
}
