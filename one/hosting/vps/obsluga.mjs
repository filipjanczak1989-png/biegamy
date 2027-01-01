// Aktualizacja, wycofanie i pliki konfiguracji na serwerze. Łączy wydania.mjs z systemd i Caddy.
// Uruchamia je polecenie biegamy-one, jako root. Zmienne KORZEN i LIMIT_STRONY służą wyłącznie próbom w osobnym katalogu.
import {execFileSync,spawn} from 'node:child_process'
import {Resolver} from 'node:dns/promises'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import https from 'node:https'
import {createServer} from 'node:net'
import {networkInterfaces} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spisKopii,sprawdzKopie} from '../kopie.mjs'
import {kluczKopii} from '../usuniecia.mjs'
import {bezNowychUwag,biezace,cofnij,wdroz} from '../wydania.mjs'
import {MIEJSCA} from '../decyzje.mjs'
import {TRYBY,stronaGlowna} from '../przejscie/strona.mjs'

export const SRODOWISKA={beta:{port:8191,zdrowie:8192},test:{port:8291,zdrowie:8292}}
const R=process.env.KORZEN??''
export const gdzie=s=>({baza:R+'/opt/biegamy-one/'+s,etc:R+'/etc/biegamy-one/'+s,bazy:R+'/var/lib/biegamy-one/'+s+'/bazy',kopie:R+'/var/lib/biegamy-one/'+s+'/kopie',
  stan:R+'/var/lib/biegamy-one-lustro/'+s+'/stan.json',jednostka:'biegamy-one@'+s,uzytkownik:'biegamy-one-'+s})
const czekaj=ms=>new Promise(r=>setTimeout(r,ms)),json=p=>JSON.parse(readFileSync(p,'utf8'))
function zapisz(p,tresc,tryb=0o640){
  writeFileSync(p+'.nowy',tresc,{mode:tryb})
  renameSync(p+'.nowy',p)
}

// Jeden plik Caddy dla wszystkich środowisk. Szablonem jest dokładnie ten Caddyfile, który sprawdza proba.mjs.
// glowna: biegamy.run ze starą aplikacją albo z One. Bez niej plik jest taki jak dotąd.
export function caddyfile(szablon,strony,email,glowna=null){
  const i=szablon.indexOf('{$BIEGAMY_ONE_DOMENA} {')
  if(i<0||!strony.length)throw Error('Nieznany szablon Caddyfile')
  const [ogolne,witryna]=[szablon.slice(0,i),szablon.slice(i)]
  const blok=s=>witryna.replaceAll('{$BIEGAMY_ONE_DOMENA}',s.domena).replaceAll('127.0.0.1:8191','127.0.0.1:'+s.port).replaceAll('127.0.0.1:8192','127.0.0.1:'+s.zdrowie)
  return ogolne.replace('{$BIEGAMY_ONE_EMAIL}',email)+strony.map(blok).join('\n')+(glowna?'\n'+stronaGlowna(blok({...SRODOWISKA.beta,domena:glowna.domena}),glowna):'')
}
const SZABLON=new URL('../Caddyfile',import.meta.url),STRONA=R+'/etc/biegamy-one/strona.json',CADDY=R+'/etc/caddy/Caddyfile'
// Strony wszystkich środowisk, które mają konfigurację, i biegamy.run, jeśli już stoi na tym serwerze.
const srodowiska=()=>Object.keys(SRODOWISKA).map(n=>join(gdzie(n).etc,'konfiguracja.json')).filter(existsSync).map(json)
// Strona dopiero przygotowana nie trafia do Caddy: bez rekordu DNS próbowałby na próżno zdobyć certyfikat.
const plikCaddy=(email,glowna)=>caddyfile(readFileSync(SZABLON,'utf8'),srodowiska(),email,TRYBY.includes(glowna?.tryb)?glowna:null)
export const stronaTeraz=()=>existsSync(STRONA)?json(STRONA):null

// Co naprawdę odpowiada pod adresem biegamy.run, zapytane na tym serwerze, z prawdziwym certyfikatem. Oba tryby poznajemy po /sw.js.
const zapytaj=(domena,sciezka,{port=443,ca}={})=>new Promise((ok,zle)=>https.get({host:'127.0.0.1',port,path:sciezka,servername:domena,ca,timeout:5000,agent:false,headers:{host:domena}},r=>{
  let t=''
  r.setEncoding('utf8').on('data',x=>{t+=x}).on('end',()=>ok({kod:r.statusCode,tresc:t})).on('error',zle)
}).on('error',zle).on('timeout',function(){this.destroy(Error('brak odpowiedzi'))}))
export async function trybStrony(s,adres){
  const [sw,start]=[await zapytaj(s.domena,'/sw.js',adres),await zapytaj(s.domena,'/',adres)]
  if(sw.kod!==200||start.kod!==200)return null
  if(sw.tresc===readFileSync(join(s.stara,'sw.js'),'utf8')&&start.tresc===readFileSync(join(s.stara,'index.html'),'utf8'))return 'stara'
  return sw.tresc===readFileSync(join(s.przejscie,'sw.js'),'utf8')&&(await zapytaj(s.domena,'/zdrowie',adres)).kod===200?'one':null
}
// intervals.icu odsyła osobę pod adres, z którego łączyła zegarek. Oba adresy muszą być wcześniej wpisane w aplikacji intervals.icu.
function adresZegarka(domena,system){
  const p=join(gdzie('beta').etc,'zegarek.json'),powrot='https://'+domena+'/zegarek',z=existsSync(p)?json(p):null
  if(!z||z.powrot===powrot)return
  zapisz(p,JSON.stringify({...z,powrot},null,1)+'\n')
  if(!R)execFileSync('chown',['root:'+gdzie('beta').uzytkownik,p])
  system('restart',gdzie('beta').jednostka)
}
// Pytamy wprost serwery nazw tej domeny, więc zmianę widać od razu, a nie po godzinach. www bywa tylko inną nazwą domeny.
export async function adresyDomeny(nazwa,domena,{zwykly=new Resolver(),port=53}={}){
  const ns=await zwykly.resolveNs(domena),u=new Resolver({timeout:3000,tries:2}),brak=()=>[]
  u.setServers((await Promise.all(ns.map(n=>zwykly.resolve4(n).catch(brak)))).flat().map(a=>a+':'+port))
  if((await u.resolveCname(nazwa).catch(brak)).includes(domena))nazwa=domena
  return (await Promise.all([u.resolve4(nazwa).catch(brak),u.resolve6(nazwa).catch(brak)])).flat()
}
const mojeAdresy=()=>Object.values(networkInterfaces()).flat().filter(a=>!a.internal&&!a.address.startsWith('fe80')).map(a=>a.address)
async function czekajNaDomene(domena,{adresy,moje,ile,co},pisz){
  let bylo=null
  for(const koniec=Date.now()+ile;Date.now()<koniec;await czekaj(co)){
    const teraz=await adresy(domena,domena).catch(()=>[]),obce=teraz.filter(a=>!moje.includes(a))
    if(teraz.length&&!obce.length)return
    if(bylo!==obce.join())pisz('Czekam na zmianę DNS. '+domena+' ma wskazywać tylko na: '+moje.join(' albo ')+(obce.length?'. Zmień albo usuń rekordy: '+obce.join(', '):'. Teraz nie ma żadnego rekordu.'))
    bylo=obce.join()
  }
  throw Error('Domena nadal nie wskazuje na ten serwer. Nic się nie zmieniło, uruchom polecenie jeszcze raz.')
}
// Przełączenie biegamy.run. Nowy plik musi przejść kontrolę Caddy, a strona odpowiedzieć we właściwym trybie. Inaczej sama wraca poprzednia.
// Za pierwszym razem nie ma do czego wracać: domena wskazuje już tutaj, a Caddy sam ponawia prośbę o certyfikat. Czekamy wtedy dłużej.
export async function przelaczStrone(tryb,{system=(...a)=>execFileSync('systemctl',a,{stdio:'pipe'}),adres,dns={},limit=60000,pisz=()=>{}}={}){
  const s=stronaTeraz()
  if(!s)throw Error('Najpierw: biegamy-one strona przygotuj <domena> <commit>')
  if(!TRYBY.includes(tryb))throw Error('Strona główna to stara albo one')
  // Najpierw ta sama strona co dotąd, tylko z tego serwera. One dopiero wtedy, gdy adres i certyfikat już działają.
  const pierwszyRaz=!TRYBY.includes(s.tryb),d={adresy:adresyDomeny,moje:mojeAdresy(),ile:1800000,co:3000,...dns}
  if(pierwszyRaz&&tryb!=='stara')throw Error('Najpierw: biegamy-one strona stara')
  const przed=readFileSync(CADDY,'utf8'),email=/^\temail (\S+)$/m.exec(przed)?.[1]
  const sprawdzony=www=>{
    const tresc=plikCaddy(email,{...s,tryb,www})
    zapisz(CADDY+'.kontrola',tresc,0o644)
    try{execFileSync('caddy',['validate','--config',CADDY+'.kontrola','--adapter','caddyfile'],{stdio:'pipe'})}
    catch{throw Error('Caddy odrzucił nowy plik. Nic się nie zmieniło.')}
    finally{rmSync(CADDY+'.kontrola',{force:true})}
    return tresc
  }
  const postaw=async tresc=>{zapisz(CADDY,tresc,0o644);system('restart','caddy')}
  const dziala=async oczekiwany=>{
    let powod=''
    for(const koniec=Date.now()+limit*(pierwszyRaz?10:1);Date.now()<koniec;await czekaj(500)){
      try{
        if(await trybStrony(s,adres)===oczekiwany)return null
        powod='strona odpowiada inaczej, niż powinna'
      }catch(e){powod=e.message}
    }
    return powod
  }
  sprawdzony(s.www===true)
  if(pierwszyRaz)await czekajNaDomene(s.domena,d,pisz)
  // Adres z www obsługujemy tylko wtedy, gdy też wskazuje na ten serwer. Bez odpowiedzi DNS zostaje tak, jak było.
  const obok=await d.adresy('www.'+s.domena,s.domena).catch(()=>[]),www=obok.length?obok.every(a=>d.moje.includes(a)):s.www===true
  await postaw(sprawdzony(www))
  const powod=await dziala(tryb)
  if(powod===null||pierwszyRaz)zapisz(STRONA,JSON.stringify({...s,tryb,www},null,1)+'\n',0o644)
  if(powod===null){
    adresZegarka(tryb==='one'?s.domena:json(join(gdzie('beta').etc,'konfiguracja.json')).domena,system)
    return {wynik:'przelaczone',domena:s.domena,tryb}
  }
  if(pierwszyRaz){
    pisz('Strona jeszcze nie odpowiada: '+powod+'. Caddy próbuje dalej sam. Jeżeli za kwadrans nadal nic, przywróć poprzednie rekordy DNS.')
    return {wynik:'czeka',domena:s.domena,tryb,powod}
  }
  pisz('Nowa strona nie odpowiada: '+powod+'. Wracam do poprzedniej.')
  await postaw(przed)
  return {wynik:'wycofane',domena:s.domena,tryb:s.tryb,powod}
}
// Konfiguracja usługi. Istniejących ustawień logowania nie nadpisuje pustymi. Zostają też ustawienia wpisane ręcznie: strona zapasowa
// (offline, convergence/PWA.md), moduły (wylaczone, one/moduly.mjs) i strony publiczne (strona, one/tresci/TRESCI.md).
export function konfiguracja(s,{domena,logowanie=null,zegarek=false}){
  const g=gdzie(s),p=join(g.etc,'konfiguracja.json'),stara=existsSync(p)?json(p):{}
  const k={tryb:stara.tryb??(s==='beta'?'beta':'test'),domena,katalog:g.bazy,kopie:g.kopie,lustro:g.stan,...SRODOWISKA[s],logowanie:logowanie??stara.logowanie??null,miejsca:stara.miejsca??MIEJSCA,zegarek:zegarek||stara.zegarek===true,...(stara.offline===false?{offline:false}:{}),...(stara.wylaczone?.length?{wylaczone:stara.wylaczone}:{}),...(stara.strona?{strona:stara.strona}:{})}
  zapisz(p,JSON.stringify(k,null,1)+'\n')
  return k
}

const wolnyPort=async()=>{const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
export function usluga(s,{system=(...a)=>execFileSync('systemctl',a,{stdio:'pipe'}),limitKopii=120000}={}){
  const g=gdzie(s),k=json(join(g.etc,'konfiguracja.json')),klucz=kluczKopii(readFileSync(join(g.etc,'klucz-kopii'),'utf8'))
  // Pliki powstają tu jako root, a usługa działa na swoim koncie.
  const oddaj=(...katalogi)=>{if(!R)execFileSync('chown',['-R',g.uzytkownik+':'+g.uzytkownik,...katalogi.filter(existsSync)])}
  const u={
    stop:async()=>void system('stop',g.jednostka),
    async start(){oddaj(g.bazy,g.kopie);system('start',g.jednostka)},
    async stan(){const r=await fetch('http://127.0.0.1:'+k.zdrowie+'/szczegoly',{signal:AbortSignal.timeout(10000)});return r.json()},
    async kopia(){
      const przed=new Set(spisKopii(g.kopie).map(x=>x.nazwa))
      system('kill','-s','SIGUSR2','--kill-whom=main',g.jednostka)
      for(const koniec=Date.now()+limitKopii;Date.now()<koniec;await czekaj(300)){
        const nowa=spisKopii(g.kopie).find(x=>!przed.has(x.nazwa))
        if(nowa&&sprawdzKopie(nowa.katalog,{klucz}).ok)return nowa
      }
      throw Error('Usługa nie zrobiła kopii')
    }
  }
  // Nowe wydanie na kopii danych, na wolnych portach i bez zegarków.
  async function probaNaKopii(sha,katalog,dotad){
    const plik=join(katalog,'konfiguracja.json'),port=await wolnyPort(),zdrowie=await wolnyPort(),dom=join(g.baza,'wydania',sha)
    writeFileSync(plik,JSON.stringify({...k,katalog,kopie:join(katalog,'kopie'),port,zdrowie,zegarek:false,tajemnice:g.etc}),{mode:0o640})
    oddaj(katalog)
    const wezel=join(dom,'.node/bin/node'),argumenty=['--no-warnings','--max-old-space-size=1024','one/hosting/start.mjs']
    // Własny urząd certyfikatów zna tylko próba instalatora, dla swojego wydawcy logowania.
    const p=spawn(R?wezel:'runuser',R?argumenty:['-u',g.uzytkownik,'--',wezel,...argumenty],{cwd:dom,stdio:['ignore','ignore','pipe'],env:{PATH:process.env.PATH,TZ:'Europe/Warsaw',BIEGAMY_ONE_KONFIGURACJA:plik,
      ...(R&&process.env.NODE_EXTRA_CA_CERTS?{NODE_EXTRA_CA_CERTS:process.env.NODE_EXTRA_CA_CERTS}:{})}})
    let wyszedl=false,bledy=''
    p.stderr.setEncoding('utf8').on('data',x=>{bledy=(bledy+x).slice(-20000)})
    const koniec=once(p,'exit').then(()=>{wyszedl=true})
    try{
      for(const kres=Date.now()+60000;Date.now()<kres&&!wyszedl;await czekaj(300)){
        const w=await fetch('http://127.0.0.1:'+zdrowie+'/szczegoly').then(r=>r.json()).catch(()=>null)
        if(w?.commit===sha&&bezNowychUwag(w,dotad))return true
      }
      // Sam wynik „odrzucone” nic nie mówi. Osoba przy serwerze ma zobaczyć powód.
      if(wyszedl)throw Error(/^\w*Error: (.+)$/m.exec(bledy)?.[1]??bledy.trim().split('\n').at(-1)??'proces zakończył pracę')
      return false
    }finally{
      if(!wyszedl)p.kill('SIGTERM')
      await koniec
    }
  }
  return {g,k,klucz,usluga:u,probaNaKopii}
}
export async function wdrozenie(s,sha,o={}){
  const x=usluga(s,o)
  const w=await wdroz({baza:x.g.baza,sha,bazy:x.g.bazy,kopie:x.g.kopie,usluga:x.usluga,probaNaKopii:x.probaNaKopii,klucz:x.klucz,pisz:o.pisz})
  if(['wdrozone','wycofane'].includes(w.wynik))posprzatajWydania(x.g.baza,w.wynik==='wdrozone'?w.kopia&&sprawdzKopie(join(x.g.kopie,w.kopia),{klucz:x.klucz}).manifest?.commit:null)
  return w
}
// Powrót do poprzedniego wydania: ostatnia kopia zrobiona tuż przed aktualizacją mówi, jakie to było wydanie.
// zDanymi: zgoda na oddanie danych z chwili aktualizacji, gdy nowe wydanie zmieniło bazy.
export async function powrot(s,{zDanymi=false,...o}={}){
  const x=usluga(s,o),teraz=biezace(x.g.baza)
  const kopia=spisKopii(x.g.kopie).findLast(k=>{const w=sprawdzKopie(k.katalog,{klucz:x.klucz});return w.ok&&w.manifest.powod==='przed-aktualizacja'&&w.manifest.commit!==teraz})
  if(!kopia)throw Error('Nie ma kopii sprzed aktualizacji. Nie wiem, do czego wracać.')
  return cofnij({baza:x.g.baza,sha:sprawdzKopie(kopia.katalog,{klucz:x.klucz}).manifest.commit,bazy:x.g.bazy,kopie:x.g.kopie,usluga:x.usluga,kopia:kopia.katalog,zDanymi,probaNaKopii:x.probaNaKopii,klucz:x.klucz,pisz:o.pisz})
}
export function oPowrocie(w){
  if(w.wynik==='zgoda')return 'Poprzednie wydanie nie otworzy obecnych danych, więc potrzebuje tych z chwili aktualizacji: '+new Date(w.daneZ).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'long',timeStyle:'short'})+'. Późniejsze zapisy znikną z aplikacji i zostaną odłożone na serwerze. Konta, zgody, współpraca z trenerem i alarmy zdrowotne zostają bieżące. Nic się jeszcze nie zmieniło. Jeśli tak ma być, dopisz na końcu polecenia: z-danymi. Bez utraty zapisów: poprawka i biegamy-one wydaj.'
  return w.uwaga?'Poprzednie wydanie działa, ale nie zna wszystkich pól w bazach. Do następnej aktualizacji pobranie danych i usunięcie konta czekają. '+w.uwaga:null
}
// Zostaje wydanie działające, poprzednie i jedno najnowsze zapasowe.
function posprzatajWydania(baza,poprzednie){
  const kat=join(baza,'wydania'),teraz=biezace(baza),wszystkie=readdirSync(kat).filter(n=>/^[0-9a-f]{40}$/.test(n)&&n!==teraz&&n!==poprzednie)
  const czas=n=>Number(existsSync(join(kat,n,'.zbudowano'))?readFileSync(join(kat,n,'.zbudowano'),'utf8'):0)
  for(const n of wszystkie.sort((a,b)=>czas(b)-czas(a)).slice(1))rmSync(join(kat,n),{recursive:true,force:true})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [co,s,...a]=process.argv.slice(2)
  if(!Object.hasOwn(SRODOWISKA,s??''))throw Error('Środowisko to test albo beta')
  const wynik=x=>console.log(JSON.stringify(x,null,1)),zla=w=>{if(['odrzucone','wycofane','nieudane','czeka','zgoda'].includes(w.wynik))process.exitCode=1;return w}
  if(co==='wdroz')wynik(zla(await wdrozenie(s,a[0],{pisz:x=>console.error(x)})))
  else if(co==='cofnij'){
    if(a[0]&&a[0]!=='z-danymi')throw Error('Po nazwie środowiska może stać tylko: z-danymi')
    const w=zla(await powrot(s,{zDanymi:a[0]==='z-danymi',pisz:x=>console.error(x)})),t=oPowrocie(w)
    wynik(w)
    if(t)console.error(t)
  }
  else if(co==='kopia')wynik((await usluga(s).usluga.kopia()).nazwa)
  else if(co==='konfiguruj'){
    const [domena,logowanie]=a
    mkdirSync(gdzie(s).etc,{recursive:true})
    konfiguracja(s,{domena,logowanie:logowanie?(({wydawca,klucz,sprawdzanie,zmianaHasla,noweKonto})=>({wydawca,klucz,sprawdzanie,zmianaHasla,noweKonto}))(json(logowanie)):null})
  }else if(co==='caddy')process.stdout.write(plikCaddy(a[0],stronaTeraz()))
  else if(co==='strona')wynik(zla(await przelaczStrone(a[0],{dns:R?{ile:2000,co:500,adresy:async()=>['203.0.113.7'],moje:['203.0.113.7']}:{},limit:Number(process.env.LIMIT_STRONY??60)*1000,pisz:x=>console.error(x)})))
  else throw Error('Nieznane polecenie obsługi: '+co)
}
