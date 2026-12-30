import test from 'node:test'
import assert from 'node:assert/strict'
import {lacze} from './lacze.mjs'

// Atrapa serwera: zapisuje żądania, pozwala wstrzymać odpowiedź i zerwać sieć.
function swiat(){
  const zadania=[],czekaja=[]
  let siec=true
  const pobierz=(url,o)=>{
    const b=JSON.parse(o.body);zadania.push(b.account+':'+b.action+(b.consent?'+zgoda':''))
    if(!siec)return Promise.reject(Error('siec'))
    const odp=x=>({ok:true,json:async()=>({answer:x,state:{konto:b.account}})})
    if(b.action==='ask')return new Promise((tak,nie)=>czekaja.push({b,oddaj:x=>tak(odp(x)),zerwij:()=>nie(Error('siec'))}))
    return Promise.resolve(odp(b.action==='stop'?{text:'STOP przyjęty.',stop:true}:{}))
  }
  const stany=[],zdarzenia=[]
  const l=lacze({token:'t',konto:'filip',pobierz,online:()=>siec,naStan:(s,k)=>stany.push(k),naLacze:z=>zdarzenia.push(z)})
  return {l,zadania,czekaja,stany,zdarzenia,siec:x=>{siec=x}}
}
const chwila=()=>new Promise(t=>setImmediate(t))
test('zmiana konta: przerwanie idzie do starego konta, wynik jego tury jest nieważny, nowe konto nie jest przerywane; także A→B→A',async()=>{
  const s=swiat()
  await s.l.ustawZgode(true)
  const tura=s.l.pytaj('ZNACZNIK A')
  await chwila()
  await s.l.zmienKonto('kasia')
  assert.ok(s.zadania.includes('filip:interrupt'));assert.equal(s.zadania.includes('kasia:interrupt'),false)
  assert.equal(s.l.zgoda(),false)
  s.czekaja[0].oddaj({text:'ZNACZNIK A — odpowiedź'})
  assert.deepEqual(await tura,{stale:true})
  await s.l.zmienKonto('filip')
  // Powrót: przerywane jest konto opuszczane (Kasia), nigdy to, na które się wchodzi.
  assert.equal(s.zadania.filter(z=>z==='filip:interrupt').length,1);assert.equal(s.zadania.filter(z=>z==='kasia:interrupt').length,1)
  const nowa=s.l.pytaj('Nowe pytanie');await chwila();s.czekaja[1].oddaj({text:'Nowa odpowiedź'})
  assert.equal((await nowa).text,'Nowa odpowiedź')
  assert.equal(s.stany.includes('kasia')&&s.stany.at(-1)==='filip',true)
})
test('cofnięcie zgody i usunięcie rozmowy unieważniają turę w drodze i gotową odpowiedź przed pokazaniem; przerwanie odpowiedzi nie unieważnia następnej tury',async()=>{
  for(const jak of ['zgoda','usun']){
    const s=swiat();await s.l.ustawZgode(true)
    const tura=s.l.pytaj('ZNACZNIK');await chwila()
    // Odpowiedź jest już po stronie klienta, ale jeszcze nieodebrana przez widok.
    s.czekaja[0].oddaj({text:'ZNACZNIK — gotowa odpowiedź'})
    if(jak==='zgoda')s.l.ustawZgode(false);else s.l.usunRozmowe()
    assert.deepEqual(await tura,{stale:true},jak)
    assert.ok(s.zadania.includes(jak==='zgoda'?'filip:revoke':'filip:forget'))
  }
  const s=swiat();await s.l.ustawZgode(true)
  s.l.przerwij()
  const tura=s.l.pytaj('Po przerwaniu');await chwila();s.czekaja[0].oddaj({text:'Odpowiedź'})
  assert.equal((await tura).text,'Odpowiedź')
  assert.ok(s.zadania.includes('filip:ask+zgoda'))
})
test('utrata sieci: STOP lokalny jest jawnie niepotwierdzony, tura w drodze przepada, a po powrocie sieci STOP idzie do serwera przed czymkolwiek innym',async()=>{
  const s=swiat();await s.l.ustawZgode(true)
  const tura=s.l.pytaj('ZNACZNIK');await chwila()
  s.siec(false)
  const stop=await s.l.stop()
  assert.equal(stop.potwierdzony,false);assert.match(stop.text,/nie potwierdził/);assert.equal(s.l.zaleglyStop(),'filip')
  s.czekaja[0].oddaj({text:'ZNACZNIK — spóźniona odpowiedź'})
  assert.deepEqual(await tura,{stale:true})
  await assert.rejects(s.l.pytaj('Bez sieci'))
  assert.equal(s.zadania.at(-1),'filip:stop')
  s.siec(true);s.zadania.length=0
  const nowa=s.l.pytaj('Po powrocie');await chwila();await chwila()
  assert.deepEqual(s.zadania.slice(0,2),['filip:stop','filip:ask+zgoda']);assert.equal(s.l.zaleglyStop(),null)
  assert.deepEqual(s.zdarzenia.map(z=>z.stop),['niepotwierdzony','potwierdzony'])
  s.czekaja.at(-1).oddaj({text:'Odpowiedź'});assert.equal((await nowa).text,'Odpowiedź')
  // Zaległy STOP jednego konta nie znika przy zmianie konta.
  s.siec(false);await s.l.stop();s.siec(true);s.zadania.length=0
  await s.l.zmienKonto('kasia')
  assert.equal(s.zadania.includes('filip:stop'),true)
  // STOP z siecią: potwierdzony.
  assert.equal((await s.l.stop()).potwierdzony,true)
})
test('potwierdzenie doręczenia: pytanie prosi o nie, przyjęta odpowiedź jest potwierdzana od razu, unieważniona nigdy',async()=>{
  const wyslane=[];let odp={answer:{text:'A',receipt:7},state:{held:false}},brama=null
  const pobierz=async(url,o)=>{const b=JSON.parse(o.body);wyslane.push(b);if(b.action==='ask'&&brama)await brama;return {ok:true,json:async()=>b.action==='ask'?odp:{state:{held:false}}}}
  const l=lacze({token:'t',konto:'filip',pobierz,online:()=>true,naStan(){},naLacze(){}})
  await l.ustawZgode(true);wyslane.length=0
  await l.pytaj('Cześć');await new Promise(r=>setTimeout(r,5))
  assert.equal(wyslane[0].receipts,true);assert.deepEqual(wyslane.filter(x=>x.ack).map(x=>[x.action,x.ack,x.account]),[['state',7,'filip']])
  let pusc;brama=new Promise(r=>pusc=r);odp={answer:{text:'B',receipt:8},state:{held:false}}
  const p=l.pytaj('Druga');await new Promise(r=>setTimeout(r,5));l.ustawZgode(false);pusc()
  assert.deepEqual(await p,{stale:true});await new Promise(r=>setTimeout(r,5))
  assert.equal(wyslane.some(x=>x.ack===8),false)
})
