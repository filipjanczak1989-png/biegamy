// Logowanie kontem BiegaMy.run w przeglądarce. Adres e-mail i hasło idą wprost do dostawcy logowania.
// Serwer One dostaje tylko podpisany żeton, którego używa raz. Żeton odświeżania zostaje w przeglądarce: w pamięci karty,
// a gdy osoba o to poprosi, na urządzeniu. Tak samo trzyma go BiegaMy.run.
const blad=(tekst,dodatek={})=>Object.assign(Error(tekst),dodatek)
const MAGAZYN='one-konto'
let ostatni=null
async function zapytaj({wydawca,klucz},sciezka,tresc,zeton){
  let r
  try{
    r=await fetch(wydawca+sciezka,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',keepalive:true,signal:AbortSignal.timeout(10000),
      headers:{'content-type':'application/json',...(klucz?{apikey:klucz}:{}),...(zeton?{authorization:'Bearer '+zeton}:{})},body:JSON.stringify(tresc)})
  }catch{throw blad('Logowanie BiegaMy.run nie odpowiada. Spróbuj za chwilę.')}
  const w=r.status===204?null:await r.json().catch(()=>null)
  if(!r.ok)throw blad(w?.error_code==='invalid_credentials'?'Nieprawidłowy e-mail lub hasło.':w?.error_code==='mfa_verification_failed'?'Nieprawidłowy kod z aplikacji.':
    r.status===429?'Za dużo prób. Odczekaj chwilę.':'Logowanie BiegaMy.run odmówiło. Spróbuj ponownie.',{odmowa:[400,401,403].includes(r.status)})
  if(w?.access_token)ostatni={zeton:w.access_token,do:Date.now()+w.expires_in*1000-30000}
  return w
}
export async function dowodBiegaMy(d,{email,haslo,kod=''}){
  let s=await zapytaj(d,'/token?grant_type=password',{email:email.trim().toLowerCase(),password:haslo})
  const czynnik=s.user?.factors?.find(f=>f.factor_type==='totp'&&f.status==='verified'),nazwa=s.user?.user_metadata?.full_name??''
  const zakoncz=()=>zapytaj(d,'/logout?scope=local',{},s.access_token).catch(()=>{})
  if(czynnik){
    if(!kod.trim()){
      await zakoncz()
      throw blad('To konto ma drugi składnik. Podaj kod z aplikacji.',{kodPotrzebny:true})
    }
    try{
      const w=await zapytaj(d,'/factors/'+encodeURIComponent(czynnik.id)+'/challenge',{},s.access_token)
      s=await zapytaj(d,'/factors/'+encodeURIComponent(czynnik.id)+'/verify',{challenge_id:w.id,code:kod.replace(/\s/g,'')},s.access_token)
    }catch(e){
      await zakoncz()
      throw e
    }
  }
  return {dowod:s.access_token,odswiezenie:s.refresh_token,zakoncz,nazwa}
}

const wydany=zeton=>{try{return JSON.parse(atob(zeton.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).iat}catch{return 0}}

// Zablokowane dane stron rzucają wyjątek. Wtedy logowanie działa, tylko nie przeżywa przeładowania.
const magazyny=()=>{try{return [sessionStorage,localStorage]}catch{return []}}
const gdzie=()=>magazyny().find(m=>m.getItem(MAGAZYN))
export const pamiec={
  jest:()=>!!gdzie(),
  zapisz(odswiezenie,trwale){
    pamiec.usun()
    const [karta,urzadzenie]=magazyny()
    ;(trwale?urzadzenie:karta)?.setItem(MAGAZYN,odswiezenie)
  },
  usun(){for(const m of magazyny()){m.removeItem(MAGAZYN);m.removeItem(MAGAZYN+'-wydany')}}
}
// Świeży dowód bez hasła albo null, gdy sesji w BiegaMy.run już nie ma. Żeton odświeżania zmienia się przy każdym
// użyciu, więc karty czekają na siebie: dwie naraz ze starym żetonem dostawca uznałby za kradzież i zamknął sesję.
export const swiezyDowod=d=>navigator.locks.request(MAGAZYN,async()=>{
  // Dwa żetony z tej samej sekundy mają identyczną treść, a One każdego dowodu używa raz. Po szybkim przeładowaniu
  // czekamy więc na następną sekundę.
  for(let proba=0;proba<3;proba++){
    const m=gdzie()
    if(!m)return null
    let s
    try{s=await zapytaj(d,'/token?grant_type=refresh_token',{refresh_token:m.getItem(MAGAZYN)})}
    catch(e){
      if(!e.odmowa)throw e
      pamiec.usun()
      return null
    }
    // W trakcie osoba mogła się wylogować. Wtedy niczego już nie zapisujemy.
    if(!m.getItem(MAGAZYN))return null
    const czas=wydany(s.access_token),poprzedni=Number(m.getItem(MAGAZYN+'-wydany'))
    m.setItem(MAGAZYN,s.refresh_token)
    m.setItem(MAGAZYN+'-wydany',String(czas))
    if(czas>poprzedni)return {dowod:s.access_token,nazwa:s.user?.user_metadata?.full_name??''}
    await new Promise(r=>setTimeout(r,1100))
  }
  throw blad('Logowanie BiegaMy.run nie odpowiada. Spróbuj za chwilę.')
})
// Najpierw znika z tego urządzenia, potem zamykamy sesję u dostawcy.
export async function zakonczSesje(d){
  const odswiezenie=gdzie()?.getItem(MAGAZYN)
  pamiec.usun()
  let zeton=ostatni?.do>Date.now()?ostatni.zeton:null
  ostatni=null
  try{
    if(!zeton&&odswiezenie)zeton=(await zapytaj(d,'/token?grant_type=refresh_token',{refresh_token:odswiezenie})).access_token
    ostatni=null
    if(zeton)await zapytaj(d,'/logout?scope=local',{},zeton)
  }catch{}
}
