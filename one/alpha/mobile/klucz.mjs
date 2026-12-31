import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHmac,randomBytes} from 'node:crypto'

// 32 losowe bajty poza pakietem i bazami. Laboratorium i serwer zakładają je same obok baz (zalozKlucz), a BM_ALPHA_DRAFT_SECRET wskazuje inny plik.
// Bez pliku klucz żyje do zamknięcia serwera: ochrona działa od pierwszego uruchomienia, tylko nie przetrwa jego restartu.
const doZamkniecia=randomBytes(32)
export function zalozKlucz(katalog){
  if(process.env.BM_ALPHA_DRAFT_SECRET)return process.env.BM_ALPHA_DRAFT_SECRET
  const plik=join(katalog,'szkice.klucz')
  try{writeFileSync(plik,randomBytes(32),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
  return plik
}
// Zawodnik chroni nim niezapisany bieg, a zawodnik i trener pola formularza po utracie sesji (szkic-pol.mjs). Klucz jest osobny dla konta, klubu i roli.
export function kluczSzkicu(k,rewizja,plik=process.env.BM_ALPHA_DRAFT_SECRET){
  if(!k?.konto||!k.org||!['zawodnik','trener'].includes(k.rola)||rewizja==null||k.rewizja!==rewizja)
    throw Object.assign(Error('Brak dostępu'),{kod:403})
  const secret=plik?readFileSync(plik):doZamkniecia
  if(secret.length!==32)throw Object.assign(Error('Nieprawidłowa konfiguracja'),{kod:503})
  const owner=JSON.stringify(['one-szkic-1-',k.org,k.konto,k.rola])
  return {owner,kod:createHmac('sha256',secret).update(owner).digest('hex').slice(0,32)}
}
