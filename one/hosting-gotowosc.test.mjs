import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {PRODUKCJA} from './hosting/decyzje.mjs'
import {nadzor} from './hosting/nadzor.mjs'
import {ocena,raport,zapytajHttps} from './hosting/vps/gotowosc.mjs'

const T=Date.parse('2026-12-31T10:00:00Z'),H=3600000,DOBA=24*H,SHA='a'.repeat(40)
// Serwer, na którym niczego nie brakuje.
const pelny=(srodowisko='beta')=>({srodowisko,wydanie:SHA,naTescie:SHA,zgoda:true,braki:[],konfiguracja:{domena:'one.example.com',zegarek:true,logowanie:{wydawca:'https://'+(srodowisko==='beta'?PRODUKCJA:'abcdefghijklmnopqrst')+'.supabase.co/auth/v1'}},
  stan:{stan:'ok',uwagi:[],monitoring:true,lustro:{kopie:T-H,swiadek:T-2*H}},adresy:['203.0.113.7'],moje:['203.0.113.7','2001:db8::7'],certyfikat:T+60*DOBA,https:200,odtworzenie:{czas:T-DOBA},
  ludzie:{operatorzy:1,organizacje:1,zgloszenia:2},ssh:'no',zapora:true,poprawki:true,zegar:true})
const brakuje=(zmien,s='beta')=>{const f=pelny(s);zmien(f);return ocena(f,T).filter(x=>!x.ok).map(x=>x.co)}

test('gotowość: pełny serwer przechodzi, a każdy pojedynczy brak zatrzymuje listę dokładnie w swoim miejscu',()=>{
  assert.deepEqual([brakuje(()=>{}),brakuje(()=>{},'test')],[[],[]])
  const braki=[
    [/zgoda dyrektora/,f=>{f.zgoda=false}],[/to samo wydanie/,f=>{f.naTescie='b'.repeat(40)}],[/to samo wydanie/,f=>{f.wydanie=f.naTescie=null}],[/regulamin, polityka/,f=>{f.braki=['oznaczenie PROJEKT']}],[/regulamin, polityka/,f=>{delete f.braki}],
    [/logowanie kontami/,f=>{f.konfiguracja.logowanie=null}],[/logowanie kontami/,f=>{f.konfiguracja.logowanie.wydawca='https://inny.supabase.co/auth/v1'}],[/nie zgłasza uwag/,f=>{f.stan.stan='uwaga';f.stan.uwagi=['kopia zapasowa jest za stara']}],
    [/adres wskazuje/,f=>{f.adresy=[]}],[/adres wskazuje/,f=>{f.adresy.push('198.51.100.1')}],[/HTTPS/,f=>{f.certyfikat=T+DOBA}],[/HTTPS/,f=>{delete f.certyfikat;delete f.https}],[/HTTPS/,f=>{f.https=503}],
    [/docierają poza serwer/,f=>{f.stan.lustro.swiadek=T-2*DOBA}],[/docierają poza serwer/,f=>{delete f.stan.lustro}],[/udało się odtworzyć/,f=>{f.odtworzenie.czas=T-100*DOBA}],[/udało się odtworzyć/,f=>{delete f.odtworzenie}],
    [/monitoring/,f=>{f.stan.monitoring=false}],[/operator/,f=>{f.ludzie.operatorzy=0}],[/organizacja/,f=>{f.ludzie.organizacje=0}],[/dwie różne osoby/,f=>{f.ludzie.zgloszenia=1}],[/zegarki/,f=>{f.konfiguracja.zegarek=false}],
    [/klucze SSH/,f=>{f.ssh='yes'}],[/klucze SSH/,f=>{delete f.ssh}],[/zapora/,f=>{f.zapora=false}],[/poprawki/,f=>{f.poprawki=false}],[/zegar serwera/,f=>{f.zegar=false}]]
  for(const [co,zmien] of braki){
    const b=brakuje(zmien)
    assert.equal(b.length,1,b.join())
    assert.match(b[0],co)
  }
  // Cisza to nie zgoda: serwer, o którym nic nie wiadomo, nie jest gotowy w żadnym punkcie.
  assert.ok(ocena({srodowisko:'beta'},T).every(x=>!x.ok&&x.zrob))
  assert.match(brakuje(f=>{f.konfiguracja.logowanie.wydawca='https://'+PRODUKCJA+'.supabase.co/auth/v1'},'test')[0],/osobnym projekcie/,'test nie loguje kontami z produkcji')
})

test('raport gotowości: co zrobić przy każdym braku, a pełna lista nadal nie jest zgodą',()=>{
  const f=pelny();f.braki=['Regulamin: 48 godzin'];f.stan.monitoring=false
  const {brak,tekst}=raport(f,T)
  assert.equal(brak,2)
  assert.match(tekst,/^BETA, one\.example\.com, wydanie aaaaaaaaaaaa\n/)
  assert.match(tekst,/  BRAK  regulamin, polityka prywatności i zgody na dane o zdrowiu są zatwierdzone\n        → do uzupełnienia w one\/dokumenty: Regulamin: 48 godzin\n/)
  assert.match(tekst,/Sprawdź sam:[\s\S]*klucz prywatny kopii[\s\S]*Zostało: 2\.$/)
  assert.match(tekst,/Biegi z pliku FIT: tylko porównanie z planem/)
  assert.match(raport(pelny(),T).tekst,/Lista jest pełna\. Zaproszenia: biegamy-one zapros beta <ile>$/)
  assert.doesNotMatch(raport(pelny('test'),T).tekst,/zapros beta|Biegi z pliku FIT/)
})

test('certyfikat i odpowiedź pod publiczną nazwą: prawdziwe TLS, a obcy certyfikat to brak',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'gotowosc-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  execFileSync('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:P-256','-nodes','-days','30','-subj','/CN=one.example.com','-addext','subjectAltName=DNS:one.example.com','-keyout',join(dir,'k'),'-out',join(dir,'c')],{stdio:'ignore'})
  const ca=readFileSync(join(dir,'c')),pytania=[]
  const s=https.createServer({key:readFileSync(join(dir,'k')),cert:ca},(q,r)=>{pytania.push(q.headers.host+q.url);r.writeHead(503).end('{"stan":"uwaga"}')}).listen(0,'127.0.0.1')
  await once(s,'listening')
  t.after(()=>s.close())
  const {port}=s.address(),w=await zapytajHttps('one.example.com',{port,ca})
  assert.deepEqual([w.https,pytania],[503,['one.example.com/zdrowie']])
  assert.ok(Math.abs(w.certyfikat-Date.now()-30*DOBA)<DOBA)
  assert.deepEqual(await zapytajHttps('one.example.com',{port}),{},'certyfikat spoza znanych urzędów')
  assert.deepEqual(await zapytajHttps('inna.example.com',{port,ca}),{},'certyfikat dla innej nazwy')
})

test('nadzór zauważa zewnętrzny monitoring po pięciu pytaniach w godzinę i nie zapisuje, kto pytał',async t=>{
  let teraz=T
  const n=nadzor({zegar:()=>teraz,commit:SHA,katalog:tmpdir(),kopie:()=>({ostatnia:teraz,wynik:'ok',nieoczyszczone:0}),zalegle:()=>0,klucze:()=>({kluczy:1,udane:teraz}),dziennik:()=>1,progi:{miejsce:0,opoznienie:1e9}})
  n.serwer.listen(0,'127.0.0.1')
  await once(n.serwer,'listening')
  t.after(()=>n.zamknij())
  const pytaj=skad=>new Promise(ok=>http.get({host:'127.0.0.1',port:n.serwer.address().port,path:'/zdrowie',headers:skad?{'x-forwarded-for':skad}:{}},r=>r.resume().on('end',ok)))
  for(let i=0;i<8;i++)await pytaj(i%2?'127.0.0.1':undefined)
  assert.equal(n.sprawdz().monitoring,false,'pytania z tego samego serwera się nie liczą')
  for(let i=0;i<4;i++){await pytaj('203.0.113.'+i);teraz+=60000}
  assert.equal(n.sprawdz().monitoring,false,'cztery to jeszcze przypadek')
  await pytaj('203.0.113.9')
  assert.equal(n.sprawdz().monitoring,true)
  assert.ok(!JSON.stringify(n.sprawdz()).includes('203.0.113'))
  teraz+=H
  assert.equal(n.sprawdz().monitoring,false,'gdy monitoring milknie, przestaje się liczyć')
})

test('polecenie ludzie: same liczby, a zgłoszenia liczy w obrębie jednej organizacji',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ludzie-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const g=genesis(join(dir,'genesis.sqlite'))
  for(const id of ['op','ala','ola','ela'])g.utworzKonto(SYSTEM,{id,nazwa:'Osoba '+id})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  for(const [id,w] of [['las','ala'],['rzeka','ela']])g.utworzOrganizacje(SYSTEM,{id,nazwa:id,wlasciciel:w})
  g.nadajRole(SYSTEM,{org:'las',konto:'ola',rola:'zawodnik'})
  const ludzie=()=>{const r=spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting/polecenie.mjs'),'ludzie',dir],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}});assert.equal(r.status,0,r.stderr);return r.stdout}
  for(const [org,konto,zakres] of [['las','ala','wszystko'],['rzeka','ela','wszystko'],['las','ola','zdjecia']])g.wyznaczModeratora(SYSTEM,{org,konto,zakres})
  assert.deepEqual(JSON.parse(ludzie()),{operatorzy:1,organizacje:2,zgloszenia:1,zajete:3,czekaja:0},'dwie osoby w dwóch organizacjach nie rozpatrzą nawzajem swoich decyzji')
  g.wyznaczModeratora(SYSTEM,{org:'las',konto:'ola',zakres:'wszystko'})
  assert.equal(JSON.parse(ludzie()).zgloszenia,2)
  assert.ok(!ludzie().includes('Osoba'))
  g.zamknij()
})
