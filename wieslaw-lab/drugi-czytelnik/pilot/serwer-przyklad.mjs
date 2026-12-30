// Przykład uruchomienia adaptera backendu na serwerze (docelowo Oracle Cloud). Nie jest częścią pilotażu i nie startuje sam.
// Klucz: zmienna środowiska ANTHROPIC_API_KEY z magazynu sekretów serwera. Token klientów: WIESLAW_BACKEND_TOKEN (tymczasowo, do zastąpienia sesją One).
//   WIESLAW_LAB_PLATNE=tak-place PORT=8787 node serwer-przyklad.mjs
import {createServer} from 'node:http'
import {timingSafeEqual} from 'node:crypto'
import {obslugaDrugiegoCzytelnika} from '../backend.mjs'
import {kasaDzienna} from '../budzet.mjs'
import {transportSDK} from './transport-sdk.mjs'
if(process.env.WIESLAW_LAB_PLATNE!=='tak-place')throw new Error('płatne wywołania wyłączone')
const token=Buffer.from(process.env.WIESLAW_BACKEND_TOKEN??'')
if(token.length<24||!process.env.ANTHROPIC_API_KEY)throw new Error('brak WIESLAW_BACKEND_TOKEN (min. 24 znaki) albo ANTHROPIC_API_KEY w środowisku')
const autoryzuj=req=>{const t=Buffer.from(String(req.headers.authorization??'').replace(/^Bearer /,''));return t.length===token.length&&timingSafeEqual(t,token)?'klient':null}
const obsluga=obslugaDrugiegoCzytelnika({transport:transportSDK({limitCzasu:2500}).transport,kasa:kasaDzienna({limitUSD:Number(process.env.WIESLAW_LIMIT_DZIENNY_USD??0.25)}),autoryzuj,dziennik:w=>console.log(JSON.stringify({czas:new Date().toISOString(),...w}))})
createServer(obsluga).listen(Number(process.env.PORT??8787),'127.0.0.1',()=>console.log('drugi czytelnik słucha na 127.0.0.1:'+(process.env.PORT??8787)+' (TLS i wystawienie na świat po stronie infrastruktury)'))
