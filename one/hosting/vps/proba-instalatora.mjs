// Próba instalatora i obsługi serwera w osobnym katalogu na tym komputerze: node one/hosting/vps/proba-instalatora.mjs
// Prawdziwe są: skrypty, git, gpg, budowa wydań, Node, Caddy (walidacja), usługa One, aktualizacje i wycofanie.
// Zastąpione: apt, systemd, zapora, zakładanie kont i adresy internetowe. Nie zastępuje próby na prawdziwym serwerze.
import assert from 'node:assert/strict'
import {execFileSync,spawn,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {appendFileSync,chmodSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {wydawcaProbny} from '../../convergence/wydawca-probny.mjs'

const tu=import.meta.dirname,repo=join(tu,'../../..'),dir=mkdtempSync(join(tmpdir(),'instalator-')),K=join(dir,'serwer'),stub=join(dir,'stub'),kroki=[]
const g=(cwd,...a)=>execFileSync('git',a,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_AUTHOR_NAME:'p',GIT_AUTHOR_EMAIL:'p@example.test',GIT_COMMITTER_NAME:'p',GIT_COMMITTER_EMAIL:'p@example.test'}}).trim()
const krok=async(nazwa,fn)=>{await fn();kroki.push(nazwa);console.log('ok  '+nazwa)}
mkdirSync(K);mkdirSync(stub)
const program=(nazwa,tresc)=>{writeFileSync(join(stub,nazwa),'#!/bin/bash\n'+tresc);chmodSync(join(stub,nazwa),0o755)}
const dziennik=join(dir,'dziennik')
writeFileSync(dziennik,'')
for(const p of ['apt-get','ufw','timedatectl','useradd'])program(p,`echo "${p} $*" >> ${dziennik}\n`)
program('sshd','echo "port 2222"; echo "passwordauthentication yes"\n')
program('getent','exit 2\n')
// Zastępczy systemd: uruchamia usługę One tak samo jak plik jednostki, tylko w katalogu próby.
program('systemctl',`echo "systemctl $*" >> ${dziennik}
co=$1; shift; u=''; for a in "$@"; do case $a in biegamy-one@*) u=\${a#biegamy-one@};; esac; done
[ -n "$u" ] || exit 0
p=${K}/run/$u.pid
stop() { if [ -f $p ]; then kill -TERM $(cat $p) 2>/dev/null; for i in $(seq 200); do kill -0 $(cat $p) 2>/dev/null || break; sleep .05; done; kill -KILL $(cat $p) 2>/dev/null; rm -f ${K}/run/"$u".pid; fi; }
start() { cd ${K}/opt/biegamy-one/$u/biezace || exit 1; TZ=Europe/Warsaw BIEGAMY_ONE_KONFIGURACJA=${K}/etc/biegamy-one/$u/konfiguracja.json setsid nohup ./.node/bin/node --no-warnings one/hosting/start.mjs >> ${dir}/usluga.log 2>&1 & echo $! > $p; }
case $co in start) start;; stop) stop;; restart) stop; start;; kill) kill -USR2 $(cat $p);; is-active) [ -f $p ] && kill -0 $(cat $p) 2>/dev/null && echo active || { echo inactive; exit 3; };; esac
`)

// Wydawca Node na niby: własny klucz podpisu, paczka z tym samym Node, który uruchamia tę próbę, i lista skrótów.
const gpgDom=join(dir,'gpg'),wersja=readFileSync(join(repo,'one/.node-version'),'utf8').trim(),paczka=`node-v${wersja}-linux-x64.tar.xz`,sklep=join(dir,'sklep/v'+wersja)
const gpg=(...a)=>execFileSync('gpg',['--homedir',gpgDom,'--batch','--yes',...a],{stdio:['ignore','pipe','pipe']})
mkdirSync(gpgDom,{mode:0o700});mkdirSync(sklep,{recursive:true})
gpg('--passphrase','','--quick-gen-key','wydawca@example.test','ed25519','sign','never')
gpg('--passphrase','','--quick-gen-key','obcy@example.test','ed25519','sign','never')
mkdirSync(join(dir,'paczka/node/bin'),{recursive:true})
cpSync(process.execPath,join(dir,'paczka/node/bin/node'))
const npm=execFileSync('sh',['-c','command -v npm'],{encoding:'utf8'}).trim()
writeFileSync(join(dir,'paczka/node/bin/npm'),`#!/bin/sh\nexec ${npm} "$@"\n`,{mode:0o755})
execFileSync('sh',['-c',`tar -C "$1" -cf - node | xz -0 -T0 > "$2"`,'sh',join(dir,'paczka'),join(sklep,paczka)])
const podpisz=(kto='wydawca@example.test')=>{
  writeFileSync(join(dir,'SHA'),createHash('sha256').update(readFileSync(join(sklep,paczka))).digest('hex')+'  '+paczka+'\n')
  gpg('--local-user',kto,'--clearsign','-o',join(sklep,'SHASUMS256.txt.asc'),join(dir,'SHA'))
}
podpisz()
const klucze=join(dir,'klucze-node')
mkdirSync(join(klucze,'gpg'),{recursive:true})
gpg('--export','--output',join(dir,'wydawca.gpg'),'wydawca@example.test')
const gpgPubliczny=join(dir,'gpg2')
mkdirSync(gpgPubliczny,{mode:0o700})
execFileSync('gpg',['--homedir',gpgPubliczny,'--batch','--import',join(dir,'wydawca.gpg')],{stdio:'ignore'})
cpSync(join(gpgPubliczny,'pubring.kbx'),join(klucze,'gpg/pubring.kbx'))
g(klucze,'init','-q');g(klucze,'add','-A');g(klucze,'commit','-q','-m','klucze')
const serwerNode=http.createServer((q,r)=>{const p=join(dir,'sklep',new URL(q.url,'http://x').pathname);existsSync(p)?r.end(readFileSync(p)):r.writeHead(404).end()}).listen(0,'127.0.0.1')
await once(serwerNode,'listening')
gpg('--armor','--export','--output',join(dir,'caddy.asc'),'wydawca@example.test')
program('curl',`case "$*" in *cloudsmith.io*gpg.key*) cat ${dir}/caddy.asc;; *cloudsmith.io*) echo 'deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/debian any-version main';; *) exec /usr/bin/curl "$@";; esac\n`)

// Repozytorium na niby: ta sama historia i drugie, trzecie oraz obce wydanie. Pracujemy na zatwierdzonym kodzie, nie na plikach z dysku.
const zrodlo=join(dir,'repo.git'),HEAD=g(repo,'rev-parse','HEAD')
execFileSync('git',['clone','-q','--bare','--shared',repo,zrodlo],{stdio:'ignore'})
const drzewo=g(zrodlo,'rev-parse',HEAD+'^{tree}'),dobre=g(zrodlo,'commit-tree',drzewo,'-p',HEAD,'-m','kolejne wydanie')
const robota=join(dir,'robota')
execFileSync('git',['clone','-q','--shared','--no-checkout',zrodlo,robota],{stdio:'ignore'})
g(robota,'checkout','-q','--detach',dobre)
writeFileSync(join(robota,'one/hosting/start.mjs'),"throw Error('zepsute wydanie')\n")
g(robota,'commit','-qam','zepsute')
const zepsute=g(robota,'rev-parse','HEAD')
g(robota,'push','-q','origin',zepsute+':refs/heads/wydania')
const obce=g(zrodlo,'commit-tree',drzewo,'-m','spoza gałęzi')
g(zrodlo,'update-ref','refs/heads/obca',obce)

const srod={...process.env,PATH:stub+':'+process.env.PATH,KORZEN:K,BIEGAMY_ONE_REPO:zrodlo,BIEGAMY_ONE_GALAZ:'wydania',NODE_ADRES:'http://127.0.0.1:'+serwerNode.address().port,KLUCZE_NODE:klucze,KLUCZE_NODE_COMMIT:g(klucze,'rev-parse','HEAD'),
  ...(existsSync(join(repo,'one/world/node_modules'))?{MODULY:join(repo,'one/world/node_modules')}:{})}
// Bez blokowania: serwery próby (Node na niby i wydawca logowania) działają w tym samym procesie.
async function uruchom(plik,a,{blad=false}={}){
  const p=spawn('bash',[plik,...a],{env:srod,stdio:['ignore','pipe','pipe'],timeout:240000})
  let t=''
  for(const s of [p.stdout,p.stderr])s.on('data',x=>{t+=x})
  const [kod]=await once(p,'exit')
  if(blad?kod===0:kod!==0)throw Error((blad?'Miało odmówić: ':'Nie przeszło: ')+a.join(' ')+'\n'+t)
  return t
}
const instaluj=(...a)=>uruchom(join(tu,'instaluj.sh'),a),one=(...a)=>uruchom(join(K,'usr/local/sbin/biegamy-one'),a),nieOne=(...a)=>uruchom(join(K,'usr/local/sbin/biegamy-one'),a,{blad:true})
const baza=['--srodowisko','test','--domena','test.one.example.com','--email','filip@example.com','--wydanie',HEAD]
const tryb=p=>(statSync(join(K,p)).mode&0o777).toString(8),czytaj=p=>readFileSync(join(K,p),'utf8'),konf=()=>JSON.parse(czytaj('etc/biegamy-one/test/konfiguracja.json'))
const odcisk=(...kat)=>createHash('sha256').update(kat.flatMap(k=>readdirSync(join(K,k),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name)).sort().map(p=>p+readFileSync(p).toString('base64'))).join()).digest('hex')
const osoba={email:'ania@example.test',haslo:'haslo-proby-1',nazwa:'Ania Próbna',rola:'zawodnik'},wydawca=wydawcaProbny([osoba]),adres=await wydawca.start()
let kod=1
try{
  await krok('Złe parametry zatrzymują instalator, zanim cokolwiek zmieni',async()=>{
    for(const a of [[],['--srodowisko','produkcja'],['--srodowisko','test','--domena','zla domena'],[...baza.slice(0,-1),'main'],[...baza,'--cos']])await uruchom(join(tu,'instaluj.sh'),a,{blad:true})
    assert.deepEqual(readdirSync(K),[])
  })
  await krok('Pierwsza instalacja: konto, zapora, poprawki, klucz, kod wydania i Node z podpisem',async()=>{
    const w=await instaluj(...baza),d=readFileSync(dziennik,'utf8')
    assert.match(w,/nie wskazuje jeszcze na ten serwer/)
    assert.match(w,/Brakuje ustawień logowania/)
    for(const x of ['useradd --system --user-group --no-create-home','ufw limit 2222/tcp','ufw allow 443/tcp','ufw default deny incoming','ufw --force enable','unattended-upgrades','timedatectl set-ntp true'])assert.ok(d.includes(x),x)
    assert.ok(!d.includes('start biegamy-one@test'),'bez logowania usługa nie startuje')
    assert.deepEqual(['etc/biegamy-one/test','etc/biegamy-one/test/klucz-kopii','etc/biegamy-one/test/konfiguracja.json','var/lib/biegamy-one/test','var/lib/biegamy-one/test/bazy'].map(tryb),['750','640','640','700','700'])
    assert.match(czytaj('etc/biegamy-one/test/klucz-kopii'),/^[0-9a-f]{64}\n$/)
    const dom='opt/biegamy-one/test/wydania/'+HEAD
    assert.ok(!existsSync(join(K,dom,'.git'))&&existsSync(join(K,dom,'one/next-lokalny'))&&existsSync(join(K,dom,'.node/bin/node')))
    assert.ok(readdirSync(join(K,dom),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).every(f=>!(statSync(join(f.parentPath,f.name)).mode&0o022)),'kodu wydania nikt nie zmieni')
    assert.deepEqual([konf().tryb,konf().port,konf().logowanie],['test',8291,null])
  })
  await krok('Powtórna instalacja niczego nie zmienia',async()=>{
    const przed=odcisk('etc','usr/local')
    await instaluj(...baza)
    assert.equal(odcisk('etc','usr/local'),przed)
  })
  await krok('Dwa środowiska na jednym serwerze: osobne klucze, porty i strony HTTPS',async()=>{
    await instaluj('--srodowisko','beta','--domena','one.example.com','--email','filip@example.com','--wydanie',HEAD)
    const c=czytaj('etc/caddy/Caddyfile')
    for(const x of ['one.example.com {','test.one.example.com {','127.0.0.1:8191','127.0.0.1:8291','127.0.0.1:8192','127.0.0.1:8292','email filip@example.com','Origin https://test.one.example.com'])assert.ok(c.includes(x),x)
    assert.ok(!c.includes('{$'))
    assert.notEqual(czytaj('etc/biegamy-one/beta/klucz-kopii'),czytaj('etc/biegamy-one/test/klucz-kopii'))
    assert.equal(JSON.parse(czytaj('etc/biegamy-one/beta/konfiguracja.json')).tryb,'beta')
  })
  const nadzor=()=>fetch('http://127.0.0.1:8292/szczegoly').then(r=>r.json()),wydanie=async()=>(await nadzor()).commit
  let nowa
  await krok('Ustawienia logowania i start usługi',async()=>{
    // Próbny wydawca działa bez https, więc tylko tutaj usługa pracuje w trybie "proba".
    writeFileSync(join(K,'etc/biegamy-one/test/konfiguracja.json'),JSON.stringify({...konf(),tryb:'proba'},null,1)+'\n')
    const plik=join(dir,'logowanie.json')
    writeFileSync(plik,JSON.stringify({wydawca:adres,klucz:wydawca.kluczPubliczny,sprawdzanie:'wydawca',strona:'x'}))
    assert.match(await instaluj(...baza,'--logowanie',plik),/GOTOWE\. One działa/)
    assert.equal(await wydanie(),HEAD)
    const s=await (await fetch(adres+'/token?grant_type=password',{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify({email:osoba.email,password:osoba.haslo})})).json()
    const r=await fetch('http://127.0.0.1:8291/v1',{method:'POST',headers:{origin:'http://127.0.0.1:8291','content-type':'application/json'},body:JSON.stringify({typ:'wejscie',q:{typ:'zarejestruj',dostawca:'biegamy',dowod:s.access_token,nazwa:osoba.nazwa}})})
    assert.equal(r.status,200)
    nowa=await r.json()
    assert.match(await one('stan'),/usługa: active, wydanie: [0-9a-f]{12}\nstan: ok/)
    assert.match(await one('zestaw','test'),/klucz-kopii: [0-9a-f]{64}/)
  })
  const zyje=async()=>(await (await fetch('http://127.0.0.1:8291/v1',{method:'POST',headers:{origin:'http://127.0.0.1:8291','content-type':'application/json'},body:'{"typ":"czyKod"}'})).json())
  await krok('Aktualizacja: próba na kopii danych, zmiana wydania, dane zostają',async()=>{
    assert.equal(JSON.parse((await one('wydaj','test',dobre)).replace(/^[^{]*/,'')).wynik,'wdrozone')
    assert.deepEqual([await wydanie(),await zyje()],[dobre,'konto'])
    assert.ok(readFileSync(join(K,'var/lib/biegamy-one/test/bazy/genesis.sqlite')).includes(osoba.nazwa))
  })
  await krok('Zepsute wydanie i commit spoza zatwierdzonej gałęzi nie zatrzymują usługi',async()=>{
    assert.match(await nieOne('wydaj','test',zepsute),/"wynik": "odrzucone"/)
    assert.match(await nieOne('wydaj','test',obce),/nie leży na gałęzi/)
    assert.equal(await wydanie(),dobre)
  })
  await krok('Powrót do poprzedniego wydania jednym poleceniem',async()=>{
    assert.match(await one('cofnij','test'),/"wynik": "cofniete"/)
    assert.equal(await wydanie(),HEAD)
  })
  await krok('Usługa, która żyje i nie odpowiada, startuje od nowa po trzech próbach',async()=>{
    const pid=()=>Number(czytaj('run/test.pid')),stary=pid()
    process.kill(stary,'SIGSTOP')
    program('curl','exit 28\n')
    await one('stroz','test');await one('stroz','test')
    assert.equal(pid(),stary)
    assert.match(await one('stroz','test'),/Uruchamiam ją ponownie/)
    assert.notEqual(pid(),stary)
    program('curl','exec /usr/bin/curl "$@"\n')
    for(let i=0;i<50;i++)try{await wydanie();break}catch{await new Promise(r=>setTimeout(r,200))}
    assert.equal(await wydanie(),HEAD)
  })
  await krok('Wniosek o usunięcie konta z wiersza poleceń, przy pracującej usłudze',async()=>{
    assert.equal(JSON.parse(await one('usun','test',nowa.konto)).zdarzenia,1)
    const r=await fetch('http://127.0.0.1:8291/v1',{method:'POST',headers:{origin:'http://127.0.0.1:8291','content-type':'application/json'},body:JSON.stringify({typ:'wejscie',q:{typ:'ja',zeton:nowa.zeton}})})
    assert.equal(r.status,401)
  })
  await krok('Podmieniony albo obcy Node nie zostanie zainstalowany',async()=>{
    rmSync(join(K,'opt/biegamy-one/node',wersja),{recursive:true})
    rmSync(join(K,'opt/biegamy-one/test/wydania',dobre),{recursive:true,force:true})
    appendFileSync(join(sklep,paczka),'x')
    assert.match(await nieOne('zbuduj','test',dobre),/skrót pliku Node się nie zgadza/)
    podpisz('obcy@example.test')
    assert.match(await nieOne('zbuduj','test',dobre),/podpis Node się nie zgadza/)
    assert.ok(!existsSync(join(K,'opt/biegamy-one/node',wersja)))
  })
  console.log('Instalator: '+kroki.length+' z '+kroki.length)
  kod=0
}catch(e){
  console.error(e.message)
  if(existsSync(join(dir,'usluga.log')))console.error(readFileSync(join(dir,'usluga.log'),'utf8').slice(-2000))
}finally{
  spawnSync('bash',[join(stub,'systemctl'),'stop','biegamy-one@test'],{env:srod})
  await wydawca.zamknij()
  serwerNode.closeAllConnections();serwerNode.close()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kod)
}
