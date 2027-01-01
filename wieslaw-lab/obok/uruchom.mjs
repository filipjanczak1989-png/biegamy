// Wiesław obok uruchomionego One. Osobny proces, osobny katalog danych, domyślnie wyłączony i bez modelu (symulator, zero kosztów).
//   node obok/uruchom.mjs --one http://127.0.0.1:PORT [--osoby ania,ela] [--katalog <folder>] [--tryb pisze|pisze-glos|rozmowa] [--bez-sprzetu] [--atrapa-czytnika]
// Próbne One wpuszcza wymyślone osoby bez hasła. Prawdziwe logowanie opisuje KONTRAKT.md, punkt 1: numer sesji podaje wtedy One, nie ten plik.
import {readFileSync} from 'node:fs'
import {serve} from '../lets-talk/server.mjs'
import {widok} from '../wieslaw-4/serwer.mjs'
import {pamiecHttp} from '../one-button-3/serwer.mjs'
import {plikiReguly} from '../ochrona-9/serwer.mjs'
import {zbudujPomocnika} from '../pomocnik/silnik.mjs'
import {drzwi,wejscieProbne} from './drzwi.mjs'
import {obokOne,zrodloZeSladem} from './most.mjs'
import {join} from 'node:path'
import {mkdirSync} from 'node:fs'
const plik=n=>readFileSync(new URL(n,import.meta.url)),OPERACJE=['stan','wlacz','wylacz','dane','sprawdz','usun-wszystko']
// Polecenia paska. Żadne nie dotyka One.
export const obokHttp=()=>async({account,co,wartosc,potwierdzam},app)=>{
  const o=app.open(account).obok;if(!OPERACJE.includes(co))throw Error()
  if(co==='stan'){if(!o.stan().ochrona.znana||o.stan().ochrona.aktywna)await o.odswiez();return o.stan()}
  if(co==='wlacz')return o.wlacz();if(co==='wylacz')return o.wylacz({pamiec:wartosc==='usun'?'usun':'zostaw'});if(co==='dane')return o.ustawDane(wartosc===true);if(co==='sprawdz')return o.sprawdzProsbe()
  if(potwierdzam!==true)throw Error();return o.usunWszystko()
}
// Strony rozmowy z paskiem. Pliki widoku zostają takie, jakie są; dochodzą dwa znaczniki i nazwy osób. extra/index: widok Astry II (../lets-talk/server.mjs, ten sam kontrakt).
export function strony({osoby,bezSprzetu=false,extra=null,index='/technika.html'}){
  const {pliki}=widok({proba:bezSprzetu,technika:true});for(const [k,v] of plikiReguly())pliki.set(k,v);for(const [k,v] of extra??[])pliki.set(k,v)
  const nazwy=osoby.map(n=>'<option value="'+n+'">'+n+'</option>').join('')
  for(const [k,v] of pliki)if(k.endsWith('.html'))pliki.set(k,Buffer.from(v.toString().replace('<meta name="lab"','<meta name="ochrona9" content="tak"><link rel="stylesheet" href="/pasek.css"><script type="module" src="/pasek.mjs"></script><meta name="lab"').replace(/(<select[^>]*id="konto"[^>]*>)[\s\S]*?(<\/select>)/,'$1'+nazwy+'$2')))
  // Widok zna z góry dwie próbne nazwy. Tu konta pochodzą z One, więc lista jest podana wprost.
  for(const k of ['/rozmowa3.mjs','/pamiec.mjs']){const v=pliki.get(k);if(v)pliki.set(k,Buffer.from(v.toString().replaceAll("['filip','kasia']",JSON.stringify(osoby))))}
  const r=pliki.get('/rozmowa3.mjs').toString();pliki.set('/rozmowa3.mjs',Buffer.from(r+"\naddEventListener('wieslaw:wylaczony',()=>{s.uniewaznij('uzytkownik');l.przerwij()})\n"))
  // Widok Astry II: ta sama jedna linia, którą dopisze u siebie (KONTRAKT.md, punkt 6). Jej plik na dysku zostaje nietknięty.
  const v=pliki.get('/view.mjs');if(v&&/function resetAudio\(/.test(v))pliki.set('/view.mjs',Buffer.from(v.toString()+"\naddEventListener('wieslaw:wylaczony',()=>{resetAudio();controller.zakoncz('uzytkownik')})\n"))
  pliki.set('/pasek.mjs',plik('./pasek.mjs'));pliki.set('/pasek.css',plik('./pasek.css'));return {pliki,index}
}
export async function uruchom({one,osoby=['ania'],sesje=null,katalog=null,tryb='pisze',bezSprzetu=false,atrapaCzytnika=false,model=null,widok2=null,zegar=Date.now}){
  if(katalog)mkdirSync(katalog,{recursive:true,mode:0o700})
  const d={};for(const n of osoby)d[n]=drzwi({adres:one,sesja:sesje?.[n]??await wejscieProbne(one,n)})
  const p=zbudujPomocnika({katalog,engine:model,atrapaCzytnika,owin:zrodloZeSladem,zegar}),app=await obokOne({osoby:d,p,plik:katalog?join(katalog,'wybor.sqlite'):':memory:'}),{pliki,index}=strony({osoby,bezSprzetu,...widok2})
  return {app,p,server:serve(app,{extra:pliki,index,tryb,routes:new Map([['/memory',pamiecHttp()],['/obok',obokHttp()]])})}
}
if(import.meta.main){
  delete process.env.ANTHROPIC_API_KEY
  const a=process.argv.slice(2),w=n=>a.includes(n)?a[a.indexOf(n)+1]:null,one=w('--one');if(!one)throw Error('Podaj adres One: --one http://127.0.0.1:PORT')
  const {server,app}=await uruchom({one,osoby:(w('--osoby')??'ania,ela').split(','),katalog:w('--katalog'),tryb:['pisze','pisze-glos','rozmowa'].includes(w('--tryb'))?w('--tryb'):'pisze',bezSprzetu:a.includes('--bez-sprzetu'),atrapaCzytnika:a.includes('--atrapa-czytnika')})
  server.listen(Number(process.env.WIESLAW_PORT)||0,'127.0.0.1',()=>console.log('Wiesław obok One: http://127.0.0.1:'+server.address().port+' | symulator, bez kosztów | na początku wyłączony'))
  for(const z of ['SIGINT','SIGTERM'])process.once(z,()=>{server.closeAllConnections();server.close();app.close();process.exit(0)})
}
