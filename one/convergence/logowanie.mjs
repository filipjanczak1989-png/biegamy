// Logowanie kontem BiegaMy.run w przeglądarce. Adres e-mail i hasło idą wprost do dostawcy logowania.
// Serwer One dostaje tylko podpisany żeton, którego używa raz. Niczego nie zapisujemy w przeglądarce.
const blad=(tekst,dodatek={})=>Object.assign(Error(tekst),dodatek)
export async function dowodBiegaMy({wydawca,klucz},{email,haslo,kod=''}){
  async function zapytaj(sciezka,tresc,zeton){
    let r
    try{
      r=await fetch(wydawca+sciezka,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000),
        headers:{'content-type':'application/json',...(klucz?{apikey:klucz}:{}),...(zeton?{authorization:'Bearer '+zeton}:{})},body:JSON.stringify(tresc)})
    }catch{throw blad('Logowanie BiegaMy.run nie odpowiada. Spróbuj za chwilę.')}
    const w=r.status===204?null:await r.json().catch(()=>null)
    if(!r.ok)throw blad(w?.error_code==='invalid_credentials'?'Nieprawidłowy e-mail lub hasło.':w?.error_code==='mfa_verification_failed'?'Nieprawidłowy kod z aplikacji.':
      r.status===429?'Za dużo prób. Odczekaj chwilę.':'Logowanie BiegaMy.run odmówiło. Spróbuj ponownie.')
    return w
  }
  const s=await zapytaj('/token?grant_type=password',{email:email.trim().toLowerCase(),password:haslo})
  let zeton=s.access_token
  // Sesja pomocnicza służy tylko do wydania żetonu. Zamykamy ją, nie ruszając sesji w BiegaMy.run.
  const zakoncz=()=>zapytaj('/logout?scope=local',{},zeton).catch(()=>{})
  const czynnik=s.user?.factors?.find(f=>f.factor_type==='totp'&&f.status==='verified')
  if(czynnik){
    if(!kod.trim()){
      await zakoncz()
      throw blad('To konto ma drugi składnik. Podaj kod z aplikacji.',{kodPotrzebny:true})
    }
    try{
      const w=await zapytaj('/factors/'+encodeURIComponent(czynnik.id)+'/challenge',{},zeton)
      zeton=(await zapytaj('/factors/'+encodeURIComponent(czynnik.id)+'/verify',{challenge_id:w.id,code:kod.replace(/\s/g,'')},zeton)).access_token
    }catch(e){
      await zakoncz()
      throw e
    }
  }
  return {dowod:zeton,zakoncz,nazwa:s.user?.user_metadata?.full_name??''}
}
