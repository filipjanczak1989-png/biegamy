import {readFileSync} from 'node:fs'
import {createHmac} from 'node:crypto'

// Alpha laboratoryjna. Operator przechowuje 32 losowe bajty poza pakietem i bazami.
export function kluczSzkicu(k,rewizja,plik=process.env.BM_ALPHA_DRAFT_SECRET){
  if(!k?.konto||!k.org||k.rola!=='zawodnik'||rewizja==null||k.rewizja!==rewizja)
    throw Object.assign(Error('Brak dostępu'),{kod:403})
  if(!plik)throw Object.assign(Error('Brak konfiguracji'),{kod:503})
  const secret=readFileSync(plik)
  if(secret.length!==32)throw Object.assign(Error('Nieprawidłowa konfiguracja'),{kod:503})
  const owner=JSON.stringify(['one-szkic-1-',k.org,k.konto,k.rola])
  return {owner,kod:createHmac('sha256',secret).update(owner).digest('hex').slice(0,32)}
}
