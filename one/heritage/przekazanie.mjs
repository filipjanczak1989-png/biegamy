import {wymagaj} from './reguly.mjs'

// Granica odbioru dla Astry. Wyłącznie host przekazuje operację One.
// Brak zapisu lokalnego. Właściciel, organizacja i wartości nie są parametrami klienta.
export async function zatwierdzImport(port,s,q){
  wymagaj(q&&Object.keys(q).sort().join()==='id,klucz,plan,wersja'&&
    typeof q.id==='string'&&q.id.trim()&&typeof q.klucz==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(q.klucz)&&
    [q.plan,q.wersja].every(x=>Number.isSafeInteger(x)&&x>0))
  if(!port)throw Object.assign(Error('One nie wystawia zatwierdzenia pomiaru'),{kod:501})
  const ref=Object.freeze({...q})
  function sprawdz(){
    const k=port.kontekst(s.id)
    wymagaj(k.rola==='zawodnik'&&k.rewizja===s.rewizja&&!k.zablokowane&&k.org&&k.konto)
    return JSON.stringify([k.org,k.konto,k.rewizja])
  }
  const zakres=sprawdz()
  const potwierdz=()=>wymagaj(zakres===sprawdz())
  // One wywołuje potwierdz w transakcji po ponownym sprawdzeniu wersji i decyzji.
  const decyzja=await port.zatwierdz(s.id,ref,potwierdz)
  potwierdz()
  wymagaj(decyzja?.id===ref.id&&decyzja.plan===ref.plan&&decyzja.wersja===ref.wersja&&
    ['zatwierdzona','duplikat'].includes(decyzja.stan)&&Number.isSafeInteger(decyzja.dziennik))
  const m=port.wykonaj(s.id,'porownaj',{})
  potwierdz()
  wymagaj(!m.para&&m.wersja>=decyzja.dziennik&&decyzja.dziennik>0)
  const pasuje=w=>w.id===decyzja.wpis&&w.dostawca===decyzja.dostawca
  const w=m.wpisy.filter(pasuje),h=m.historia.filter(pasuje)
  wymagaj(w.length===1&&h.length===1&&h[0].wersje.at(-1)?.aktywny===true&&
    w[0].metry===h[0].wersje.at(-1).metry&&w[0].zrodlo===h[0].zrodlo)
  return {stan:decyzja.stan,dziennik:decyzja.dziennik}
}
