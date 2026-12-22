// Czy One działa w ograniczeniach, które nakłada na nie plik usługi systemd. Prawdziwe wydanie z bieżącego commita, osobne konto systemowe,
// żadnych uprawnień, system tylko do odczytu, ten sam filtr wywołań (piaskownica.py czyta go z pliku usługi). Wymaga roota, systemd-analyze,
// python3-seccomp i Pillow. Konta próbne, sieć tylko 127.0.0.1. To najbliżej prawdziwego systemd, jak da się podejść bez uruchamiania go.
import assert from 'node:assert/strict'
import {execFileSync,spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {totp,nowySekret,wydawcaProbny} from '../../convergence/wydawca-probny.mjs'

const tu=import.meta.dirname,repo=join(tu,'../../..'),KONTO='biegamy-one-proba',python=['python3','python3.12','python3.13'].find(p=>spawnSync(p,['-c','import seccomp,PIL']).status===0)??['python3','python3.12','python3.13'].find(p=>spawnSync(p,['-c','import seccomp']).status===0)
if(!python)throw Error('Brak python3-seccomp')
if(spawnSync('id',['-u',KONTO]).status!==0)execFileSync('useradd',['--system','--user-group','--no-create-home','--shell','/usr/sbin/nologin',KONTO])
const dir=mkdtempSync('/srv/biegamy-one-'),wydanie=join(dir,'wydanie'),dane=join(dir,'dane'),etc=join(dir,'etc'),usluga=join(tu,'systemd/biegamy-one@.service')
const wolny=async()=>{const s=createServer().listen(0,'127.0.0.1');await once(s,'listening');const {port}=s.address();s.close();await once(s,'close');return port}
const osoba=(imie,rola)=>({email:imie.toLowerCase()+'@example.test',haslo:'haslo-'+imie,nazwa:imie,rola,...(rola==='trener'?{totp:nowySekret()}:{})})
const [wiola,ania]=[osoba('Wiola','trener'),osoba('Ania','zawodnik')],wydawca=wydawcaProbny([wiola,ania]),adres=await wydawca.start()
let usl=null,kod=1,dziennik=''
try{
  // Wydanie takie, jakie buduje biegamy-one: katalog z kodem jednego commita, bez historii, z zależnościami i Node obok.
  mkdirSync(wydanie)
  execFileSync('bash',['-o','pipefail','-c','git -C "$1" archive HEAD | tar -xf - -C "$2"','_',repo,wydanie])
  cpSync(join(repo,'one/world/node_modules'),join(wydanie,'one/world/node_modules'),{recursive:true})
  cpSync(join(repo,'one/next-lokalny'),join(wydanie,'one/next-lokalny'),{recursive:true})
  mkdirSync(join(dir,'node/bin'),{recursive:true})
  cpSync(realpathSync(process.execPath),join(dir,'node/bin/node'))
  symlinkSync(join(dir,'node'),join(wydanie,'.node'))
  for(const k of [dane,etc])mkdirSync(k,{mode:0o750})
  const port=await wolny(),zdrowie=await wolny()
  writeFileSync(join(etc,'konfiguracja.json'),JSON.stringify({tryb:'proba',katalog:join(dane,'bazy'),kopie:join(dane,'kopie'),port,zdrowie,logowanie:{wydawca:adres,klucz:wydawca.kluczPubliczny},miejsca:20}),{mode:0o640})
  writeFileSync(join(etc,'klucz-kopii'),'5'.repeat(64)+'\n',{mode:0o640})
  execFileSync('chmod',['755',dir])
  execFileSync('chmod',['-R','a+rX,go-w',wydanie,join(dir,'node')])
  execFileSync('chown',['-R','root:'+KONTO,etc])
  execFileSync('chown',['-R',KONTO+':'+KONTO,dane])
  const wPiaskownicy=(...a)=>[join(tu,'piaskownica.py'),usluga,KONTO,dane,'--',join(wydanie,'.node/bin/node'),'--no-warnings','--max-old-space-size=1024',...a]
  const srodowisko={PATH:'/usr/local/bin:/usr/bin:/bin',TZ:'Europe/Warsaw',BIEGAMY_ONE_KONFIGURACJA:join(etc,'konfiguracja.json')}
  usl=spawn(python,wPiaskownicy('one/hosting/start.mjs'),{cwd:wydanie,env:srodowisko,stdio:['ignore','pipe','pipe']})
  for(const s of [usl.stdout,usl.stderr])s.on('data',x=>{dziennik+=x})
  const nadzor=async(sciezka='/szczegoly')=>(await fetch('http://127.0.0.1:'+zdrowie+sciezka)).json()
  for(let i=0;;i++)try{await nadzor();break}catch(e){if(i>100||usl.exitCode!==null)throw Error('One nie wstał: '+dziennik);await new Promise(r=>setTimeout(r,200))}
  assert.equal((await nadzor()).stan,'ok')
  const polecenie=(...a)=>JSON.parse(execFileSync(python,wPiaskownicy('one/hosting/polecenie.mjs',...a),{cwd:wydanie,env:{...srodowisko,BIEGAMY_ONE_KLUCZ_KOPII:'5'.repeat(64)},encoding:'utf8',stdio:['ignore','pipe','inherit']}))
  const o='http://127.0.0.1:'+port
  const one=async(typ,q={},sesja,rewizja,sciezka='/v1')=>{const r=await fetch(o+sciezka,{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const ok=async(...a)=>{const r=await one(...a);assert.equal(r.s,200,a[0]+' '+JSON.stringify(a[1]).slice(0,200)+' → '+r.s);return r.j}
  const wydajDowod=async x=>{
    const konto=async(p,b,z)=>(await fetch(adres+p,{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json',...(z?{authorization:'Bearer '+z}:{})},body:JSON.stringify(b)})).json()
    let s=await konto('/token?grant_type=password',{email:x.email,password:x.haslo})
    if(x.totp){const [f]=s.user.factors,c=await konto('/factors/'+f.id+'/challenge',{},s.access_token);s=await konto('/factors/'+f.id+'/verify',{challenge_id:c.id,code:totp(x.totp,Date.now())},s.access_token)}
    return s.access_token
  }
  const {kody}=polecenie('zapros',join(dane,'bazy'),'2')
  for(const [i,x] of [wiola,ania].entries())Object.assign(x,await ok('wejscie',{typ:'zarejestruj',dostawca:'biegamy',dowod:await wydajDowod(x),nazwa:x.nazwa,kod:kody[i]}))
  console.log('ok  start, zaproszenia i pierwsze wejście bez żadnych uprawnień')
  await ok('wejscie',{typ:'zaloz',zeton:wiola.zeton,id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  const jakoWiola=q=>ok('wejscie',{typ:'polecenie',zeton:wiola.zeton,org:'las',rola:'wlasciciel',q})
  await jakoWiola({typ:'zapros',konto:ania.konto,rola:'zawodnik',klucz:'z'})
  await ok('wejscie',{typ:'odpowiedz',zeton:ania.zeton,org:'las',rola:'zawodnik',tak:true,klucz:'t'})
  const {sesja}=await ok('wejscie',{typ:'wejdz',zeton:ania.zeton,org:'las',rola:'zawodnik'}),{rewizja}=await ok('kontekst',{},sesja),her=q=>ok('heritage',q,sesja,rewizja)
  // Pisać może osoba, która niedawno biegała.
  await ok('importuj',{},sesja,rewizja)
  await ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},sesja,rewizja)
  await her({typ:'profil',nazwa:'Ania',widok:'publiczny',klucz:'p'})
  const {wpisy:[wpis]}=await her({typ:'post',tresc:'Wpis z piaskownicy',widok:'publiczny',klucz:'w'})
  const jpeg=readFileSync(join(repo,'one/widoki/konta.jpg')).toString('base64')
  assert.deepEqual(await ok('heritage',{typ:'dodajFoto',jpeg,id:wpis.id,klucz:'f'},sesja,rewizja,'/v1/foto'),{stan:'oczekuje'})
  console.log('ok  organizacja, wpis i zdjęcie przerobione przez dekoder')
  const kopii=()=>readdirSync(join(dane,'kopie')).filter(n=>n.startsWith('kopia-')).length,przed=kopii()
  usl.kill('SIGUSR2')
  for(let i=0;i<100&&kopii()===przed;i++)await new Promise(r=>setTimeout(r,100))
  assert.equal(kopii(),przed+1)
  const usuniete=await one('wejscie',{typ:'usunKonto',zeton:ania.zeton,konto:ania.konto,dostawca:'biegamy',dowod:await wydajDowod(ania),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual(usuniete.j,{usuniete:true,gotowe:true})
  for(let i=0;i<100&&(await nadzor()).stan!=='ok';i++)await new Promise(r=>setTimeout(r,200))
  assert.deepEqual((await nadzor()).uwagi,[],'kopie wyczyszczone w osobnym procesie')
  const wszystko=Buffer.concat(readdirSync(dane,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(join(f.parentPath,f.name))))
  assert.ok(!wszystko.includes('Wpis z piaskownicy'))
  console.log('ok  kopia na żądanie, usunięcie konta i czyszczenie kopii')
  const koniec=once(usl,'exit')
  usl.kill('SIGTERM')
  assert.deepEqual(await koniec,[0,null],'porządne zatrzymanie')
  assert.ok(!/EPERM|EACCES|EROFS|Error/.test(dziennik),dziennik.slice(-600))
  const obce=execFileSync('find',[dane,'!','-user',KONTO],{encoding:'utf8'})
  assert.equal(obce,'')
  assert.ok(!existsSync('/etc/proba-zapisu'))
  console.log('ok  zatrzymanie, dziennik bez odmów systemu, pliki należą do konta usługi')
  console.log('Piaskownica: 4 z 4')
  kod=0
}catch(e){console.error(e.message+'\n'+dziennik.slice(-1500))}
finally{
  usl?.kill('SIGKILL')
  await wydawca.zamknij()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kod)
}
