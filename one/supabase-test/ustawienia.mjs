import {readFileSync} from 'node:fs'
import {wymagaj} from '../genesis/zdarzenia.mjs'

// Docelowe ustawienia logowania pustego projektu testowego. Konta zakłada wyłącznie operator, bo Beta jest zamknięta.
// Każde ustawienie ma powód. Raport pokazuje różnice, więc ręczna zmiana w panelu nie przejdzie niezauważona.
export const LOGOWANIE={
  disable_signup:true,                                 // zamknięta Beta: nikt nie założy konta sam
  external_email_enabled:true,                         // tak loguje się dziś każdy użytkownik BiegaMy.run
  external_phone_enabled:false,
  external_anonymous_users_enabled:false,              // One i tak odrzuca konta anonimowe
  mailer_autoconfirm:false,
  mailer_allow_unverified_email_sign_ins:false,
  mailer_secure_email_change_enabled:true,             // zmianę adresu potwierdzają obie skrzynki
  jwt_exp:3600,                                        // One odrzuca żetony ważne dłużej niż godzinę
  password_min_length:10,
  refresh_token_rotation_enabled:true,                 // skradziony żeton odświeżania zamyka całą sesję
  security_refresh_token_reuse_interval:10,
  security_manual_linking_enabled:false,               // nikt nie dopnie cudzej tożsamości do konta
  mfa_totp_enroll_enabled:true,                        // trener i właściciel logują się z drugim składnikiem
  mfa_totp_verify_enabled:true
}
export const ZAMKNIECIE=readFileSync(new URL('zamkniecie.sql',import.meta.url),'utf8')
export const adresy=strona=>({site_url:strona,uri_allow_list:strona+'/genesis'})

export async function przygotuj(k,{strona='https://test.one.biegamy.run',pisz=()=>{},czekaj=ms=>new Promise(r=>setTimeout(r,ms)),prob=30}={}){
  const projekt=await k.zarzadzaj('')
  wymagaj(/one/i.test(projekt.name??''),409,'Projekt "'+projekt.name+'" nie wygląda na testowy projekt One. Nazwij go na przykład biegamy-one-test.')
  for(let i=0;;i++){
    const zdrowie=await k.zarzadzaj('/health?services=auth,db,rest')
    if(zdrowie.every(u=>u.status==='ACTIVE_HEALTHY'||u.healthy===true))break
    wymagaj(i<prob,504,'Projekt jeszcze się uruchamia. Spróbuj za kilka minut.')
    await czekaj(10000)
  }
  pisz('projekt '+k.projekt+' działa')
  // Zamknięcie zaczyna się od sprawdzenia, że projekt jest pusty. Na niepustym cała transakcja się cofa.
  await k.sql(ZAMKNIECIE)
  pisz('baza projektu zamknięta')
  const cel={...LOGOWANIE,...adresy(strona)}
  await k.zarzadzaj('/config/auth',{metoda:'PATCH',tresc:cel})
  const roznice=await porownaj(k,strona)
  wymagaj(!roznice.length,502,'Ustawienia logowania się nie zapisały: '+roznice.map(r=>r.pole).join(', '))
  pisz('ustawienia logowania zapisane i odczytane')
  const {publiczny}=await k.klucze()
  return {wydawca:k.wydawca,klucz:publiczny,sprawdzanie:'wydawca',strona}
}
export async function porownaj(k,strona){
  const jest=await k.zarzadzaj('/config/auth')
  return Object.entries({...LOGOWANIE,...adresy(strona)}).filter(([pole,ma])=>jest[pole]!==ma).map(([pole,ma])=>({pole,ma,jest:jest[pole]??null}))
}
