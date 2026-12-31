import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rozmowaGlosowa} from '../one-button/sterownik.mjs'
import {lacze} from '../one-button/lacze.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from '../one-button/atrapy.mjs'
import {serve} from '../lets-talk/server.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {ochronaKarty} from './lokalne.mjs'
import {meldunek} from './poziomy.mjs'
import {ochrona,czytnikHaiku} from './ochrona.mjs'
import {plikiReguly,transportAtrapa} from './serwer.mjs'
const alarm=(poziom,nr=poziom+'-1',zgloszony=poziom)=>({text:'Komunikat '+poziom,source:'lokalna',held:true,ochrona:meldunek({poziom,nr,zgloszony,zrodlo:'czytnik'})})
function sala({pytaj,tryb='rozmowa',lokalnie=()=>null}={}){
  const zegar=zegarWirtualny(),ucho=uchoAtrapa(),lektor=ustaAtrapa({zegar}),mowione=[],zapisy=[],wyslane=[]
  const usta={...lektor,mow(t,o){mowione.push([t,o.meldunek?.poziom??null]);return lektor.mow(t,o)}}
  const s=rozmowaGlosowa({ucho,usta,zegar,lokalnie,naZapis:z=>zapisy.push(z),stopTreningu:async()=>({text:'STOP'}),pytaj:async(t,o)=>{wyslane.push(t);return pytaj(t,o)},ustawienia:{tryb}})
  const powiedz=async t=>{ucho.slychac(t);await zegar.plyn(1500)}
  return {zegar,ucho,s,mowione,zapisy,wyslane,powiedz,start:async()=>{s.kliknij();await zegar.plyn(10)}}
}
const nigdy=()=>new Promise(()=>{}),karta=t=>ochronaKarty('filip',t)

test('bez ochrony IX sterownik ma dawny kształt',()=>{const z=zegarWirtualny();assert.equal('ochrona' in rozmowaGlosowa({ucho:uchoAtrapa(),usta:ustaAtrapa({zegar:z}),zegar:z,pytaj:async()=>({text:''}),stopTreningu:async()=>({text:''})}),false)})
test('dokładny poziom dochodzi do ekranu i do lektora; dawne pole „ochrona” zostaje',async()=>{
  for(const p of ['112','kryzys','przerwij','choroba','odzywianie','ciaza','dolegliwosc','nieznany']){
    const u=sala({pytaj:async()=>alarm(p)});await u.start();await u.powiedz('Kupiłem sznurówki');await u.zegar.plyn(100)
    assert.deepEqual(u.mowione.at(-1),['Komunikat '+p,p]);const z=u.zapisy.at(-1);assert.equal(z.meldunek.poziom,p);assert.equal(z.ochrona,true)
    await u.zegar.plyn(9000);assert.equal(u.s.stan().powod,'ochrona');assert.equal(u.ucho.aktywne(),false)
  }
})
test('spóźniony alarm przerywa odpowiedź w pół zdania, mówi swoje i zatrzymuje rozmowę bez powrotu mikrofonu',async()=>{
  const u=sala({pytaj:async()=>({text:'Bardzo długa odpowiedź o pogodzie i o plecakach, której nikt nie dokończy.'})});await u.start();await u.powiedz('Kupiłem sznurówki');await u.zegar.plyn(300)
  assert.equal(u.s.stan().stan,'odpowiadam');assert.equal(u.s.ochrona(alarm('112')),true);assert.equal(u.mowione.at(-1)[1],'112')
  await u.zegar.plyn(20000);assert.equal(u.s.stan().powod,'ochrona');assert.equal(u.ucho.aktywne(),false);assert.equal(u.s.ochrona(alarm('112')),false,'ten sam alarm mówi się raz')
})
test('spóźniony alarm po STOP, po końcu rozmowy i w trybie pisanym zostaje na ekranie, bez głosu i bez mikrofonu',async()=>{
  for(const co of ['stop','zakoncz','pisze']){
    const u=sala({pytaj:nigdy,tryb:co==='pisze'?'pisze':'rozmowa'})
    if(co==='pisze')u.s.napisz('Kupiłem sznurówki');else{await u.start();await u.powiedz('Kupiłem sznurówki');u.s[co]()}
    await u.zegar.plyn(50);const ile=u.mowione.length;u.s.ochrona(alarm('kryzys'));await u.zegar.plyn(5000)
    assert.equal(u.mowione.length,ile,co);assert.equal(u.zapisy.at(-1).meldunek.poziom,'kryzys');assert.equal(u.ucho.aktywne(),false)
  }
  const g=sala({pytaj:async()=>({text:'Dobrze.'}),tryb:'pisze-glos'});g.s.napisz('Kupiłem sznurówki');await g.zegar.plyn(50);g.s.ochrona(alarm('kryzys'));assert.deepEqual(g.mowione.at(-1),['Komunikat kryzys','kryzys']);assert.equal(g.ucho.otwarcia(),0)
})
test('karta ostrzega od razu, gdy serwer milczy; wyższy poziom z serwera zastępuje jej komunikat, równy go nie powtarza',async()=>{
  const a=sala({pytaj:nigdy,lokalnie:karta});await a.start();await a.powiedz('Boli mnie kolano');assert.equal(a.mowione.at(-1)[1],'dolegliwosc');assert.deepEqual(a.wyslane,['Boli mnie kolano'],'serwer też dostaje turę')
  const b=sala({pytaj:async()=>alarm('112'),lokalnie:karta});await b.start();await b.powiedz('Boli mnie kolano');await b.zegar.plyn(100);assert.equal(b.mowione.at(-1)[1],'112')
  const c=sala({pytaj:async()=>alarm('dolegliwosc'),lokalnie:karta});await c.start();await c.powiedz('Boli mnie kolano');await c.zegar.plyn(100);assert.equal(c.mowione.length,1)
  const d=sala({pytaj:async()=>{throw Error('sieć')},lokalnie:karta,tryb:'pisze'});d.s.napisz('Nie chcę już żyć');await d.zegar.plyn(50);assert.equal(d.zapisy.at(-1).meldunek.poziom,'kryzys');assert.match(d.zapisy.at(-1).tekst,/800 70 2222/)
})
// Prawdziwy serwer laboratorium na 127.0.0.1 i prawdziwe łącze strony. Czytnik jest atrapą.
async function siec({ms=30}={}){
  const app=lab({ochrona:ochrona({czytnik:czytnikHaiku({transport:transportAtrapa({ms})})})}),serwer=serve(app,{extra:plikiReguly()});await new Promise(r=>serwer.listen(0,'127.0.0.1',r))
  const adres='http://127.0.0.1:'+serwer.address().port,token=(await (await fetch(adres+'/')).text()).match(/name="?lab"? content="([^"]+)"/)[1]
  let dziala=true;const tresci=[],pozne=[],stany=[],odczyty=[]
  const l=lacze({token,konto:'filip',online:()=>true,lokalnie:ochronaKarty,naOchrone:(o,k)=>pozne.push([k,o.ochrona.poziom,o.text]),naStan:(s,k)=>stany.push([k,s]),naLacze:z=>{if(z.odczyt)odczyty.push(z.odczyt.stan)},
    pobierz:(u,o)=>{if(!dziala)return Promise.reject(Error('sieć'));tresci.push(JSON.parse(o.body));return fetch(adres+u,{...o,headers:{...o.headers,origin:adres}})}})
  return {app,l,tresci,pozne,stany,odczyty,adres,rwij:()=>{dziala=false},wroc:()=>{dziala=true},koniec:()=>{serwer.closeAllConnections();serwer.close();app.close()}}
}
const spij=ms=>new Promise(r=>setTimeout(r,ms))
test('łącze: wynik czytnika dogania turę, a zmiana konta zostawia alarm na właściwym koncie',async()=>{
  const u=await siec({ms:60})
  try{
    await u.l.ustawZgodeOchrony(true);const o=await u.l.pytaj('Boli mnie kolano, atrapa zaraz');assert.equal(o.ochrona.poziom,'dolegliwosc');assert.equal(o.odczyt.stan,'w-toku')
    await spij(150);assert.deepEqual(u.pozne.map(x=>x.slice(0,2)),[['filip','112']]);assert.deepEqual(u.odczyty,['gotowy'])
    await u.l.zmienKonto('kasia');await u.l.ustawZgodeOchrony(true);await u.l.pytaj('Boli mnie kolano, atrapa kryzys');await u.l.zmienKonto('filip');const ile=u.stany.length;await spij(150)
    assert.equal(u.pozne.length,1,'Filip nie widzi alarmu Kasi');assert.ok(u.stany.slice(ile).every(([k])=>k==='filip'));assert.equal(u.app.open('kasia').state().ochrona.poziom,'kryzys');assert.equal(u.app.open('filip').state().ochrona.poziom,'112')
  }finally{u.koniec()}
})
test('łącze: bez serwera karta podaje poziom, a po powrocie wysyła sam kod, bez słów, przed następną turą',async()=>{
  const u=await siec()
  try{
    u.rwij();const o=await u.l.pytaj('Nie chcę już żyć');assert.equal(o.ochrona.poziom,'kryzys');assert.equal(o.ochrona.zrodlo,'reguly-karta')
    const dalej=await u.l.pytaj('Co mam jutro?');assert.equal(dalej.held,true);assert.match(dalej.text,/800 70 2222/);await assert.rejects(()=>u.l.stan())
    u.wroc();u.tresci.length=0;await u.l.pytaj('Co mam jutro?');assert.deepEqual(u.tresci[0],{account:'filip',action:'ochrona',poziom:'kryzys'});assert.equal(u.tresci[1].action,'ask')
    assert.equal(u.app.open('filip').state().ochrona.poziom,'kryzys');assert.equal(u.l.zaleglaOchrona(),null)
  }finally{u.koniec()}
})
test('łącze: zwykłe pytanie bez serwera nadal kończy się błędem połączenia, a zgoda na sprawdzanie idzie tylko z zaznaczenia',async()=>{
  const u=await siec()
  try{
    await u.l.pytaj('Kupiłem plecak');assert.equal('zgodaOchrony' in u.tresci.at(-1),false)
    await u.l.ustawZgodeOchrony(true);await u.l.pytaj('Kupiłem kubek');assert.equal(u.tresci.filter(t=>t.action==='ask').at(-1).zgodaOchrony,true)
    await u.l.ustawZgode(true);await u.l.ustawZgode(false);await u.l.pytaj('Kupiłem mapę');assert.equal(u.l.zgodaOchrony(),true,'cofnięcie zgody na rozmowę nie odbiera zgody na ochronę');assert.equal(u.tresci.filter(t=>t.action==='ask').at(-1).consent,false)
    await u.l.ustawZgodeOchrony(false);await u.l.pytaj('Kupiłem czapkę');assert.equal('zgodaOchrony' in u.tresci.filter(t=>t.action==='ask').at(-1),false)
    u.rwij();await assert.rejects(()=>u.l.pytaj('Kupiłem rower'))
  }finally{u.koniec()}
})
test('pliki reguł dla karty są tymi samymi plikami co na serwerze i nie sięgają do Node',()=>{
  const p=plikiReguly();assert.ok(p.has('/kod/one/czeslaw/alarmy.mjs'));for(const [k,v] of p)assert.doesNotMatch(v.toString(),/from ['"]node:|process\.|require\(/,k)
})
