// Logowanie kontem BiegaMy.run w przeglądarce. Adres e-mail i hasło idą wprost do dostawcy logowania.
// Serwer One dostaje tylko podpisany żeton, którego używa raz. Żeton odświeżania zostaje w przeglądarce: w pamięci karty,
// a gdy osoba o to poprosi, na urządzeniu. Tak samo trzyma go BiegaMy.run.
const blad=(tekst,dodatek={})=>Object.assign(Error(tekst),dodatek)
const MAGAZYN='one-konto'
let ostatni=null
async function zapytaj({wydawca,klucz,komputer,serwer},sciezka,tresc,zeton,metoda='POST'){
  let r
  try{
    r=await fetch(wydawca+sciezka,{method:metoda,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',keepalive:true,signal:AbortSignal.timeout(10000),
      headers:{'content-type':'application/json',...(klucz?{apikey:klucz}:{}),...(zeton?{authorization:'Bearer '+zeton}:{})},...(tresc?{body:JSON.stringify(tresc)}:{})})
  }catch{throw blad(serwer?'Nie mogę połączyć się z BiegaMy. Sprawdź internet i połączenie z siecią prywatną.':komputer?'BiegaMy na tym komputerze nie odpowiada. Otwórz BiegaMy Centrum i uruchom je ponownie.':'Logowanie BiegaMy.run nie odpowiada. Spróbuj za chwilę.')}
  const w=r.status===204?null:await r.json().catch(()=>null)
  // Konta na tym komputerze same mówią po polsku, co się stało, na przykład ile trzeba odczekać.
  if(!r.ok&&komputer)throw blad(w?.msg||'Nie udało się. Spróbuj ponownie.',{odmowa:[400,401,403].includes(r.status),status:r.status,powod:w?.error_code})
  if(!r.ok)throw blad(w?.error_code==='invalid_credentials'?'Nieprawidłowy e-mail lub hasło.':w?.error_code==='mfa_verification_failed'?'Nieprawidłowy kod z aplikacji.':
    r.status===429?'Za dużo prób. Odczekaj chwilę.':'Logowanie BiegaMy.run odmówiło. Spróbuj ponownie.',{odmowa:[400,401,403].includes(r.status),status:r.status,powod:w?.error_code})
  if(w?.access_token)ostatni={zeton:w.access_token,do:Date.now()+w.expires_in*1000-30000}
  return w
}
const potwierdzone=f=>f.factor_type==='totp'&&f.status==='verified'
// BiegaMy.run prosi trenerów o dwa urządzenia. Kod pasuje tylko do swojego, więc pytamy o każde po kolei.
async function sprawdzKod(d,urzadzenia,kod,zeton){
  for(const [i,f] of urzadzenia.entries()){
    const adres='/factors/'+encodeURIComponent(f.id)
    try{return await zapytaj(d,adres+'/verify',{challenge_id:(await zapytaj(d,adres+'/challenge',{},zeton)).id,code:kod.replace(/\s/g,'')},zeton)}
    catch(e){if(e.powod!=='mfa_verification_failed'||i===urzadzenia.length-1)throw e}
  }
  throw blad('To konto nie ma jeszcze aplikacji z kodami.')
}
// Połączony telefon z laboratorium nie zna e-maila, hasła ani kodu. Dowód wydaje mu serwer, bo wie z ciasteczka, czyje to urządzenie.
async function dowodTelefonu(){
  let r
  try{r=await fetch('/para/dowod',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{'content-type':'application/json'},body:'{}'})}
  catch{throw blad('Komputer z BiegaMy nie odpowiada. Spróbuj za chwilę.')}
  if([401,403].includes(r.status))return null
  if(!r.ok)throw blad('Komputer z BiegaMy nie odpowiada. Spróbuj za chwilę.',{status:r.status})
  return {dowod:(await r.json()).dowod,nazwa:''}
}
export async function dowodBiegaMy(d,{email,haslo,kod='',zapamietaj=false}={}){
  if(d.parowanie){
    const w=await dowodTelefonu()
    if(!w)throw blad('Ten telefon nie jest już połączony. Połącz go jeszcze raz kodem z komputera.',{odmowa:true})
    return {...w,odswiezenie:'telefon',zakoncz:async()=>{}}
  }
  const przed=ostatni
  let s=await zapytaj(d,'/token?grant_type=password',{email:email.trim().toLowerCase(),password:haslo,...(zapamietaj?{zapamietaj}:{})})
  const urzadzenia=(s.user?.factors??[]).filter(potwierdzone),nazwa=s.user?.user_metadata?.full_name??''
  // Ta sesja mogła służyć tylko do potwierdzenia osoby. Po jej zamknięciu wraca poprzednia.
  const zakoncz=()=>{const z=s.access_token;if(ostatni?.zeton===z)ostatni=przed;return zapytaj(d,'/logout?scope=local',{},z).catch(()=>{})}
  if(urzadzenia.length){
    if(!kod.trim()){
      await zakoncz()
      throw blad('To konto ma drugi składnik. Podaj kod z aplikacji.',{kodPotrzebny:true})
    }
    try{
      s=await sprawdzKod(d,urzadzenia,kod,s.access_token)
    }catch(e){
      await zakoncz()
      throw e
    }
  }
  return {dowod:s.access_token,odswiezenie:s.refresh_token,zakoncz,nazwa}
}

const tresc=zeton=>{try{return JSON.parse(atob(zeton.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch{return {}}}
const wydany=zeton=>tresc(zeton).iat??0,poziom=zeton=>tresc(zeton).aal??null

// Zablokowane dane stron rzucają wyjątek. Wtedy logowanie działa, tylko nie przeżywa przeładowania.
const magazyny=()=>{try{return [sessionStorage,localStorage]}catch{return []}}
// Pod dawnym adresem BiegaMy.run leży sesja starej aplikacji, zapisana przez supabase-js. One używa jej w tym samym miejscu i kształcie.
// Dlatego w dniu przejścia nikt nie wpisuje hasła, a po powrocie do starej aplikacji nadal jest zalogowany.
const DAWNA=/^sb-[a-z0-9]+-auth-token$/,kluczDawnej=d=>'sb-'+new URL(d.wydawca).hostname.split('.')[0]+'-auth-token'
const odczyt=(m,k)=>{try{return JSON.parse(m.getItem(k))}catch{return null}}
function gdzie(d){
  const [karta,urzadzenie]=magazyny(),m=[karta,urzadzenie].find(m=>m?.getItem(MAGAZYN))
  if(m)return {zeton:()=>m.getItem(MAGAZYN),zapisz:s=>m.setItem(MAGAZYN,s.refresh_token),magazyn:m}
  const k=urzadzenie&&(d?[kluczDawnej(d)]:Object.keys(urzadzenie).filter(k=>DAWNA.test(k))).find(k=>typeof odczyt(urzadzenie,k)?.refresh_token==='string')
  return k&&{zeton:()=>odczyt(urzadzenie,k)?.refresh_token,zapisz:s=>urzadzenie.setItem(k,JSON.stringify({...odczyt(urzadzenie,k),...s})),magazyn:urzadzenie}
}
export const pamiec={
  jest:()=>!!gdzie(),
  // „Zapamiętaj mnie”: osoba uznała to urządzenie za swoje.
  naStale:()=>{const m=gdzie()?.magazyn;return !!m&&m===magazyny()[1]},
  zapisz(odswiezenie,trwale){
    const czyszczenie=pamiec.usun()
    const [karta,urzadzenie]=magazyny()
    const gdzieTeraz=trwale?urzadzenie:karta
    gdzieTeraz?.setItem(MAGAZYN,odswiezenie)
    // Chwila wydania dowodu, którym właśnie weszliśmy. Kto w tej samej sekundzie otworzył „Moje konto”, dostawał jednakowy dowód i wracał do logowania.
    if(ostatni)gdzieTeraz?.setItem(MAGAZYN+'-wydany',String(wydany(ostatni.zeton)))
    return czyszczenie
  },
  usun(){
    const czyszczenie=globalThis.document?.querySelector?.('meta[name=one-plan-alpha]')?
      import('/bez-internetu.mjs').then(m=>m.usunPlan()).catch(()=>false):undefined
    // Razem z logowaniem znika plan do czytania bez internetu (bez-internetu.mjs).
    for(const m of magazyny())for(const k of [MAGAZYN,MAGAZYN+'-wydany','one-plan-bez-internetu'])m.removeItem(k)
    const urzadzenie=magazyny()[1]
    for(const k of Object.keys(urzadzenie??{}).filter(k=>DAWNA.test(k)))urzadzenie.removeItem(k)
    return czyszczenie
  }
}
// Świeży dowód bez hasła albo null, gdy sesji w BiegaMy.run już nie ma. Żeton odświeżania zmienia się przy każdym
// użyciu, więc karty czekają na siebie: dwie naraz ze starym żetonem dostawca uznałby za kradzież i zamknął sesję.
export const swiezyDowod=d=>d.parowanie?dowodTelefonu().then(w=>w??(pamiec.usun(),null)):navigator.locks.request(MAGAZYN,async()=>{
  // Dwa żetony z tej samej sekundy mają identyczną treść, a One każdego dowodu używa raz. Po szybkim przeładowaniu
  // czekamy więc na następną sekundę.
  for(let proba=0;proba<3;proba++){
    const m=gdzie(d)
    if(!m)return null
    let s
    try{s=await zapytaj(d,'/token?grant_type=refresh_token',{refresh_token:m.zeton()})}
    catch(e){
      if(!e.odmowa)throw e
      pamiec.usun()
      return null
    }
    // W trakcie osoba mogła się wylogować. Wtedy niczego już nie zapisujemy.
    if(!m.zeton())return null
    const czas=wydany(s.access_token),poprzedni=Number(m.magazyn.getItem(MAGAZYN+'-wydany'))
    m.zapisz(s)
    m.magazyn.setItem(MAGAZYN+'-wydany',String(czas))
    if(czas>poprzedni)return {dowod:s.access_token,nazwa:s.user?.user_metadata?.full_name??''}
    await new Promise(r=>setTimeout(r,1100))
  }
  throw blad('Logowanie BiegaMy.run nie odpowiada. Spróbuj za chwilę.')
})
// Drugi składnik włącza, sprawdza i usuwa ten sam moduł co w BiegaMy.run (js/mfa.mjs). Zna on bibliotekę Supabase, więc dostaje te same
// polecenia. Sekret widzi tylko osoba i dostawca logowania. Potwierdzony kod podnosi poziom trwającej sesji, a nowy żeton idzie do poKodzie.
export function drugiSkladnik(d,{poKodzie=()=>{}}={}){
  const biezacy=async()=>{
    if(!(ostatni?.do>Date.now())&&!await swiezyDowod(d))throw blad('Sesja w BiegaMy.run została zamknięta. Zaloguj się ponownie.')
    return ostatni.zeton
  }
  const pytanie=async(sciezka,tresc,metoda)=>zapytaj(d,sciezka,tresc,await biezacy(),metoda)
  const urzadzenia=async()=>(await pytanie('/user',null,'GET')).factors??[]
  const potwierdz=async(lista,kod)=>{
    const s=await sprawdzKod(d,lista,kod,await biezacy())
    await navigator.locks.request(MAGAZYN,()=>gdzie(d)?.zapisz(s))
    // Dowód bierzemy z odświeżenia, bo ono pilnuje, żeby dwa żetony z tej samej sekundy nie były jednakowe.
    await poKodzie((await swiezyDowod(d))?.dowod??s.access_token)
    return s
  }
  const wynik=fn=>async q=>{try{return {data:await fn(q),error:null}}catch(e){return {data:null,error:{code:e.powod,message:e.message,status:e.status}}}}
  return {potwierdz:async kod=>potwierdz((await urzadzenia()).filter(potwierdzone),kod),auth:{mfa:{
    getAuthenticatorAssuranceLevel:wynik(async()=>({currentLevel:poziom(await biezacy()),nextLevel:(await urzadzenia()).some(potwierdzone)?'aal2':'aal1'})),
    listFactors:wynik(async()=>({all:await urzadzenia()})),
    async enroll({friendlyName}){
      const w=await wynik(()=>pytanie('/factors',{factor_type:'totp',friendly_name:friendlyName}))()
      if(w.data)w.data.totp.qr_code='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(w.data.totp.qr_code)
      return w
    },
    challenge:wynik(async()=>({id:null})),
    verify:wynik(({factorId,code})=>potwierdz([{id:factorId}],code)),
    unenroll:wynik(({factorId})=>pytanie('/factors/'+encodeURIComponent(factorId),null,'DELETE'))
  }}}
}
// Najpierw znika z tego urządzenia, potem zamykamy sesję u dostawcy.
export async function zakonczSesje(d){
  if(d.parowanie)return pamiec.usun()
  const odswiezenie=gdzie(d)?.zeton()
  pamiec.usun()
  let zeton=ostatni?.do>Date.now()?ostatni.zeton:null
  ostatni=null
  try{
    if(!zeton&&odswiezenie)zeton=(await zapytaj(d,'/token?grant_type=refresh_token',{refresh_token:odswiezenie})).access_token
    ostatni=null
    if(zeton)await zapytaj(d,'/logout?scope=local',{},zeton)
  }catch{}
}
