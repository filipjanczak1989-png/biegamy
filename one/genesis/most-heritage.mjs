import {wymagaj} from './zdarzenia.mjs'

// Adapter autoryzacji dla portów Heritage (portAktywnosci, bramaSpolecznosci).
// Heritage dostaje tożsamość, organizację, rewizję i prawa wyłącznie z Genesis.
// Uchwyt sesji pochodzi z routera One i niesie konto, aktywną organizację, aktywną rolę
// oraz rewizję Genesis z chwili logowania. Prawa zawodnika dostaje wyłącznie sesja,
// której aktywną rolą jest zawodnik: druga rola tego samego konta ich nie przenosi.
export const PRAWA_ZAWODNIKA=Object.freeze(['sport','pisanie','pojedynek','akcja','spolecznosc'])

export function autoryzacjaHeritage(g,{sesja,zegar=Date.now}){
  wymagaj(typeof sesja==='function')
  function kontekst(uchwyt){
    const s=sesja(uchwyt)
    if(!s||!(s.wygasa>zegar()))return null
    let k
    try{k=g.kontekst(s.konto)}catch{return null}
    if(k.stan!=='aktywne'||k.rewizja!==s.rewizja)return null
    if(s.rola!=='zawodnik'||!g.moze({konto:s.konto,org:s.org,rola:s.rola,akcja:'wlasne.pisz',cel:s.konto}).ok)return null
    return {org:s.org,konto:s.konto,uzytkownik:s.konto,rewizja:k.rewizja,prawa:[...PRAWA_ZAWODNIKA]}
  }
  return {
    // Dla portAktywnosci: sam zawodnik czyta własne aktywności.
    aktywnosci:uchwyt=>kontekst(uchwyt),
    // Dla bramaSpolecznosci: rewizja sesji musi równać się bieżącej rewizji konta.
    spolecznosc:uchwyt=>{
      const k=kontekst(uchwyt)
      return k&&{...k,rewizjaSesji:k.rewizja}
    }
  }
}
