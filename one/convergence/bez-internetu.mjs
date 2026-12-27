// Plan zawodnika do przeczytania bez internetu. Leży na urządzeniu tylko wtedy, gdy osoba sama to włączyła w Moim koncie, i znika razem
// z zapamiętanym logowaniem (logowanie.mjs), na innym koncie, po wyłączeniu i po dwóch tygodniach bez odświeżenia.
// Zapisujemy rodzaj treningu, dystans albo czas, odcinki i to, że trening jest zrobiony. Nic więcej: bez wyników, ocen, pomiarów, wiadomości
// i słów trenera. Zasady: PWA.md.
const KLUCZ='one-plan-bez-internetu',DOBA=86400000,DNI=14,SWIEZY=60000,LIMIT=60000
const magazyn=()=>{try{
  if(globalThis.document?.documentElement?.hasAttribute?.('data-alpha-offline')||globalThis.document?.querySelector?.('meta[name=one-alpha]'))return null
  return localStorage}catch{return null}}
function odczyt(){
  try{
    const w=JSON.parse(magazyn()?.getItem(KLUCZ))
    return w?.w===1&&typeof w.konto==='string'?w:null
  }catch{return null}
}
function zapis(w){
  const t=JSON.stringify(w)
  if(t.length>LIMIT)return false
  try{magazyn().setItem(KLUCZ,t);return true}catch{return false}
}
export const usunPlan=()=>{try{magazyn()?.removeItem(KLUCZ)}catch{}}
export const wlaczony=konto=>odczyt()?.konto===konto
export const wlacz=konto=>zapis({w:1,konto})
// Inna osoba na tym samym urządzeniu: ślad po poprzedniej znika, zanim cokolwiek zobaczy.
export const tylkoDla=konto=>{const w=odczyt();if(w&&w.konto!==konto)usunPlan()}
const dzien=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)

export async function odswiezPlan({konto,org,nazwa},api,{teraz=Date.now(),odcinki=()=>import('/odcinki.mjs')}={}){
  tylkoDla(konto)
  const w=odczyt()
  if(!w||w.plan?.org===org&&teraz-w.plan.zapisano<SWIEZY&&teraz>=w.plan.zapisano)return false
  const {celBiegu,czasPlanu,rozpisz}=await odcinki(),od=dzien(teraz),koniec=dodaj(od,DNI-1),dni=Object.fromEntries(Array.from({length:DNI},(_,i)=>[dodaj(od,i),[]]))
  const pierwszy=await api('tydzienPlanu',{}),tygodnie=[pierwszy]
  for(let t=dodaj(pierwszy.od,7);t<=koniec;t=dodaj(t,7))tygodnie.push(await api('tydzienPlanu',{od:t}))
  for(const j of tygodnie.flatMap(t=>t.jednostki))dni[j.data]?.push({co:[j.typ,j.minuty?j.minuty+' min':celBiegu(j.metry,czasPlanu(j))].filter(Boolean).join(' · '),
    ...(j.odcinki?{odcinki:rozpisz(j.odcinki).opis}:{}),...(j.opis?{opis:true}:{}),...(j.stan==='wykonany'?{zrobione:true}:{})})
  // Osoba mogła to w międzyczasie wyłączyć albo wyjść.
  return wlaczony(konto)&&zapis({w:1,konto,plan:{org,klub:nazwa,zapisano:teraz,dni}})
}
export function czytajPlan(teraz=Date.now()){
  const p=odczyt()?.plan
  if(!p)return null
  if(!Number.isFinite(p.zapisano)||teraz-p.zapisano>DNI*DOBA||p.zapisano-teraz>DOBA){usunPlan();return null}
  return {klub:p.klub,zapisano:p.zapisano,dni:Object.entries(p.dni).filter(([d])=>d>=dzien(teraz)).sort(([a],[b])=>a<b?-1:1)}
}
