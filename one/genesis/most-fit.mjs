import {wymagaj} from './zdarzenia.mjs'

// Strona tożsamości bramki zatwierdzania FIT. Zapis przechodzi tylko wtedy, gdy zgadzają się obie strony:
//   One     decyduje o pliku, planie, wersji, kolizjach i o liście organizacji swojej bramki,
//   Genesis decyduje o osobie, aktywnej roli zawodnika i dopuszczeniu organizacji.
// Most może wyłącznie zawęzić dostęp. Nie zna sposobu na ominięcie odmowy One.
export const BRAMKA_FIT='import-fit'
export const decyzjaImportu=(g,u)=>g.moze({konto:u.konto,org:u.org,rola:u.rola,akcja:'import.zatwierdz',cel:u.konto})

// sesja(id) zwraca {konto,org,rola,rewizja} bieżącej sesji albo rzuca wyjątek.
// port to port importu One: {kontekst, wykonaj, zatwierdz(id, ref, potwierdz)}.
export function portImportu(g,{sesja,port}){
  function prawo(id){
    const u=sesja(id)
    wymagaj(u,401,'Sesja niedostępna')
    const d=decyzjaImportu(g,u)
    wymagaj(d.ok,403,d.powod)
    return JSON.stringify([u.konto,u.org,u.rola,u.rewizja])
  }
  return {
    prawo,
    kontekst:id=>port.kontekst(id),
    wykonaj:(...args)=>port.wykonaj(...args),
    zatwierdz(id,ref,potwierdz){
      const zakres=prawo(id)
      // One woła potwierdz w swojej transakcji, tuż przed COMMIT. Cofnięcie dopuszczenia albo zmiana
      // dostępu w tym czasie przerywa zapis.
      return port.zatwierdz(id,ref,()=>{
        const wynik=potwierdz()
        wymagaj(prawo(id)===zakres,409,'Uprawnienie zmieniło się w trakcie zapisu')
        return wynik
      })
    }
  }
}

// Testy kontraktowe bramki. Przechodzi je dzisiejsza bramka One i musi je przejść każda następna,
// zanim lista organizacji w One zostanie zastąpiona dopuszczeniem Genesis.
// probka() -> {g, SYSTEM, org, inna, zawodnik, sesje:{zawodnik,trener,inna}, port, ref, refInnej, wpisy(id), wykonajPodczas(fn)}
export async function sprawdzKontraktFit(probka){
  const bledy=[]
  const sprawdz=(ok,opis)=>{if(!ok)bledy.push(opis)}
  const proba=async fn=>{try{return {w:await fn()}}catch(e){return {kod:e.kod??400}}}
  const tak=()=>{}
  const decyzja={bramka:BRAMKA_FIT,tryb:'syntetyczny',powod:'test kontraktowy'}
  // Wadliwy most może pominąć krok, na którym polega następny. Kontrakt ma to zgłosić, nie przerwać się.
  const bez409=fn=>{try{fn()}catch(e){if(e.kod!==409)throw e}}
  const dopusc=(p,org)=>bez409(()=>p.g.dopusc(p.SYSTEM,{org,...decyzja}))
  const cofnij=(p,powod)=>bez409(()=>p.g.cofnijDopuszczenie(p.SYSTEM,{org:p.org,bramka:BRAMKA_FIT,powod}))
  {
    const p=await probka()
    const r=await proba(()=>p.port.zatwierdz(p.sesje.zawodnik,p.ref,tak))
    sprawdz(r.kod===403&&p.wpisy(p.sesje.zawodnik)===0,'bez dopuszczenia odmowa i brak zapisu')
    dopusc(p,p.org)
    sprawdz((await proba(()=>p.port.zatwierdz(p.sesje.trener,p.ref,tak))).kod===403,'rola trenera nie zatwierdza importu zawodnika')
    const w=await proba(()=>p.port.zatwierdz(p.sesje.zawodnik,p.ref,()=>{cofnij(p,'w trakcie zapisu')}))
    sprawdz([403,409].includes(w.kod)&&p.wpisy(p.sesje.zawodnik)===0,'cofnięcie przed COMMIT przerywa zapis')
    dopusc(p,p.org)
    sprawdz((await proba(()=>p.port.zatwierdz(p.sesje.zawodnik,p.ref,()=>{throw Error('awaria')}))).kod!==undefined&&p.wpisy(p.sesje.zawodnik)===0,'wyjątek w potwierdzeniu przerywa zapis')
    const ok=await proba(()=>p.port.zatwierdz(p.sesje.zawodnik,p.ref,tak))
    sprawdz(ok.w?.stan==='zatwierdzona'&&p.wpisy(p.sesje.zawodnik)===1,'z dopuszczeniem i zgodą One zapis przechodzi')
    cofnij(p,'koniec próby')
    sprawdz((await proba(()=>p.port.zatwierdz(p.sesje.zawodnik,p.ref,tak))).kod===403,'po cofnięciu nie działa nawet ponowienie')
    sprawdz(p.wpisy(p.sesje.zawodnik)===1,'cofnięcie dopuszczenia nie usuwa zapisanej historii')
  }
  {
    // Dopuszczenie w Genesis nie otwiera organizacji, której One nie ma na liście swojej bramki.
    const p=await probka()
    dopusc(p,p.inna)
    const r=await proba(()=>p.port.zatwierdz(p.sesje.inna,p.refInnej,tak))
    sprawdz(r.kod===403&&p.wpisy(p.sesje.inna)===0,'sama zgoda Genesis nie rozszerza listy One')
  }
  return bledy
}
