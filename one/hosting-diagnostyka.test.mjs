// Dziennik błędów u gospodarza One: obok baz, w nadzorze, po nagłym końcu procesu i jako paczka dla kogoś, kto naprawia.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {wydawcaProbny,totp,nowySekret} from './convergence/wydawca-probny.mjs'
import {gospodarz} from './hosting/gospodarz.mjs'
import {plikiW,spisKopii} from './hosting/kopie.mjs'

const WIOLA={email:'wiola@example.test',haslo:'haslo-wioli-2',nazwa:'Wiola Testowa',rola:'trener',totp:nowySekret()},ANIA={email:'ania@example.test',haslo:'haslo-ani-1',nazwa:'Ania Testowa',rola:'zawodnik'}
const TAJNE=['Wiola','wiola@example.test','haslo-wioli-2','Ania','ania@example.test','haslo-ani-1','tetno-187','Boli mnie lewe kolano']
const zaden=(tekst,skad)=>{for(const x of TAJNE)assert.ok(!tekst.includes(x),skad+' zawiera: '+x)}
const wszystko=katalog=>readdirSync(katalog).map(n=>readFileSync(join(katalog,n),'utf8')).join('\n')
async function miejsce(t){
  const dir=mkdtempSync(join(tmpdir(),'hosting-diagnostyka-')),w=wydawcaProbny([ANIA,WIOLA]),adres=await w.start(),kolejno=[]
  t.after(async()=>{for(const f of kolejno.reverse())await f();await w.zamknij();rmSync(dir,{recursive:true,force:true})})
  return {dir,bazy:join(dir,'bazy'),kopie:join(dir,'kopie'),dziennik:join(dir,'diagnostyka'),logowanie:{wydawca:adres,klucz:w.kluczPubliczny},w,adres,po:f=>void kolejno.push(f)}
}
async function dowod(m,o){
  const zapytaj=async(sciezka,tresc,z)=>(await fetch(m.adres+sciezka,{method:'POST',headers:{apikey:m.w.kluczPubliczny,'content-type':'application/json',...(z?{authorization:'Bearer '+z}:{})},body:JSON.stringify(tresc)})).json()
  const s=await zapytaj('/token?grant_type=password',{email:o.email,password:o.haslo})
  if(!o.totp)return s.access_token
  const [f]=s.user.factors,c=await zapytaj('/factors/'+f.id+'/challenge',{},s.access_token)
  return (await zapytaj('/factors/'+f.id+'/verify',{challenge_id:c.id,code:totp(o.totp,Date.now())},s.access_token)).access_token
}
// Trenerka zakłada miejsce i zaprasza zawodniczkę. Dalej próbę prowadzi zawodniczka.
async function osoba(m,port){
  const adres='http://127.0.0.1:'+port,wyslij=async(typ,q,sesja,rewizja)=>{const r=await fetch(adres+'/v1',{method:'POST',headers:{origin:adres,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const ok=async q=>{const r=await wyslij('wejscie',q);assert.equal(r.s,200,q.typ);return r.j}
  const [a,b]=await Promise.all([ANIA,WIOLA].map(async o=>ok({typ:'zarejestruj',dostawca:'biegamy',dowod:await dowod(m,o),nazwa:o.nazwa})))
  await ok({typ:'zaloz',zeton:b.zeton,id:'las',nazwa:'Las',rodzaj:'trener',klucz:'o'})
  await ok({typ:'polecenie',zeton:b.zeton,org:'las',rola:'wlasciciel',q:{typ:'zapros',konto:a.konto,rola:'zawodnik',klucz:'z'}})
  await ok({typ:'odpowiedz',zeton:a.zeton,org:'las',rola:'zawodnik',tak:true,klucz:'z'})
  const {sesja}=await ok({typ:'wejdz',zeton:a.zeton,org:'las',rola:'zawodnik'}),{rewizja}=(await wyslij('kontekst',{},sesja)).j
  return (typ,q={})=>wyslij(typ,q,sesja,rewizja)
}
const profil=klucz=>({typ:'profil',nazwa:'Ania z lasu',widok:'publiczny',klucz})
// Usterka bazy, której treść cytuje dane osoby. Tak wygląda prawdziwy wyjątek z ograniczenia albo wyzwalacza.
function zepsuj(plik){
  const db=new DatabaseSync(plik,{timeout:5000}),tabele=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(x=>x.name)
  for(const [i,n] of tabele.entries())for(const co of ['INSERT','UPDATE'])db.exec(`CREATE TRIGGER proba_${co}_${i} BEFORE ${co} ON "${n}" BEGIN SELECT RAISE(ABORT,'Ania Testowa, tetno-187, Boli mnie lewe kolano'); END`)
  db.close()
  return ()=>{const db=new DatabaseSync(plik,{timeout:5000});for(const [i] of tabele.entries())for(const co of ['INSERT','UPDATE'])db.exec(`DROP TRIGGER proba_${co}_${i}`);db.close()}
}

test('błąd przy pracującym serwerze: numer dla człowieka, wpis obok baz, ostrzeżenie w nadzorze i nic o osobie',async t=>{
  const m=await miejsce(t),linie=[],opcje={tryb:'proba',katalog:m.bazy,kopie:m.kopie,logowanie:m.logowanie,commit:'a'.repeat(40),pisz:x=>linie.push(x)}
  let u=await gospodarz(opcje)
  m.po(()=>u.stop())
  const szczegoly=async()=>(await fetch('http://127.0.0.1:'+u.zdrowie+'/szczegoly')).json(),z=await osoba(m,u.port)
  assert.deepEqual([(await szczegoly()).bledy,(await szczegoly()).stan],[{dziala:true,godzina:0,dzis:0,rodzajow:0},'ok'])
  const napraw=zepsuj(plikiW(m.bazy).heritage),odpowiedzi=[]
  for(let i=0;i<21;i++)odpowiedzi.push(await z('heritage',profil('p'+i)))
  assert.ok(odpowiedzi.every(r=>r.s===500&&Object.keys(r.j).join()==='numer'),JSON.stringify(odpowiedzi[0]))
  zaden(JSON.stringify(odpowiedzi),'odpowiedź')
  // Reszta One działa.
  assert.equal((await z('kontekst')).s,200)
  const s=await szczegoly()
  assert.deepEqual([s.bledy,s.stan,s.uwagi],[{dziala:true,godzina:21,dzis:21,rodzajow:1},'uwaga',['dużo błędów serwera: 21 w tej godzinie']])
  napraw()
  assert.equal((await z('heritage',profil('po'))).s,200)
  const wpis=JSON.parse(wszystko(m.dziennik).split('\n').find(l=>l.includes(odpowiedzi[0].j.numer)))
  assert.deepEqual([wpis.operacja,wpis.wydanie,wpis.kod,wpis.znak],['heritage:profil','aaaaaaaa',500,'ERR_SQLITE_ERROR'])
  assert.ok(wpis.slad.some(r=>r.startsWith('heritage/')))
  zaden(wszystko(m.dziennik),'dziennik błędów')
  const usluga=linie.filter(l=>l.co==='blad-serwera')
  assert.equal(usluga.length,20,'powtórki ponad limit nie zalewają dziennika usługi')
  zaden(JSON.stringify(usluga),'dziennik usługi')
  // Dziennik nie wchodzi do kopii, a po restarcie częstotliwość jest ta sama.
  const k=u.kopia()
  assert.ok(k&&!readdirSync(k.katalog,{recursive:true}).some(n=>/diagnostyka|bledy/.test(n)))
  assert.ok(spisKopii(m.kopie).every(x=>/^kopia-/.test(x.nazwa))&&!existsSync(join(m.kopie,'diagnostyka')))
  await u.stop()
  assert.ok(wszystko(m.dziennik).includes('"co":"seria"'),'zatrzymanie zapisuje resztę liczb')
  u=await gospodarz(opcje)
  assert.deepEqual((await szczegoly()).bledy,{dziala:true,godzina:0,dzis:21,rodzajow:1})
})

test('dziennik błędów, który nie działa: One startuje i pracuje, a nadzór mówi o tym od razu',async t=>{
  const m=await miejsce(t),linie=[]
  writeFileSync(m.dziennik,'plik zamiast katalogu')
  const u=await gospodarz({tryb:'proba',katalog:m.bazy,kopie:m.kopie,logowanie:m.logowanie,pisz:x=>linie.push(x)})
  m.po(()=>u.stop())
  const s=await (await fetch('http://127.0.0.1:'+u.zdrowie+'/szczegoly')).json()
  assert.deepEqual([s.stan,s.uwagi,s.bledy.dziala],['uwaga',['dziennik błędów nie zapisuje: EEXIST'],false])
  assert.equal((await fetch('http://127.0.0.1:'+u.zdrowie+'/zdrowie')).status,503)
  const z=await osoba(m,u.port),napraw=zepsuj(plikiW(m.bazy).heritage),r=await z('heritage',profil('p'))
  assert.deepEqual([r.s,Object.keys(r.j)],[500,['numer']])
  napraw()
  assert.equal((await z('heritage',profil('po'))).s,200)
  assert.deepEqual(linie.filter(l=>l.co==='dziennik-bledow-nie-zapisuje').map(l=>l.powod),['EEXIST'])
  assert.equal(readFileSync(m.dziennik,'utf8'),'plik zamiast katalogu')
})

test('nagły koniec procesu zostawia wpis, w którym miejscu kodu się stał',async t=>{
  const m=await miejsce(t),plik=join(m.dir,'konfiguracja.json')
  writeFileSync(plik,JSON.stringify({tryb:'proba',katalog:m.bazy,kopie:m.kopie,logowanie:m.logowanie,commit:'b'.repeat(40)}))
  // Wyjątek spoza żądania: w zegarze, po starcie usługi. Raz zwykły, raz jako odrzucona obietnica.
  for(const [i,rzut] of ['throw Error("Wiola Testowa tetno-187")','Promise.reject(TypeError("Wiola Testowa is not iterable"))'].entries()){
    const wstrzykniete='data:text/javascript,'+encodeURIComponent('const z=setInterval(()=>{if(globalThis.process.listenerCount("uncaughtExceptionMonitor")){clearInterval(z);'+rzut+'}},50)')
    const p=spawn(process.execPath,['--no-warnings','--import',wstrzykniete,'one/hosting/start.mjs'],{cwd:join(import.meta.dirname,'..'),stdio:['ignore','ignore','ignore'],env:{...process.env,TZ:'Europe/Warsaw',BIEGAMY_ONE_KONFIGURACJA:plik}})
    const [kod]=await once(p,'exit')
    assert.notEqual(kod,0)
    const wpisy=wszystko(m.dziennik).split('\n').filter(l=>l.includes('"co":"blad"')).map(l=>JSON.parse(l))
    assert.deepEqual([wpisy.length,wpisy[i].operacja,wpisy[i].opis],[i+1,'proces',['inny błąd','przejście po czymś, co nie jest listą'][i]])
  }
  zaden(wszystko(m.dziennik),'dziennik błędów')
})

test('polecenie diagnostyka: paczka powstaje przy pracującej i przy martwej usłudze, bez danych osób',async t=>{
  const m=await miejsce(t),polecenie=(...a)=>new Promise(ok=>{
    const p=spawn(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),'diagnostyka',...a],{stdio:['ignore','pipe','pipe'],env:{...process.env,TZ:'Europe/Warsaw'}})
    let wy=''
    p.stdout.on('data',x=>{wy+=x})
    p.on('exit',kod=>ok({kod,plik:kod?null:JSON.parse(wy)}))
  })
  // Na wolnym albo pełnym dysku nadzór słusznie ostrzega. Ta próba dotyczy paczki, a nie szybkości komputera.
  const u=await gospodarz({tryb:'proba',katalog:m.bazy,kopie:m.kopie,logowanie:m.logowanie,commit:'c'.repeat(40),pisz(){},progi:{opoznienie:1e9,miejsce:0}})
  let dziala=true
  m.po(()=>dziala&&u.stop())
  const z=await osoba(m,u.port),napraw=zepsuj(plikiW(m.bazy).heritage),{j:{numer}}=await z('heritage',profil('p'))
  napraw()
  const cel=join(m.dir,'paczki'),zywa=await polecenie(m.dziennik,cel,String(u.zdrowie)),p=JSON.parse(readFileSync(zywa.plik,'utf8'))
  assert.equal(zywa.kod,0)
  assert.deepEqual([p.ostatnie.map(w=>w.numer),p.usluga.stan,p.usluga.bledy.dzis,Object.keys(p.usluga)],[[numer],'ok',1,['stan','uwagi','od','opoznienie','wolne','monitoring','kopia','bledy']])
  zaden(JSON.stringify(p),'paczka')
  await u.stop()
  dziala=false
  const martwa=await polecenie(m.dziennik,cel,'1'),q=JSON.parse(readFileSync(martwa.plik,'utf8'))
  assert.deepEqual([martwa.kod,q.usluga,q.bledy.length],[0,{stan:'nie odpowiada'},1])
  assert.equal(spawnSync(process.execPath,['--no-warnings',join(import.meta.dirname,'hosting','polecenie.mjs'),'diagnostyka',m.dziennik]).status,2,'brak katalogu na paczkę to błąd użycia')
})
