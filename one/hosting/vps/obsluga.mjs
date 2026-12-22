// Aktualizacja, wycofanie i pliki konfiguracji na serwerze. Łączy wydania.mjs z systemd i Caddy.
// Uruchamia je polecenie biegamy-one, jako root. Zmienna KORZEN służy wyłącznie próbom w osobnym katalogu.
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spisKopii,sprawdzKopie} from '../kopie.mjs'
import {kluczKopii} from '../usuniecia.mjs'
import {bezNowychUwag,biezace,cofnij,wdroz} from '../wydania.mjs'
import {MIEJSCA} from '../decyzje.mjs'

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
export function caddyfile(szablon,strony,email){
  const i=szablon.indexOf('{$BIEGAMY_ONE_DOMENA} {')
  if(i<0||!strony.length)throw Error('Nieznany szablon Caddyfile')
  const [ogolne,witryna]=[szablon.slice(0,i),szablon.slice(i)]
  return ogolne.replace('{$BIEGAMY_ONE_EMAIL}',email)+strony.map(s=>witryna.replaceAll('{$BIEGAMY_ONE_DOMENA}',s.domena).replaceAll('127.0.0.1:8191','127.0.0.1:'+s.port).replaceAll('127.0.0.1:8192','127.0.0.1:'+s.zdrowie)).join('\n')
}
// Konfiguracja usługi. Istniejących ustawień logowania nie nadpisuje pustymi.
export function konfiguracja(s,{domena,logowanie=null,zegarek=false}){
  const g=gdzie(s),p=join(g.etc,'konfiguracja.json'),stara=existsSync(p)?json(p):{}
  const k={tryb:stara.tryb??(s==='beta'?'beta':'test'),domena,katalog:g.bazy,kopie:g.kopie,lustro:g.stan,...SRODOWISKA[s],logowanie:logowanie??stara.logowanie??null,miejsca:stara.miejsca??MIEJSCA,zegarek:zegarek||stara.zegarek===true}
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
    const p=spawn(R?wezel:'runuser',R?argumenty:['-u',g.uzytkownik,'--',wezel,...argumenty],{cwd:dom,stdio:'ignore',env:{PATH:process.env.PATH,TZ:'Europe/Warsaw',BIEGAMY_ONE_KONFIGURACJA:plik}})
    let wyszedl=false
    const koniec=once(p,'exit').then(()=>{wyszedl=true})
    try{
      for(const kres=Date.now()+60000;Date.now()<kres&&!wyszedl;await czekaj(300)){
        const w=await fetch('http://127.0.0.1:'+zdrowie+'/szczegoly').then(r=>r.json()).catch(()=>null)
        if(w?.commit===sha&&bezNowychUwag(w,dotad))return true
      }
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
export async function powrot(s,o={}){
  const x=usluga(s,o),teraz=biezace(x.g.baza)
  const kopia=spisKopii(x.g.kopie).findLast(k=>{const w=sprawdzKopie(k.katalog,{klucz:x.klucz});return w.ok&&w.manifest.powod==='przed-aktualizacja'&&w.manifest.commit!==teraz})
  if(!kopia)throw Error('Nie ma kopii sprzed aktualizacji. Nie wiem, do czego wracać.')
  return cofnij({baza:x.g.baza,sha:sprawdzKopie(kopia.katalog,{klucz:x.klucz}).manifest.commit,bazy:x.g.bazy,kopie:x.g.kopie,usluga:x.usluga,kopia:kopia.katalog,klucz:x.klucz})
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
  const wynik=x=>console.log(JSON.stringify(x,null,1)),zla=w=>{if(['odrzucone','wycofane','nieudane'].includes(w.wynik))process.exitCode=1;return w}
  if(co==='wdroz')wynik(zla(await wdrozenie(s,a[0],{pisz:x=>console.error(x)})))
  else if(co==='cofnij')wynik(zla(await powrot(s)))
  else if(co==='kopia')wynik((await usluga(s).usluga.kopia()).nazwa)
  else if(co==='konfiguruj'){
    const [domena,logowanie]=a
    mkdirSync(gdzie(s).etc,{recursive:true})
    konfiguracja(s,{domena,logowanie:logowanie?(({wydawca,klucz,sprawdzanie})=>({wydawca,klucz,sprawdzanie}))(json(logowanie)):null})
  }else if(co==='caddy'){
    // Strony wszystkich środowisk, które mają konfigurację.
    const strony=Object.keys(SRODOWISKA).map(n=>join(gdzie(n).etc,'konfiguracja.json')).filter(existsSync).map(json)
    process.stdout.write(caddyfile(readFileSync(new URL('../Caddyfile',import.meta.url),'utf8'),strony,a[0]))
  }else throw Error('Nieznane polecenie obsługi: '+co)
}
