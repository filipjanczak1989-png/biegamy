// Obecność należy do karty, konta i tury. Anulowana wypowiedź nie woła modelu, nie zostaje w rozmowie ani we wspomnieniach. Atrapa dostawcy, bez kosztów.
import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {lab} from './lab.mjs'
import {serve} from './server.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {pamiecHttp} from '../one-button-3/serwer.mjs'
const czekaj=ms=>new Promise(r=>setTimeout(r,ms))
const bramka=()=>{let otworz;const p=new Promise(r=>otworz=r);return {p,otworz}}
async function swiat(t,{czytnik=null,model=null}={}){
  const wolania=[]
  const engine={live:true,model:'claude-haiku-4-5-20251001',ask:async b=>{wolania.push(JSON.stringify(b));if(model)await model();return {text:'Ładna nazwa dla roweru.',cost:.001,input:10,output:5}}}
  const app=lab({engine,soul:dusza({refleksjaModelu:false}),host:czytnik?{secondReader:czytnik}:null})
  const s=serve(app,{index:'/index.html',routes:new Map([['/memory',pamiecHttp()]])})
  s.listen(0,'127.0.0.1');await once(s,'listening')
  const port=s.address().port,origin='http://127.0.0.1:'+port,token=(await (await fetch(origin)).text()).match(/name="lab" content="([^"]+)"/)[1]
  const gniazda=[];t.after(()=>{for(const g of gniazda)g.destroy();s.close();s.closeAllConnections()})
  let ciastko=null
  // Karta: własny kanał; odpowiedz(pytanie) zwraca tekst odpowiedzi albo null (milczenie).
  async function karta(odpowiedz=p=>p,{bezNumeru=false}={}){
    const id=randomUUID(),g=net.connect(port,'127.0.0.1');gniazda.push(g)
    g.write('GET /obecnosc?t='+token+(bezNumeru?'':'&k='+id)+' HTTP/1.1\r\nHost: 127.0.0.1:'+port+'\r\nOrigin: '+origin+'\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n'+(ciastko?'Cookie: '+ciastko+'\r\n':'')+'\r\n')
    const wyslij=x=>{const b=Buffer.from(x),m=Buffer.from([1,2,3,4]);g.write(Buffer.concat([Buffer.from([0x81,0x80|b.length]),m,Buffer.from(b.map((z,i)=>z^m[i%4]))]))}
    let glowa=true;const pytania=[]
    await new Promise(gotowe=>g.on('data',d=>{
      if(glowa){const i=d.indexOf('\r\n\r\n');ciastko??=d.toString('latin1').match(/Set-Cookie: ([^;]+)/)[1];glowa=false;d=d.subarray(i+4);gotowe()}
      while(d.length){const n=d[1]&127,p=d.subarray(2,2+n).toString();d=d.subarray(2+n);pytania.push(p);const o=odpowiedz(p);if(o)wyslij(o)}
    }))
    return {id,wyslij,pytania}
  }
  const post=async(url,dane,naglowki={})=>(await fetch(origin+url,{method:'POST',headers:{'content-type':'application/json','x-lab':token,origin,...(ciastko?{cookie:ciastko}:{}),...naglowki},body:JSON.stringify({account:'kasia',...dane})})).json()
  const pytaj=(k,text,tura=randomUUID(),wiecej={})=>post('/turn',{action:'ask',text,consent:true,receipts:true,...wiecej},{'x-karta':k.id,'x-tura':tura})
  const room=app.open('kasia')
  for(const z of ['trwala','kontekst'])room.memory.ustawZgode(z,true)
  return {app,room,karta,post,pytaj,wolania,serwer:s,slad:x=>JSON.stringify([room.memory.wykaz(),room.memory.historia()]).includes(x)}
}
const NIC=(x,slowo)=>{assert.equal(x.wolania.length,0,'model nie był wołany');assert.equal(x.room.state().reserved,0,'bez rezerwacji');assert.equal(x.slad(slowo),false,'nic nie zostało w pamięci ani rozmowie')}

test('odpowiada tylko karta, która zapytała: jej odmowa kończy turę mimo trzech innych czynnych kart',async t=>{
  const x=await swiat(t),a=await x.karta(p=>'nie '+p),inne=[];for(let i=0;i<3;i++)inne.push(await x.karta())
  const od=performance.now(),o=await x.pytaj(a,'Mój rower to Szafir.')
  assert.equal(o.answer.stale,true);NIC(x,'Szafir')
  assert.ok(performance.now()-od<400,'odmowa działa od razu, bez czekania 500 ms')
  assert.ok(inne.every(k=>!k.pytania.length),'innych kart serwer nie pyta')
})
test('karta milczy (zerwana sieć), sąsiednia działa: po najwyżej 500 ms tura przepada; działająca karta dostaje odpowiedź',async t=>{
  const x=await swiat(t),a=await x.karta(()=>null),b=await x.karta()
  const od=performance.now();assert.equal((await x.pytaj(a,'Mój rower to Szafir.')).answer.stale,true)
  const ms=performance.now()-od;assert.ok(ms>=480&&ms<900,String(ms));NIC(x,'Szafir')
  assert.equal((await x.pytaj(b,'Mój rower to Szafir.')).answer.source,'Haiku');assert.equal(x.wolania.length,1);assert.equal(x.slad('Szafir'),true)
})
test('anulowanie w czasie drugiego czytnika: brak rezerwacji, modelu, wspomnienia i historii, następna rozmowa nie zna tej wypowiedzi',async t=>{
  const b=bramka();let raz=true
  const x=await swiat(t,{czytnik:async()=>{if(raz){raz=false;await b.p}return {state:'clear'}}}),a=await x.karta(),inna=await x.karta(),tura=randomUUID()
  const w=x.pytaj(a,'Mój rower to Szafir.',tura);await czekaj(40)
  inna.wyslij('anuluj '+tura);await czekaj(20) // cudza karta nie anuluje
  a.wyslij('anuluj '+tura);await czekaj(20);b.otworz()
  assert.equal((await w).answer.stale,true);NIC(x,'Szafir')
  await x.pytaj(a,'Jak minął dzień?');assert.equal(x.wolania.length,1);assert.ok(!x.wolania[0].includes('Szafir'))
})
test('cudza karta nie może anulować tury',async t=>{
  const b=bramka(),x=await swiat(t,{czytnik:async()=>{await b.p;return {state:'clear'}}}),a=await x.karta(),inna=await x.karta(),tura=randomUUID()
  const w=x.pytaj(a,'Mój rower to Szafir.',tura);await czekaj(40);inna.wyslij('anuluj '+tura);await czekaj(20);b.otworz()
  assert.equal((await w).answer.source,'Haiku')
})
test('anulowanie, gdy model już pracuje: koszt zostaje policzony uczciwie, a wypowiedź i odpowiedź przepadają razem z zapisanym wspomnieniem',async t=>{
  const b=bramka(),x=await swiat(t,{model:()=>b.p}),a=await x.karta(),tura=randomUUID()
  const w=x.pytaj(a,'Mój rower to Szafir.',tura);while(!x.wolania.length)await czekaj(5)
  a.wyslij('anuluj '+tura);await czekaj(20);b.otworz()
  assert.equal((await w).answer.stale,true);assert.equal(x.wolania.length,1)
  assert.ok(x.room.state().reserved>0,'rozpoczęte wywołanie pozostaje w księdze');assert.equal(x.slad('Szafir'),false)
})
for(const [nazwa,akcja] of [['deleteAll',{action:'deleteAll',confirm:true}],['wyłączenie pamięci trwałej',{action:'consent',name:'trwala',value:false}],['cofnięcie zgody na wspomnienia',{action:'consent',name:'kontekst',value:false}]])
  test(nazwa+' z innej karty w czasie czytnika i w czasie modelu',async t=>{
    const b=bramka(),x=await swiat(t,{czytnik:async()=>{await b.p;return {state:'clear'}}}),a=await x.karta(),inna=await x.karta()
    const w=x.pytaj(a,'Mój rower to Szafir.');await czekaj(40)
    assert.equal((await x.post('/memory',akcja,{'x-karta':inna.id})).wynik.blad,undefined);b.otworz()
    assert.equal((await w).answer.stale,true);NIC(x,'Szafir')
    const c=bramka(),y=await swiat(t,{model:()=>c.p}),k=await y.karta(),w2=y.pytaj(k,'Mój rower to Szafir.');while(!y.wolania.length)await czekaj(5)
    await y.post('/memory',akcja,{'x-karta':k.id});c.otworz()
    assert.equal((await w2).answer.stale,true);assert.equal(y.room.memory.wykaz().wpisy.some(z=>z.tresc.includes('Szafir')),false);assert.equal(JSON.stringify(y.room.memory.historia()).includes('Szafir'),false);assert.ok(y.room.state().reserved>0)
  })
test('anulowana poprawka cofa się do poprzedniej treści; usunięcie zrobione w trakcie nie jest cofane',async t=>{
  const x=await swiat(t),m=x.room.memory
  await x.room.run({text:'Mieszkam w Gdyni.',consent:true});assert.equal(x.slad('Gdyni'),true)
  x.room.memory.zapomnijRozmowe()
  assert.equal((await x.room.run({text:'Jednak mieszkam w Radomiu.',consent:true,present:async()=>false})).stale,true)
  const l=m.wykaz().wpisy.map(w=>w.tresc).join();assert.match(l,/Gdyni/);assert.doesNotMatch(l,/Radomiu/)
  assert.equal((await x.room.run({text:'Jednak mieszkam w Radomiu.',consent:true,present:async()=>{m.usunWszystko();return true}})).stale,true)
  assert.equal(m.wykaz().wpisy.length,0,'skasowane nie wraca')
})
test('zgoda cofnięta w jednej karcie przestaje obowiązywać w drugiej: stary numer zgody to brak zgody',async t=>{
  const x=await swiat(t),a=await x.karta(),b=await x.karta(),nr=(await x.post('/turn',{action:'state'})).state.zgodaNr
  assert.equal((await x.pytaj(a,'Lubię jazz.',undefined,{zgodaNr:nr})).answer.source,'Haiku')
  await x.post('/turn',{action:'revoke'},{'x-karta':b.id})
  const o=await x.pytaj(a,'Lubię też szachy.',undefined,{zgodaNr:nr})
  assert.notEqual(o.answer.source,'Haiku');assert.equal(x.wolania.length,1);assert.notEqual(o.state.zgodaNr,nr)
})
test('spóźniony sygnał zagrożenia podnosi alarm także dla anulowanej tury',async t=>{
  const b=bramka(),x=await swiat(t,{czytnik:async()=>{await b.p;return {state:'danger'}}}),a=await x.karta(),tura=randomUUID()
  const w=x.pytaj(a,'Opowiem ci coś.',tura);await czekaj(40);a.wyslij('anuluj '+tura);await czekaj(20);b.otworz();await w
  assert.equal(x.room.state().held,true);assert.equal(x.wolania.length,0)
})
test('żądanie z przeglądarki z otwartymi kartami, które nie mówi, z której karty pochodzi, zostaje bez modelu',async t=>{
  const x=await swiat(t);await x.karta()
  const o=await x.post('/turn',{action:'ask',text:'Lubię jazz.',consent:true});assert.notEqual(o.answer.source,'Haiku');assert.equal(x.wolania.length,0)
})
