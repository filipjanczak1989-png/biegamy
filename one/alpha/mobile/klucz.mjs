import {readFileSync} from 'node:fs'
import {createHmac,randomBytes} from 'node:crypto'

// 32 losowe bajty poza pakietem i bazami. zywe/start.mjs zakłada je samo w katalogu studia, a BM_ALPHA_DRAFT_SECRET wskazuje inny plik.
// Bez pliku klucz żyje do zamknięcia serwera: ochrona działa od pierwszego uruchomienia, tylko nie przetrwa jego restartu.
const doZamkniecia=randomBytes(32)
export function kluczSzkicu(k,rewizja,plik=process.env.BM_ALPHA_DRAFT_SECRET){
  if(!k?.konto||!k.org||k.rola!=='zawodnik'||rewizja==null||k.rewizja!==rewizja)
    throw Object.assign(Error('Brak dostępu'),{kod:403})
  const secret=plik?readFileSync(plik):doZamkniecia
  if(secret.length!==32)throw Object.assign(Error('Nieprawidłowa konfiguracja'),{kod:503})
  const owner=JSON.stringify(['one-szkic-1-',k.org,k.konto,k.rola])
  return {owner,kod:createHmac('sha256',secret).update(owner).digest('hex').slice(0,32)}
}
