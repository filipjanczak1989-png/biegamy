// Próba instalatora i obsługi serwera w osobnym katalogu na tym komputerze: node one/hosting/vps/proba-instalatora.mjs
// Prawdziwe są: skrypty, git, gpg, budowa wydań, Node, Caddy (walidacja), usługa One, aktualizacje, wycofanie, druga lokalizacja przez
// SSH, szyfrowanie, świadek przez https i pytania zadawane w terminalu. Zastąpione: apt, systemd, zapora, zakładanie kont i adresy
// internetowe. Nie zastępuje próby na prawdziwym serwerze. Wymaga: root, sshd, age, rsync, caddy, openssl, python3.
import assert from 'node:assert/strict'
import {execFileSync,spawn,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {appendFileSync,chmodSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import tls from 'node:tls'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {wydawcaProbny} from '../../convergence/wydawca-probny.mjs'
import {OSOBY,staraBaza,uid} from '../../migracja/stara-probna.mjs'

for(const p of ['/usr/sbin/sshd','age','rsync','caddy','openssl','python3'])try{execFileSync('sh',['-c','command -v "$0"',p],{stdio:'ignore'})}catch{console.error('Brak programu '+p);process.exit(2)}
const tu=import.meta.dirname,repo=join(tu,'../../..'),dir=mkdtempSync(join(tmpdir(),'instalator-')),K=join(dir,'serwer'),K2=join(dir,'nowy-serwer'),stub=join(dir,'stub'),kroki=[]
const g=(cwd,...a)=>execFileSync('git',a,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_AUTHOR_NAME:'p',GIT_AUTHOR_EMAIL:'p@example.test',GIT_COMMITTER_NAME:'p',GIT_COMMITTER_EMAIL:'p@example.test'}}).trim()
const krok=async(nazwa,fn)=>{await fn();kroki.push(nazwa);console.log('ok  '+nazwa)}
for(const k of [K,K2,stub])mkdirSync(k)
const program=(nazwa,tresc)=>{writeFileSync(join(stub,nazwa),'#!/bin/bash\n'+tresc);chmodSync(join(stub,nazwa),0o755)}
const dziennik=join(dir,'dziennik')
writeFileSync(dziennik,'')
for(const p of ['apt-get','ufw','timedatectl','useradd'])program(p,`echo "${p} $*" >> ${dziennik}\n[ "$1" != status ] || echo 'Status: active'\n[ "$1" != show ] || echo yes\n`)
program('sshd','echo "port 2222"; echo "passwordauthentication yes"\n')
program('getent','exit 2\n')
// Zastępczy systemd: uruchamia usługę One tak samo jak plik jednostki, razem z potwierdzeniem, które ją poprzedza. Katalog: KORZEN.
program('systemctl',`echo "systemctl $*" >> ${dziennik}
co=$1; shift; [ "$co" != is-enabled ] || { echo enabled; exit 0; }; u=''; l=''; for a in "$@"; do case $a in biegamy-one@*) u=\${a#biegamy-one@};; biegamy-one-lustro@*.service) l=\${a#biegamy-one-lustro@}; l=\${l%.service};; esac; done
K=\${KORZEN:?}
lustro() { (umask 022; cd $K/opt/biegamy-one/$1/biezace && ./.node/bin/node --no-warnings one/hosting/lustro.mjs $K/etc/biegamy-one/$1/lustro.json $2 >> ${dir}/lustro.log 2>&1); }
if [ -n "$l" ] && [ "$co" = start ]; then lustro $l; exit $?; fi
[ -n "$u" ] || exit 0
p=$K/run/$u.pid
stop() { if [ -f $p ]; then kill -TERM $(cat $p) 2>/dev/null; for i in $(seq 200); do kill -0 $(cat $p) 2>/dev/null || break; sleep .05; done; kill -KILL $(cat $p) 2>/dev/null; rm -f "\${K:?}/run/$u.pid"; fi; }
start() { cd $K/opt/biegamy-one/$u/biezace || exit 1; [ ! -f $K/etc/biegamy-one/$u/lustro.json ] || lustro $u --start || true
  TZ=Europe/Warsaw BIEGAMY_ONE_KONFIGURACJA=$K/etc/biegamy-one/$u/konfiguracja.json setsid nohup ./.node/bin/node --no-warnings one/hosting/start.mjs >> ${dir}/usluga.log 2>&1 & echo $! > $p; }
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
const curlProby=`case "$*" in *cloudsmith.io*gpg.key*) cat ${dir}/caddy.asc;; *cloudsmith.io*) echo 'deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/debian any-version main';; *) exec /usr/bin/curl "$@";; esac\n`
program('curl',curlProby)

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
const zmien=(plik,...pary)=>{let t=readFileSync(join(robota,plik),'utf8');for(const [a,b] of pary){assert.match(t,a);t=t.replace(a,b)}writeFileSync(join(robota,plik),t)}
// Wydanie z przyszłości: Genesis ma następną wersję, nową tabelę i indeks, a dziennik nową kolumnę. Dzisiejszy kod takich baz nie otworzy.
g(robota,'checkout','-q',dobre,'--','one/hosting/start.mjs')
zmien('one/genesis/genesis.mjs',[/(\bWERSJA=)(\d+)/,(_,a,n)=>a+(Number(n)+1)],[/,WERSJA\]\.includes\(wersja\)/,',WERSJA-1,WERSJA].includes(wersja)'],[/PRAGMA application_id=\$\{ID_BAZY\}; PRAGMA user_version/,'CREATE TABLE IF NOT EXISTS g_jutro(konto TEXT PRIMARY KEY) STRICT; CREATE INDEX IF NOT EXISTS g_jutro_stan ON g_konta(stan); $&'])
zmien('one/klub.mjs',[/if\(!pola\.includes\('watek'\)\)[^\n]+/,"$&\n      if(!pola.includes('jutro'))db.exec('ALTER TABLE zdarzenia ADD COLUMN jutro TEXT')"])
zmien('one/convergence/mapa-danych.mjs',[/(WERSJA_MAPY=)(\d+)/,(_,a,n)=>a+(Number(n)+1)],[/wartosc,tresc,watek,zapisano'/,"wartosc,tresc,watek,zapisano,jutro'"])
g(robota,'commit','-qam','inna budowa baz')
const nowsze=g(robota,'rev-parse','HEAD')
g(robota,'push','-q','origin',nowsze+':refs/heads/wydania')
const obce=g(zrodlo,'commit-tree',drzewo,'-m','spoza gałęzi')
g(zrodlo,'update-ref','refs/heads/obca',obce)

// Druga lokalizacja: prawdziwy serwer SSH na tym komputerze. Trzecie miejsce: prawdziwy https z własnym urzędem certyfikacji.
const wolny=async()=>{const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p}
const portSsh=await wolny(),daleko=join(dir,'druga'),znajomi=join(dir,'authorized_keys')
mkdirSync(daleko)
mkdirSync('/run/sshd',{recursive:true,mode:0o755})
writeFileSync(znajomi,'',{mode:0o600})
execFileSync('ssh-keygen',['-q','-t','ed25519','-N','','-f',join(dir,'host')])
writeFileSync(join(dir,'sshd'),`Port ${portSsh}\nListenAddress 127.0.0.1\nHostKey ${join(dir,'host')}\nAuthorizedKeysFile ${znajomi}\nPasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\nStrictModes no\nUsePAM no\nPidFile none\n`)
const ssh=spawn('/usr/sbin/sshd',['-D','-e','-f',join(dir,'sshd')],{stdio:'ignore'})
execFileSync('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:P-256','-nodes','-days','2','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',join(dir,'tls.key'),'-out',join(dir,'tls.crt')],{stdio:'ignore'})
const listy=[],listyBety=[],skrzynka=https.createServer({key:readFileSync(join(dir,'tls.key')),cert:readFileSync(join(dir,'tls.crt'))},(q,o)=>{let b='';q.on('data',d=>{b+=d}).on('end',()=>{(q.url==='/swiadek'?listy:listyBety).push(b);o.writeHead(200).end()})}).listen(0,'127.0.0.1')
await once(skrzynka,'listening')
const adresDaleko='root@127.0.0.1:'+daleko,adresSwiadka='https://localhost:'+skrzynka.address().port+'/swiadek'

const srod={...process.env,NODE_EXTRA_CA_CERTS:join(dir,'tls.crt'),PATH:stub+':'+process.env.PATH,KORZEN:K,BIEGAMY_ONE_REPO:zrodlo,BIEGAMY_ONE_GALAZ:'wydania',LIMIT_STRONY:'2',NODE_ADRES:'http://127.0.0.1:'+serwerNode.address().port,KLUCZE_NODE:klucze,KLUCZE_NODE_COMMIT:g(klucze,'rev-parse','HEAD'),
  ...(existsSync(join(repo,'one/world/node_modules'))?{MODULY:join(repo,'one/world/node_modules')}:{})}
// Bez blokowania: serwery próby (Node na niby i wydawca logowania) działają w tym samym procesie.
async function uruchom(plik,a,{blad=false,korzen=K,rozmowa=null}={}){
  if(rozmowa)writeFileSync(join(dir,'rozmowa.json'),JSON.stringify(rozmowa))
  const p=spawn(rozmowa?'python3':'bash',[...(rozmowa?[join(tu,'rozmowa.py'),join(dir,'rozmowa.json'),'bash']:[]),plik,...a],{env:{...srod,KORZEN:korzen},stdio:['ignore','pipe','pipe'],timeout:240000})
  let t=''
  for(const s of [p.stdout,p.stderr])s.on('data',x=>{t+=x})
  const [kod]=await once(p,'exit')
  if(blad?kod===0:kod!==0)throw Error((blad?'Miało odmówić: ':'Nie przeszło: ')+a.join(' ')+'\n'+t)
  return t
}
const instaluj=(...a)=>uruchom(join(tu,'instaluj.sh'),a),one=(...a)=>uruchom(join(K,'usr/local/sbin/biegamy-one'),a),nieOne=(...a)=>uruchom(join(K,'usr/local/sbin/biegamy-one'),a,{blad:true})
// Odpowiedzi, które Filip wpisuje w terminalu.
const kluczSsh=(korzen,s='test')=>[{gdy:'Naciśnij Enter, gdy klucz jest dodany',odpowiedz:'',kopiuj:[join(korzen,'etc/biegamy-one',s,'lustro-ssh.pub'),znajomi]},{gdy:'odciski zgadzają się',odpowiedz:'t'}]
const ustawDruga=korzen=>[{gdy:'Adres drugiej lokalizacji',odpowiedz:adresDaleko},{gdy:'Port SSH',odpowiedz:String(portSsh)},{gdy:'Adres świadka',odpowiedz:adresSwiadka},...kluczSsh(korzen),{gdy:'ostatnie 8 znaków',odpowiedz:'{klucz:-8}'}]
const wTerminalu=(rozmowa,korzen,...a)=>uruchom(join(korzen,'usr/local/sbin/biegamy-one'),a,{korzen,rozmowa})
const baza=['--srodowisko','test','--domena','test.one.example.com','--email','filip@example.com','--wydanie',HEAD]
const tryb=p=>(statSync(join(K,p)).mode&0o777).toString(8),czytaj=p=>readFileSync(join(K,p),'utf8'),konf=()=>JSON.parse(czytaj('etc/biegamy-one/test/konfiguracja.json'))
const odcisk=(...kat)=>createHash('sha256').update(kat.flatMap(k=>readdirSync(join(K,k),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name)).sort().map(p=>p+readFileSync(p).toString('base64'))).join()).digest('hex')
const osoba={email:'ania@example.test',haslo:'haslo-proby-1',nazwa:'Ania Próbna',rola:'zawodnik'},druga={email:'basia@example.test',haslo:'haslo-proby-2',nazwa:'Basia Zostaje',rola:'zawodnik'},ala={id:uid(100000+OSOBY.ala),email:'ala@example.test',haslo:'haslo-proby-3',nazwa:'Ala z BiegaMy.run',rola:'zawodnik'},trzecia={email:'celina@example.test',haslo:'haslo-proby-4',nazwa:'Celina Odchodzi',rola:'zawodnik'},wydawca=wydawcaProbny([osoba,druga,ala,trzecia]),adres=await wydawca.start()
const uruchomSystemctl=(co,u,korzen=K)=>spawnSync('bash',[join(stub,'systemctl'),co,u],{env:{...srod,KORZEN:korzen}})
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
    for(const x of ['useradd --system --user-group --no-create-home','ufw limit 2222/tcp','ufw allow 443/tcp','ufw default deny incoming','ufw --force enable','unattended-upgrades','python3-pil','timedatectl set-ntp true'])assert.ok(d.includes(x),x)
    assert.ok(!d.includes('start biegamy-one@test'),'bez logowania usługa nie startuje')
    assert.deepEqual(['etc/biegamy-one/test','etc/biegamy-one/test/klucz-kopii','etc/biegamy-one/test/konfiguracja.json','var/lib/biegamy-one/test','var/lib/biegamy-one/test/bazy'].map(tryb),['750','640','640','700','700'])
    assert.match(czytaj('etc/biegamy-one/test/klucz-kopii'),/^[0-9a-f]{64}\n$/)
    const dom='opt/biegamy-one/test/wydania/'+HEAD
    assert.ok(!existsSync(join(K,dom,'.git'))&&existsSync(join(K,dom,'one/next-lokalny'))&&existsSync(join(K,dom,'.node/bin/node')))
    assert.ok(readdirSync(join(K,dom),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).every(f=>!(statSync(join(f.parentPath,f.name)).mode&0o022)),'kodu wydania nikt nie zmieni')
    assert.deepEqual([konf().tryb,konf().port,konf().logowanie,konf().miejsca],['test',8291,null,20])
  })
  await krok('Powtórna instalacja niczego nie zmienia',async()=>{
    const przed=odcisk('etc','usr/local')
    await instaluj(...baza)
    assert.equal(odcisk('etc','usr/local'),przed)
  })
  await krok('Dwa środowiska na jednym serwerze: osobne klucze, porty i strony HTTPS',async()=>{
    await instaluj('--srodowisko','beta','--domena','one.example.com','--email','filip@example.com','--wydanie',HEAD)
    const c=czytaj('etc/caddy/Caddyfile')
    for(const x of ['one.example.com {','test.one.example.com {','127.0.0.1:8191','127.0.0.1:8291','127.0.0.1:8192','127.0.0.1:8292','email filip@example.com','Origin https://test.one.example.com','Content-Security-Policy http://127.0.0.1:8291 https://test.one.example.com','Content-Security-Policy http://127.0.0.1:8191 https://one.example.com'])assert.ok(c.includes(x),x)
    assert.ok(!c.includes('{$'))
    assert.notEqual(czytaj('etc/biegamy-one/beta/klucz-kopii'),czytaj('etc/biegamy-one/test/klucz-kopii'))
    assert.equal(JSON.parse(czytaj('etc/biegamy-one/beta/konfiguracja.json')).tryb,'beta')
  })
  const nadzor=()=>fetch('http://127.0.0.1:8292/szczegoly').then(r=>r.json()),wydanie=async()=>(await nadzor()).commit
  const wejscie=async q=>{const r=await fetch('http://127.0.0.1:8291/v1',{method:'POST',headers:{origin:'http://127.0.0.1:8291','content-type':'application/json'},body:JSON.stringify({typ:'wejscie',q})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const dowod=async o=>(await (await fetch(adres+'/token?grant_type=password',{method:'POST',headers:{apikey:wydawca.kluczPubliczny,'content-type':'application/json'},body:JSON.stringify({email:o.email,password:o.haslo})})).json()).access_token
  const katalogiDaleko=()=>readdirSync(daleko).sort(),wSrodku=(kat,co)=>readdirSync(join(daleko,kat,co)).sort()
  let nowa,basia,kluczPrywatny,zestaw
  await krok('Bez drugiej lokalizacji One nie startuje. Z nią rusza, a pierwsza kopia i świadek wychodzą od razu',async()=>{
    // Próbny wydawca działa bez https, więc tylko tutaj usługa pracuje w trybie "proba".
    writeFileSync(join(K,'etc/biegamy-one/test/konfiguracja.json'),JSON.stringify({...konf(),tryb:'proba'},null,1)+'\n')
    const plik=join(dir,'logowanie.json')
    writeFileSync(plik,JSON.stringify({wydawca:adres,klucz:wydawca.kluczPubliczny,sprawdzanie:'wydawca',strona:'x'}))
    assert.match(await instaluj(...baza,'--logowanie',plik),/Został jeden krok[\s\S]+druga-lokalizacja test/)
    assert.ok(!existsSync(join(K,'run/test.pid')))
    const ekran=await wTerminalu(ustawDruga(K),K,'druga-lokalizacja','test')
    assert.match(ekran,/Druga lokalizacja działa/)
    kluczPrywatny=/AGE-SECRET-KEY-[A-Z0-9]+/.exec(ekran)[0]
    assert.equal(await wydanie(),HEAD)
    const [kat]=katalogiDaleko()
    assert.deepEqual([wSrodku(kat,'rejestr').length,wSrodku(kat,'kopie').length,listy.at(-1).slice(0,2)],[1,1,'0:'])
    // Klucza prywatnego nie ma nigdzie na serwerze.
    for(const f of readdirSync(join(K,'etc'),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()))assert.ok(!readFileSync(join(f.parentPath,f.name)).includes(kluczPrywatny),f.name)
    assert.deepEqual([tryb('etc/biegamy-one/test/lustro.json'),tryb('etc/biegamy-one/test/lustro-ssh')],['600','600'])
    assert.match(await instaluj(...baza),/GOTOWE\. One działa/)
    // Zamknięta Beta: samo konto BiegaMy.run nie wystarcza, a linki wydaje jedno polecenie.
    const zaloz=async(o,kod)=>wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(o),nazwa:o.nazwa,...(kod?{kod}:{})})
    assert.equal((await zaloz(osoba)).s,403)
    const kody=[...(await one('zapros','test','2')).matchAll(/^https:\/\/test\.one\.example\.com\/genesis#zaproszenie=([a-z2-9-]{19})$/gm)].map(x=>x[1])
    assert.equal(kody.length,2)
    assert.match(await nieOne('zapros','test','19'),/Wolnych miejsc: 18/)
    nowa=await zaloz(osoba,kody[0])
    basia=await zaloz(druga,kody[1])
    assert.deepEqual([nowa.s,basia.s,(await one('zaproszenia','test')).trim()],[200,200,'Zajęte miejsca: 2. Zaproszenia w drodze: 0.'])
    nowa=nowa.j
    basia=basia.j
    assert.match(await one('stan'),/usługa: active, wydanie: [0-9a-f]{12}\nstan: ok/)
    zestaw=await one('zestaw','test')
    assert.match(zestaw,/klucz-kopii: [0-9a-f]{64}/)
    await one('kopia','test')
    await one('wyslij','test')
  })
  const zyje=async()=>(await (await fetch('http://127.0.0.1:8291/v1',{method:'POST',headers:{origin:'http://127.0.0.1:8291','content-type':'application/json'},body:'{"typ":"czyKod"}'})).json())
  await krok('Aktualizacja: próba na kopii danych, zmiana wydania, dane zostają',async()=>{
    assert.equal(JSON.parse((await one('wydaj','test',dobre)).replace(/^[^{]*/,'')).wynik,'wdrozone')
    assert.deepEqual([await wydanie(),await zyje()],[dobre,'konto'])
    assert.ok(readFileSync(join(K,'var/lib/biegamy-one/test/bazy/genesis.sqlite')).includes(osoba.nazwa))
  })
  await krok('Zepsute wydanie i commit spoza zatwierdzonej gałęzi nie zatrzymują usługi',async()=>{
    assert.match(await nieOne('wydaj','test',zepsute),/próba na kopii: zepsute wydanie[\s\S]*"wynik": "odrzucone"/)
    assert.match(await nieOne('wydaj','test',obce),/nie leży na gałęzi/)
    assert.equal(await wydanie(),dobre)
  })
  await krok('Powrót do poprzedniego wydania jednym poleceniem',async()=>{
    assert.match(await one('cofnij','test'),/"wynik": "cofniete"/)
    assert.equal(await wydanie(),HEAD)
  })
  await krok('Wydanie, które zmienia budowę baz: usunięte konto znika ze starszych kopii, a powrót najpierw mówi, co zabierze',async()=>{
    const [kodZ]=[...(await one('zapros','test','1')).matchAll(/#zaproszenie=([a-z2-9-]{19})$/gm)].map(x=>x[1])
    const zaloguj=async o=>wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(o)}),kopie=join(K,'var/lib/biegamy-one/test/kopie')
    assert.equal((await wejscie({typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(trzecia),nazwa:trzecia.nazwa,kod:kodZ})).s,200)
    const zCelina=()=>readdirSync(kopie).filter(n=>n.startsWith('kopia-')&&readFileSync(join(kopie,n,'genesis.sqlite')).includes(trzecia.nazwa)).length
    await one('wydaj','test',nowsze)
    assert.deepEqual([await wydanie(),zCelina()>0],[nowsze,true])
    const {j:celina}=await zaloguj(trzecia)
    assert.equal((await wejscie({typ:'usunKonto',zeton:celina.zeton,konto:celina.konto,dostawca:'biegamy',dowod:await dowod(trzecia),potwierdzenie:'USUŃ KONTO',klucz:'u'})).s,200)
    for(let i=0;i<100&&(await nadzor()).kopia.nieoczyszczone;i++)await new Promise(r=>setTimeout(r,200))
    assert.deepEqual([(await nadzor()).uwagi,zCelina()],[[],0])
    assert.match(await nieOne('cofnij','test'),/"wynik": "zgoda"[\s\S]*Późniejsze zapisy znikną z aplikacji[\s\S]*z-danymi/)
    assert.equal(await wydanie(),nowsze)
    assert.match(await one('cofnij','test','z-danymi'),/"wynik": "cofniete"[\s\S]*"zmienione": \[\s*"genesis"\s*\]/)
    assert.equal(await wydanie(),HEAD)
    assert.deepEqual([(await zaloguj(trzecia)).s,(await zaloguj(druga)).s],[401,200])
    await one('kopia','test')
    await one('wyslij','test')
    assert.equal(listy.at(-1).slice(0,2),'1:')
  })
  await krok('Usługa, która żyje i nie odpowiada, startuje od nowa po trzech próbach',async()=>{
    const pid=()=>Number(czytaj('run/test.pid')),stary=pid()
    process.kill(stary,'SIGSTOP')
    program('curl','exit 28\n')
    await one('stroz','test');await one('stroz','test')
    assert.equal(pid(),stary)
    assert.match(await one('stroz','test'),/Uruchamiam ją ponownie/)
    assert.notEqual(pid(),stary)
    program('curl',curlProby)
    for(let i=0;i<50;i++)try{await wydanie();break}catch{await new Promise(r=>setTimeout(r,200))}
    assert.equal(await wydanie(),HEAD)
  })
  await krok('Operator z wiersza poleceń: organizacje, biegi z pliku, zawieszenie konta, drugi operator',async()=>{
    const zaloguj=async()=>wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(druga)}),lista=async()=>(await one('organizacje','test')).trim()
    assert.equal(await lista(),'Nie ma jeszcze żadnej organizacji.')
    let {zeton}=(await zaloguj()).j
    assert.equal((await wejscie({typ:'zaloz',zeton,id:'las',nazwa:'Studio Las',rodzaj:'studio',klucz:'o'})).s,200)
    assert.equal(await lista(),'las  Studio Las  osoby: 1  biegi z pliku: nie')
    assert.match(await nieOne('dopusc-fit','test','brak'),/Nie znaleziono organizacji/)
    assert.match(await nieOne('dopusc-fit','beta','las'),/osobnej decyzji dyrektora/)
    assert.match(await one('dopusc-fit','test','las'),/Dopuszczona/)
    assert.equal(await lista(),'las  Studio Las  osoby: 1  biegi z pliku: tak')
    assert.match(await one('cofnij-fit','test','las','koniec próby'),/Zatwierdzone biegi zostają/)
    assert.match(await one('zawies','test',basia.konto,'zgubiony telefon'),/Nic nie zostało usunięte/)
    assert.deepEqual([(await wejscie({typ:'ja',zeton})).s,(await zaloguj()).s],[401,401])
    assert.match(await one('przywroc','test',basia.konto),/znowu działa/)
    zeton=(await zaloguj()).j.zeton
    assert.deepEqual((await wejscie({typ:'ja',zeton})).j.role.map(r=>r.org),['las'])
    await one('operator','test',basia.konto)
    assert.match(await nieOne('operator','test',nowa.konto),/dopisując na końcu słowo: kolejny/)
  })
  await krok('Paczka z błędami serwera dla kogoś, kto naprawia: jeden plik, bez danych osób',async()=>{
    const wynik=await one('diagnostyka','test'),plik=/Paczka: (\S+)/.exec(wynik)?.[1]
    assert.match(wynik,/Nie ma w niej danych osób/)
    const p=JSON.parse(readFileSync(plik,'utf8'))
    assert.deepEqual([p.format,p.wydanie,p.usluga.stan!=='nie odpowiada',p.usluga.bledy.dziala],['biegamy-one-diagnostyka',HEAD.slice(0,8),true,true])
    for(const x of [basia,nowa,druga])for(const v of [x.konto,x.email,x.nazwa])if(v)assert.ok(!JSON.stringify(p).includes(v))
    assert.equal(statSync(plik).mode&0o077,0,'paczkę czyta tylko konto usługi')
  })
  await krok('Wniosek o usunięcie konta z wiersza poleceń, przy pracującej usłudze',async()=>{
    // Kopia sprzed usunięcia, odłączona. Nikt jej nie wyczyści.
    const [kat]=katalogiDaleko()
    cpSync(join(daleko,kat),join(dir,'odlaczona'),{recursive:true})
    assert.equal(JSON.parse(await one('usun','test',nowa.konto)).zdarzenia,1)
    assert.equal((await wejscie({typ:'ja',zeton:nowa.zeton})).s,401)
    // Serwer zauważa polecenie z innego procesu najpóźniej po minucie, także bez ruchu.
    for(let i=0;i<75&&(await nadzor()).lustro.usuniec!==2;i++)await new Promise(r=>setTimeout(r,1000))
    await one('wyslij','test')
    assert.equal(listy.at(-1).slice(0,2),'2:')
  })
  await krok('Przejście: paczka ze starej bazy, wczytanie przy zatrzymanej usłudze, plik powrotu, hasła nigdzie nie ma',async()=>{
    const pg=staraBaza({teraz:Date.now()-86400000,zwyklych:0}),tajne='haslo-starej-bazy-'+Date.now(),kat=join(K,'var/lib/biegamy-one/test/przejscie')
    const polacz=[{gdy:'Adres starej bazy',odpowiedz:pg.polaczenie.PGHOST},{gdy:'Port',odpowiedz:''},{gdy:'Użytkownik',odpowiedz:'postgres'},{gdy:'Hasło tej roli',odpowiedz:tajne}],w=(kroki,...a)=>wTerminalu(kroki,K,'przejscie','test',...a)
    try{
      assert.match(await one('przejscie','test','rola'),/create role one_eksport login bypassrls/)
      assert.match(await nieOne('przejscie','test','wczytaj'),/nie ma paczki/)
      const ekran=await w([{gdy:'Wklej certyfikat bazy',odpowiedz:'-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----'},...polacz],'sprawdz')
      assert.match(ekran,/Baza syntetyczna[\s\S]*Mapa zna każdą tabelę i kolumnę/)
      assert.ok(!ekran.includes(tajne),'hasło nie pojawia się na ekranie')
      assert.match(await w(polacz,'eksport'),/Paczka gotowa/)
      // Zdjęcia i awatary leżą poza bazą. Pobiera je człowiek, a na serwerze zostają tylko wybrane.
      const pobrane=join(dir,'pobrane'),zdjecie=pg.zapytaj('select zdjecie_sciezka s from public.wpisy where zdjecie_sciezka is not null')[0].s
      for(const p of ['wpisy-zdjecia/'+zdjecie,'wpisy-zdjecia/'+zdjecie.replace(/[^/]+$/,'niczyje.jpg'),'biegamy-assets/avatars/'+uid(OSOBY.ala)+'.jpg']){mkdirSync(join(pobrane,p,'..'),{recursive:true});cpSync(join(repo,'one/widoki/konta.jpg'),join(pobrane,p))}
      assert.match(await nieOne('przejscie','test','obrazy',dir),/podaj katalog, w którym leżą wpisy-zdjecia/)
      assert.match(await one('przejscie','test','obrazy',pobrane),/Zdjęcia przy wpisach 1, awatary 1\nNastępne wczytaj/)
      assert.deepEqual([readdirSync(join(kat,'obrazy')).length,existsSync(join(kat,'pobrane'))],[2,false],'ten sam plik raz i spis, bez pobranych')
      assert.match(await nieOne('przejscie','test','wczytaj'),/Wskaż właściciela organizacji[\s\S]*One działa dalej/)
      const testerzy=join(dir,'testerzy.txt')
      writeFileSync(testerzy,uid(OSOBY.trener)+'\n'+uid(OSOBY.ala)+'\n')
      assert.match(await one('przejscie','test','wczytaj','--wlasciciel',uid(OSOBY.trener),'--fala',testerzy),/dane syntetyczne[\s\S]*Kopia sprzed wczytania: kopia-[\s\S]*Nowe osoby 2,[\s\S]*Zdjęcia przy wpisach 1, awatary do oceny moderatora 1[\s\S]*ROZLICZENIE: ZGODNE[\s\S]*One znowu działa/)
      assert.match(await one('przejscie','test','wczytaj'),/ROZLICZENIE: ZGODNE[\s\S]*One znowu działa/)
      for(let i=0;i<50;i++)try{await wydanie();break}catch{await new Promise(r=>setTimeout(r,200))}
      const l=await wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(ala)})
      assert.deepEqual([l.s,(await wejscie({typ:'ja',zeton:l.j.zeton})).j.role.map(r=>r.org+'/'+r.rola)],[200,['biegamy/zawodnik']],'to samo logowanie, bez rejestracji i bez zaproszenia')
      assert.match(await one('przejscie','test','wczytaj'),/Nowe osoby 0, biegi w dziennikach 0/)
      assert.match(await one('przejscie','test','rozlicz'),/^ROZLICZENIE: ZGODNE/m)
      // Licznik akcji czyta ze świeżej kopii: One w tym czasie nie staje.
      const pid=czytaj('run/test.pid')
      assert.match(await w(polacz,'licznik'),/Akcja dla-fabianka, licznik w starej bazie: [\s\S]*Licznik ma już wszystko/)
      assert.equal(czytaj('run/test.pid'),pid)
      assert.match(await w(polacz,'powrot'),/Zapisano [^\n]+\.sql\. Nic nie zostało wykonane/)
      const pliki=readdirSync(kat),plik=pliki.find(n=>n.endsWith('.sql'))
      assert.deepEqual([pliki.length,tryb('var/lib/biegamy-one/test/przejscie'),tryb('var/lib/biegamy-one/test/przejscie/'+plik)],[6,'700','600'])
      for(const f of readdirSync(K,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&!f.parentPath.includes('/opt/')))assert.ok(!readFileSync(join(f.parentPath,f.name)).includes(tajne),f.name)
      assert.deepEqual(readdirSync('/dev/shm').filter(n=>n.startsWith('biegamy-one.')),[])
      await w([{gdy:'Usunąć wszystkie paczki',odpowiedz:'t'}],'posprzataj')
      assert.ok(!existsSync(kat)&&!existsSync(join(K,'etc/biegamy-one/test/stara-baza.crt')))
      for(let i=0;i<50;i++)try{await wydanie();break}catch{await new Promise(r=>setTimeout(r,200))}
    }finally{pg.zamknij()}
  })
  await krok('Strona główna: stara aplikacja jak na GitHub Pages, a gdy nic nie odpowiada, zostaje poprzednia',async()=>{
    assert.match(await one('strona'),/nie jest jeszcze na tym serwerze/)
    assert.match(await nieOne('strona','one'),/Najpierw: biegamy-one strona przygotuj/)
    g(zrodlo,'update-ref','refs/heads/main',HEAD)
    assert.match(await nieOne('strona','przygotuj','example.com',obce),/nie leży na gałęzi main/)
    assert.match(await one('strona','przygotuj','example.com',HEAD),/jest gotowa/)
    const stara='opt/biegamy-one/stara/biezaca',jest=n=>existsSync(join(K,stara,n))
    assert.deepEqual([['zawodnik.html','index.html','sw.js','manifest.json','CNAME','js','css'].filter(n=>!jest(n)),['one','tests','tools','docs','supabase','.github','.git','CLAUDE.md','journal.txt'].filter(jest)],[[],[]])
    assert.match(czytaj(stara+'/zawodnik.html'),/\.js\?v=[0-9a-f]+/)
    assert.match(await one('strona'),/example\.com: przygotowana, stara aplikacja z commita [0-9a-f]{12}/)
    assert.match(await nieOne('strona','one'),/Najpierw: biegamy-one strona stara/)
    // Strona przygotowana nie trafia do Caddy, dopóki domena nie wskazuje na ten serwer.
    await instaluj(...baza)
    assert.doesNotMatch(czytaj('etc/caddy/Caddyfile'),/^example\.com \{$/m)
    // Pierwszy raz: domena wskazuje już tutaj, więc strona zostaje, choć certyfikatu jeszcze nie ma. Potem ponowny instalator jej nie gubi.
    assert.match(await nieOne('strona','stara'),/Caddy próbuje dalej sam[\s\S]*"wynik": "czeka"/)
    await instaluj(...baza)
    const przed=czytaj('etc/caddy/Caddyfile')
    assert.match(przed,/^example\.com \{$/m)
    assert.match(await nieOne('strona','one'),/Wracam do poprzedniej[\s\S]*"wynik": "wycofane"/)
    assert.equal(czytaj('etc/caddy/Caddyfile'),przed)
    assert.match(await one('strona'),/example\.com: stara,/)
  })
  // Zamknięta Beta w swoim prawdziwym trybie. Wydawca logowania stoi za https, jak Supabase, więc nic nie udaje laboratorium.
  const braki=t=>[...t.matchAll(/^  BRAK  (.+)$/gm)].map(x=>x[1])
  await krok('Beta przed zgodą: jedno polecenie wypisuje, czego brakuje, i nic nie uruchamia',async()=>{
    const lista=await nieOne('gotowosc','beta')
    for(const x of ['zgoda dyrektora jest w tym wydaniu','regulamin, polityka prywatności i zgody na dane o zdrowiu są zatwierdzone','logowanie kontami BiegaMy.run','kopie i świadek usunięć docierają poza serwer','jest operator platformy'])assert.ok(braki(lista).includes(x),x)
    assert.match(lista,/BETA, one\.example\.com, wydanie [0-9a-f]{12}[\s\S]*Regulamin[^\n]*oznaczenie PROJEKT[\s\S]*Zostało: \d+\./)
    assert.ok(!existsSync(join(K,'run/beta.pid')))
  })
  await krok('Zgoda to jeden commit: Beta rusza, wchodzi się z zaproszeniem i regulaminem, a lista gotowości się skraca',async()=>{
    // Dokładnie to, co ma zrobić prawdziwy commit: zamek i zatwierdzone teksty.
    g(robota,'checkout','-q',dobre,'--','one')
    zmien('one/hosting/decyzje.mjs',[/BETA_DOZWOLONA=false/,'BETA_DOZWOLONA=true'])
    const samZamek=(g(robota,'commit','-qam','sam zamek, bez dokumentów'),g(robota,'rev-parse','HEAD'))
    const zatwierdzony=[/^> \*\*PROJEKT[^\n]*$/m,'> Obowiązuje od 2.01.2027.']
    for(const d of ['REGULAMIN-BETY.md','POLITYKA-PRYWATNOSCI.md'])zmien('one/dokumenty/'+d,zatwierdzony,[/\[([^\]]+)\](?!\()/g,'uzupełnione'])
    zmien('one/dokumenty/ZGODY-ZDROWIE.md',zatwierdzony)
    g(robota,'commit','-qam','zgoda dyrektora, próba')
    const zgoda=g(robota,'rev-parse','HEAD'),kolejne=g(robota,'commit-tree',zgoda+'^{tree}','-p',zgoda,'-m','kolejne wydanie Bety')
    g(robota,'push','-q','origin',kolejne+':refs/heads/wydania')
    const proxy=tls.createServer({key:readFileSync(join(dir,'tls.key')),cert:readFileSync(join(dir,'tls.crt'))},s=>{const c=net.connect(Number(new URL(adres).port),'127.0.0.1');for(const x of [s,c])x.on('error',()=>{s.destroy();c.destroy()});s.pipe(c).pipe(s)}).listen(0,'127.0.0.1')
    await once(proxy,'listening')
    const wydawcaBety='https://localhost:'+proxy.address().port+'/auth/v1',plik=join(dir,'logowanie-beta.json'),daleko2=join(dir,'druga-bety'),beta=(...a)=>instaluj('--srodowisko','beta','--domena','one.example.com','--email','filip@example.com',...a)
    wydawca.podAdresem(wydawcaBety)
    mkdirSync(daleko2)
    writeFileSync(plik,JSON.stringify({wydawca:wydawcaBety,klucz:wydawca.kluczPubliczny,sprawdzanie:'wydawca'}))
    const zapytaj=async q=>{const o='http://127.0.0.1:8191',r=await fetch(o+'/v1',{method:'POST',headers:{origin:o,'content-type':'application/json'},body:JSON.stringify({typ:'wejscie',q})});return {s:r.status,j:await r.json().catch(()=>null)}}
    const nadzorBety=()=>fetch('http://127.0.0.1:8192/szczegoly').then(r=>r.json()),usterki=()=>readFileSync(join(dir,'usluga.log'),'utf8')
    try{
      // Sam zamek nie wystarcza: bez zatwierdzonych dokumentów One odmawia startu.
      assert.match(await beta('--wydanie',samZamek,'--logowanie',plik),/Został jeden krok/)
      uruchomSystemctl('start','biegamy-one@beta')
      for(let i=0;i<60&&!/zatwierdzony regulamin/.test(usterki());i++)await new Promise(r=>setTimeout(r,250))
      assert.match(usterki(),/Beta czeka na zatwierdzony regulamin, politykę prywatności i zgody na dane o zdrowiu\. Miejsc do uzupełnienia: \d+/)
      uruchomSystemctl('stop','biegamy-one@beta')
      assert.match(await beta('--wydanie',zgoda),/Został jeden krok/)
      const rozmowa=ustawDruga(K).map(k=>k.gdy.includes('Adres drugiej')?{...k,odpowiedz:'root@127.0.0.1:'+daleko2}:k.gdy.includes('świadka')?{...k,odpowiedz:adresSwiadka+'-beta'}:k.kopiuj?kluczSsh(K,'beta')[0]:k)
      const ekran=await wTerminalu(rozmowa,K,'druga-lokalizacja','beta'),klucz=/AGE-SECRET-KEY-[A-Z0-9]+/.exec(ekran)[0]
      assert.match(ekran,/Druga lokalizacja działa/)
      assert.deepEqual([(await nadzorBety()).commit,(await nadzorBety()).stan],[zgoda,'ok'])
      const {regulamin,zaproszenia,laboratorium}=(await zapytaj({typ:'dostawcy'})).j
      assert.deepEqual([typeof regulamin,zaproszenia,laboratorium],['string',true,false])
      const kody=[...(await one('zapros','beta','3')).matchAll(/^https:\/\/one\.example\.com\/genesis#zaproszenie=([a-z2-9-]{19})$/gm)].map(x=>x[1])
      const zaloz=async(o,i,dodatek={regulamin})=>zapytaj({typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(o),nazwa:o.nazwa,kod:kody[i],...dodatek})
      assert.equal((await zaloz(osoba,0,{})).s,428,'bez regulaminu nie ma profilu, a kod zostaje')
      const [ania,basia]=[await zaloz(osoba,0),await zaloz(druga,1)]
      assert.deepEqual([ania.s,basia.s],[200,200])
      await one('operator','beta',ania.j.konto)
      assert.equal((await zapytaj({typ:'zaloz',zeton:basia.j.zeton,id:'klub-bety',nazwa:'Klub Bety',rodzaj:'studio',klucz:'z'})).s,200)
      assert.match(await nieOne('dopusc-fit','beta','klub-bety'),/osobnej decyzji dyrektora/)
      assert.match(await wTerminalu([{gdy:'Którą odtworzyć',odpowiedz:''},{gdy:'Klucz prywatny kopii',odpowiedz:klucz},{gdy:'wklej ostatni wpis',odpowiedz:listyBety.at(-1).split('\n')[0]}],K,'proba-odtworzenia','beta'),/PRÓBA UDANA/)
      for(let i=0;i<5;i++)await new Promise(ok=>http.get({host:'127.0.0.1',port:8192,path:'/zdrowie',headers:{'x-forwarded-for':'203.0.113.99'}},r=>r.resume().on('end',ok)))
      // Zostaje tylko to, czego w tej próbie naprawdę nie ma: prawdziwe logowanie, certyfikat, druga osoba do odwołań, zegarki, SSH bez haseł i wydanie na teście.
      const lista=await nieOne('gotowosc','beta')
      assert.deepEqual(braki(lista),['to samo wydanie działa na środowisku testowym','logowanie kontami BiegaMy.run','HTTPS odpowiada','zgłoszenia i odwołania mają dwie różne osoby','zegarki łączą się przez intervals.icu','serwer przyjmuje tylko klucze SSH, bez haseł'],lista)
      // Aktualizacja i powrót w tym samym trybie, z prawdziwymi osobami w bazie.
      assert.match(await one('wydaj','beta',kolejne),/"wynik": "wdrozone"[^}]*\}\n$/)
      assert.equal((await nadzorBety()).commit,kolejne)
      const wrocila=await zapytaj({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(druga)})
      assert.deepEqual((await zapytaj({typ:'ja',zeton:wrocila.j.zeton})).j.role.map(r=>r.org),['klub-bety'])
      assert.match(await one('cofnij','beta'),/"wynik": "cofniete"/)
      assert.equal((await nadzorBety()).commit,zgoda)
      assert.ok(!/"tryb":"proba"/.test(usterki().split('\n').filter(w=>w.includes(zgoda)).join()),'żaden start Bety nie udawał laboratorium')
    }finally{
      uruchomSystemctl('stop','biegamy-one@beta')
      wydawca.podAdresem(adres)
      proxy.close()
    }
  })
  const swiadek=()=>listy.at(-1).split('\n')[0]
  await krok('Próba odtworzenia z drugiej lokalizacji niczego na serwerze nie zmienia',async()=>{
    const przed=odcisk('var/lib/biegamy-one/test/bazy')
    const ekran=await wTerminalu([{gdy:'Którą odtworzyć',odpowiedz:''},{gdy:'Klucz prywatny kopii',odpowiedz:kluczPrywatny},{gdy:'wklej ostatni wpis',odpowiedz:swiadek()}],K,'proba-odtworzenia','test')
    assert.match(ekran,/PRÓBA UDANA/)
    assert.ok(!ekran.includes(kluczPrywatny),'klucz nie pojawia się na ekranie')
    assert.equal(odcisk('var/lib/biegamy-one/test/bazy'),przed)
    assert.deepEqual(readdirSync(join(K,'var/lib/biegamy-one')).filter(n=>n.startsWith('odzysk')),[])
  })
  await krok('Utrata serwera: nowy serwer, stara odłączona kopia, usunięte konto nie wraca, pozostali pracują dalej',async()=>{
    uruchomSystemctl('stop','biegamy-one@test')
    const [kat]=katalogiDaleko(),p=join(dir,'klucz-z-zestawu')
    // Zostaje tylko kopia sprzed usunięcia, ale rejestr i świadek są najnowsze.
    rmSync(join(daleko,kat,'kopie'),{recursive:true})
    cpSync(join(dir,'odlaczona/kopie'),join(daleko,kat,'kopie'),{recursive:true})
    writeFileSync(p,/klucz-kopii: ([0-9a-f]{64})/.exec(zestaw)[1]+'\n')
    const nowy=(...a)=>uruchom(join(tu,'instaluj.sh'),a,{korzen:K2})
    await nowy(...baza,'--klucz-kopii',p)
    const konfN=join(K2,'etc/biegamy-one/test/konfiguracja.json')
    writeFileSync(konfN,JSON.stringify({...JSON.parse(readFileSync(konfN,'utf8')),tryb:'proba'},null,1)+'\n')
    assert.match(await nowy(...baza,'--klucz-kopii',p,'--logowanie',join(dir,'logowanie.json')),/Po awarii starego serwera zamiast tego:\s+biegamy-one odtworz test/)
    const pytania=s=>[{gdy:'Adres katalogu z kopiami',odpowiedz:adresDaleko+'/'+kat},{gdy:'Port SSH',odpowiedz:String(portSsh)},...kluczSsh(K2),{gdy:'Którą odtworzyć',odpowiedz:''},{gdy:'Klucz prywatny kopii',odpowiedz:kluczPrywatny},{gdy:'wklej ostatni wpis',odpowiedz:s}]
    // Pomyłka przy świadku: nic nie zostaje wgrane i nic nie startuje.
    await assert.rejects(uruchom(join(K2,'usr/local/sbin/biegamy-one'),['odtworz','test'],{korzen:K2,rozmowa:pytania('7:'+'a'.repeat(64))}),/Brakuje usunięć/)
    assert.deepEqual([readdirSync(join(K2,'var/lib/biegamy-one/test/bazy')),existsSync(join(K2,'run/test.pid'))],[[],false])
    const ekran=await wTerminalu([...pytania(swiadek()),...ustawDruga(K2)],K2,'odtworz','test')
    assert.match(ekran,/"ponowioneUsuniecia":1,"kwarantanna":false/)
    assert.match(ekran,/Druga lokalizacja działa/)
    assert.deepEqual([(await wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(osoba)})).s,(await wejscie({typ:'zaloguj',dostawca:'biegamy',dowod:await dowod(druga)})).s],[401,200])
    for(const f of readdirSync(join(K2,'var/lib/biegamy-one/test'),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()))assert.ok(!readFileSync(join(f.parentPath,f.name)).includes(osoba.nazwa),f.name)
    assert.equal(katalogiDaleko().length,2,'nowy serwer ma własny katalog')
    uruchomSystemctl('stop','biegamy-one@test',K2)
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
  for(const n of ['usluga.log','lustro.log'])if(existsSync(join(dir,n)))console.error('== '+n+'\n'+readFileSync(join(dir,n),'utf8').slice(-2000))
}finally{
  for(const k of [K,K2])uruchomSystemctl('stop','biegamy-one@test',k)
  uruchomSystemctl('stop','biegamy-one@beta')
  ssh.kill()
  skrzynka.closeAllConnections();skrzynka.close()
  await wydawca.zamknij()
  serwerNode.closeAllConnections();serwerNode.close()
  rmSync(dir,{recursive:true,force:true})
  process.exit(kod)
}
