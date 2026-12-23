// Czego jeszcze brakuje, zanim zaproszenia trafią do ludzi. Uruchamia je: biegamy-one gotowosc <test|beta>
// Niczego nie zmienia i niczego nie ogłasza. Pełna lista nie jest zgodą: Betę otwiera dyrektor osobnym commitem.
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {Resolver} from 'node:dns/promises'
import {join} from 'node:path'
import tls from 'node:tls'
import {pathToFileURL} from 'node:url'
import {dokumenty} from '../../convergence/dokumenty.mjs'
import {BETA_DOZWOLONA,PRODUKCJA,trybFit} from '../decyzje.mjs'
import {TRYBY} from '../../genesis/zdarzenia.mjs'
import {biezace} from '../wydania.mjs'
import {SRODOWISKA,adresyDomeny,gdzie} from './obsluga.mjs'

const DOBA=86400000
const dzien=ms=>new Date(ms).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'})
// Czysta ocena: fakty z serwera na listę {ok, co, zrob}. Brak odpowiedzi to zawsze brak, nigdy zgoda.
export function ocena(f,teraz=Date.now()){
  const beta=f.srodowisko==='beta',lista=[],dodaj=(ok,co,zrob)=>lista.push({ok:ok===true,co,zrob})
  if(beta){
    dodaj(f.zgoda,'zgoda dyrektora jest w tym wydaniu','osobny commit: BETA_DOZWOLONA w one/hosting/decyzje.mjs')
    dodaj(!!f.wydanie&&f.wydanie===f.naTescie,'to samo wydanie działa na środowisku testowym','biegamy-one wydaj test '+(f.wydanie??'<numer wydania>'))
    dodaj(f.braki?.length===0,'regulamin, polityka prywatności i zgody na dane o zdrowiu są zatwierdzone','do uzupełnienia w one/dokumenty: '+(f.braki??['brak plików']).join('; '))
  }
  const logowanie=f.konfiguracja?.logowanie?.wydawca??''
  dodaj(!!logowanie&&logowanie.includes(PRODUKCJA)===beta,beta?'logowanie kontami BiegaMy.run':'logowanie w osobnym projekcie testowym','instalator z opcją --logowanie i plikiem '+(beta?'logowanie-beta.json':'logowanie-test.json'))
  const s=f.stan
  dodaj(s?.stan==='ok','One działa i nie zgłasza uwag',s?s.uwagi.join('; '):'biegamy-one logi '+f.srodowisko)
  dodaj(!!f.adresy?.length&&f.adresy.every(a=>f.moje.includes(a)),'adres wskazuje na ten serwer','rekord A '+(f.konfiguracja?.domena??'')+' na '+(f.moje?.[0]??'adres serwera')+(f.adresy?.length?', teraz: '+f.adresy.join(', '):''))
  dodaj(f.certyfikat>teraz+7*DOBA&&f.https===200,'HTTPS odpowiada'+(f.certyfikat?', certyfikat ważny do '+dzien(f.certyfikat):''),'systemctl status caddy. Certyfikat pojawia się sam, gdy adres już działa')
  dodaj(teraz-(s?.lustro?.kopie??0)<DOBA&&teraz-(s?.lustro?.swiadek??0)<DOBA,'kopie i świadek usunięć docierają poza serwer','biegamy-one druga-lokalizacja '+f.srodowisko)
  dodaj(teraz-(f.odtworzenie?.czas??0)<90*DOBA,'kopię spoza serwera udało się odtworzyć'+(f.odtworzenie?' '+dzien(f.odtworzenie.czas):''),'biegamy-one proba-odtworzenia '+f.srodowisko)
  dodaj(s?.monitoring,'zewnętrzny monitoring pyta o /zdrowie','ustaw sprawdzanie co minutę w niezależnej usłudze, z powiadomieniem na telefon')
  dodaj(f.ludzie?.operatorzy>0,'jest operator platformy','biegamy-one zapros '+f.srodowisko+', załóż profil, potem biegamy-one operator '+f.srodowisko+' <numer konta>')
  if(beta){
    dodaj(f.ludzie?.organizacje>0,'jest organizacja, do której dołączą testerzy','Moje konto, Nowa organizacja')
    dodaj(f.ludzie?.zgloszenia>1,'zgłoszenia i odwołania mają dwie różne osoby','Moje konto, Moderatorzy: druga osoba z zakresem „Zdjęcia i zgłoszenia”')
    dodaj(f.konfiguracja?.zegarek,'zegarki łączą się przez intervals.icu','biegamy-one zegarek beta')
  }
  dodaj(f.ssh==='no','serwer przyjmuje tylko klucze SSH, bez haseł','PasswordAuthentication no w /etc/ssh/sshd_config, potem systemctl reload ssh')
  dodaj(f.zapora,'zapora jest włączona','instalator bez opcji --bez-zapory, chyba że zaporą zarządza panel dostawcy')
  dodaj(f.poprawki,'poprawki bezpieczeństwa instalują się same','apt install unattended-upgrades')
  dodaj(f.zegar,'zegar serwera jest zsynchronizowany','timedatectl set-ntp true')
  return lista
}
// Tego program nie zobaczy.
export const sam=srodowisko=>['zestaw awaryjny (biegamy-one zestaw '+srodowisko+') i klucz prywatny kopii leżą w menedżerze haseł, a ktoś poza Tobą wie gdzie',
  'umowy powierzenia danych z dostawcą serwera i drugiej lokalizacji są podpisane','automatyczna kopia całego serwera u dostawcy jest wyłączona albo trwa najwyżej dobę',
  'lista „Sprawdzenie na telefonie” z one/hosting/VPS.md przeszła na Androidzie i na iPhonie']
export function raport(f,teraz=Date.now()){
  const lista=ocena(f,teraz),brak=lista.filter(x=>!x.ok).length
  const fit=TRYBY.includes(trybFit(f.srodowisko))
  return {brak,tekst:[f.srodowisko.toUpperCase()+', '+(f.konfiguracja?.domena??'bez adresu')+', wydanie '+(f.wydanie?.slice(0,12)??'brak'),'',
    ...lista.map(x=>x.ok?'  ok    '+x.co:'  BRAK  '+x.co+'\n        → '+x.zrob),'',
    ...(fit?[]:['Biegi z pliku FIT: tylko porównanie z planem. Zapis do dziennika wymaga osobnej decyzji dyrektora.','']),
    'Sprawdź sam:',...sam(f.srodowisko).map(x=>'  - '+x),'',
    brak?'Zostało: '+brak+'.':'Lista jest pełna. '+(f.srodowisko==='beta'?'Zaproszenia: biegamy-one zapros beta <ile>':'Teraz przejdź listę „Sprawdzenie na telefonie”.')].join('\n')}
}

const cicho=fn=>{try{return fn()}catch{return undefined}}
const program=(...a)=>cicho(()=>execFileSync(a[0],a.slice(1),{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:20000}))??''
// Serwery nazw należą do domeny głównej, a One stoi zwykle na jej subdomenie.
async function adresy(domena){
  const u=new Resolver({timeout:3000,tries:2})
  for(let d=domena;d.includes('.');d=d.slice(d.indexOf('.')+1))
    if((await u.resolveNs(d).catch(()=>[])).length)return adresyDomeny(domena,d)
  return []
}
// Prawdziwy certyfikat i odpowiedź pod publiczną nazwą, zapytane na tym serwerze.
export const zapytajHttps=(domena,{port=443,ca}={})=>new Promise(gotowe=>{
  const s=tls.connect({host:'127.0.0.1',port,servername:domena,ca,timeout:10000},()=>{
    const certyfikat=Date.parse(s.getPeerCertificate().valid_to)
    let t=''
    s.setEncoding('utf8').on('data',x=>{t+=x}).on('end',()=>gotowe({certyfikat,https:Number(/^HTTP\/1\.1 (\d+)/.exec(t)?.[1])}))
    s.end('GET /zdrowie HTTP/1.1\r\nHost: '+domena+'\r\nConnection: close\r\n\r\n')
  })
  s.on('error',()=>gotowe({})).on('timeout',()=>{s.destroy();gotowe({})})
})
// Próba instalatora w osobnym katalogu (KORZEN) nie pyta prawdziwego DNS.
export async function fakty(srodowisko,ludzie){
  const g=gdzie(srodowisko),konfiguracja=cicho(()=>JSON.parse(readFileSync(join(g.etc,'konfiguracja.json'),'utf8')))
  const wydanie=s=>cicho(()=>biezace(gdzie(s).baza))
  const stan=await fetch('http://127.0.0.1:'+SRODOWISKA[srodowisko].zdrowie+'/szczegoly',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).catch(()=>null)
  return {srodowisko,konfiguracja,ludzie,stan,zgoda:BETA_DOZWOLONA,wydanie:wydanie(srodowisko),naTescie:wydanie('test'),braki:cicho(()=>dokumenty().braki),
    ...(konfiguracja?await zapytajHttps(konfiguracja.domena):{}),...(process.env.KORZEN?{adresy:['203.0.113.7'],moje:['203.0.113.7']}:{adresy:konfiguracja?await adresy(konfiguracja.domena).catch(()=>[]):[],moje:program('hostname','-I').trim().split(/\s+/).filter(Boolean)}),
    odtworzenie:cicho(()=>JSON.parse(readFileSync(join(g.etc,'proba-odtworzenia.json'),'utf8'))),
    ssh:/^passwordauthentication (\w+)$/m.exec(program('sshd','-T'))?.[1],zapora:/^Status: active/m.test(program('ufw','status')),
    poprawki:existsSync((process.env.KORZEN??'')+'/etc/apt/apt.conf.d/52biegamy-one')&&program('systemctl','is-enabled','unattended-upgrades').trim()==='enabled',
    zegar:program('timedatectl','show','-p','NTPSynchronized','--value').trim()==='yes'}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [srodowisko,ludzie='null']=process.argv.slice(2)
  if(!Object.hasOwn(SRODOWISKA,srodowisko??''))throw Error('Środowisko to test albo beta')
  const w=raport(await fakty(srodowisko,JSON.parse(ludzie)))
  console.log(w.tekst)
  if(w.brak)process.exitCode=1
}
