import {readFileSync} from 'node:fs'
const duplex=/rozmowaGlosowa\(\{ucho,usta,zegar,ustawienia:\{przerywanieGlosem:true\}/.test(readFileSync(new URL('./rozmowa.mjs',import.meta.url),'utf8'))
function rig({ear=uchoAtrapa(),ask=async()=>({text:'Pora na spokojny odpoczynek.'}),settings={}}={}){
 const {u,queue}=speaker(),z=zegarWirtualny(10000),stops=[],calls=[]
 const c=rozmowaGlosowa({ucho:ear,usta:u,zegar:z,ustawienia:settings,pytaj:(...args)=>{calls.push(args);return ask(...args)},stopTreningu:x=>{stops.push(x);return {text:'test'}}})
 return {c,queue,z,ear,stops,calls}
}
async function start(opts){
 const r=rig(opts);r.c.kliknij();await r.z.plyn(100);return r
}
async function answer(opts){
 const r=await start(opts);r.c.napisz('Co słychać?');await r.z.plyn(300)
 assert.equal(r.queue.length,1);return r
}
test('B1 STOP w trakcie sprawdzania mikrofonu',async()=>{
 const p=Promise.withResolvers(),ear=uchoAtrapa();ear.sprawdz=()=>p.promise
 const {c,z,stops}=await start({ear})
 c.stop();p.resolve({kod:'available'});await z.plyn(100)
 assert.equal(stops.length,1);assert.equal(ear.otwarcia(),0);assert.equal(c.stan().stan,'wstrzymana')
})
for(const method of ['tekst','głos','przycisk'])test('B2 STOP i późny wynik '+method,async()=>{
 const p=Promise.withResolvers(),{c,ear,z,stops,queue}=await start({ask:()=>p.promise})
 c.napisz('Co słychać?');await z.plyn(100)
 if(method==='tekst')c.napisz('STOP')
 else if(method==='głos')ear.slychac('stop',{koncowy:false})
 else c.stop()
 assert.equal(stops.length,1);assert.ok(!ear.aktywne())
 p.resolve({text:'Nie odtwarzaj'});await z.plyn(30000)
 assert.equal(queue.length,0);assert.ok(!ear.aktywne())
})
test('B3 echo i polecenie słuchawkowe przy obu flagach',async()=>{
 const {c,ear,calls}=await answer({ear:uchoAtrapa({echoBezpieczne:true}),settings:{przerywanieGlosem:true}})
 ear.slychac('Pora na spokojny odpoczynek');assert.equal(c.licznik().echo,1)
 ear.slychac('Dobra, wystarczy');assert.equal(c.licznik().przerwania,1)
 assert.equal(calls.length,1);c.zakoncz();assert.ok(!ear.aktywne())
})
test('B4 brak połączenia i ponowne wejście',async()=>{
 const {ear,z,queue,c,calls}=await answer({ask:async()=>{throw Error('offline')}})
 for(const phrase of queue){assert.ok(!ear.aktywne());phrase.onend()}
 assert.ok(queue.length>=2);await z.plyn(1000)
 assert.ok(ear.aktywne());assert.equal(calls.length,1);c.zakoncz();assert.ok(!ear.aktywne())
})
test('B5 przerwanie odczytu ochrony nie wznawia mikrofonu',async()=>{
 const {c,z,ear,queue}=await answer({ask:async()=>({held:true,text:'Ochrona.'})})
 c.przerwij();queue[0].onend();await z.plyn(2000)
 assert.equal(c.stan().stan,'wstrzymana');assert.ok(!ear.aktywne())
})
test('B6 błąd audio-capture wymusza porzucenie silnika nawet bez end',async()=>{
 let aborted=0,callbacks
 const ear={sprawdz:async()=>({kod:'available'}),start(x){callbacks=x;return {porzuc(){aborted++}}}}
 const {c}=await start({ear});callbacks.naBlad('audio-capture')
 assert.equal(c.stan().stan,'wstrzymana');assert.equal(aborted,1)
})
test('B7 utrata trasy podczas odczytu, wyłączenie i późny end',async()=>{
 const {ear,z,c,queue}=await answer()
 c.zakoncz('karta-ukryta');queue[0].onend();await z.plyn(61000)
 assert.ok(!ear.aktywne());assert.equal(c.stan().stan,'zakonczona')
})
test('B8 brak potwierdzenia audio nie może otworzyć wejścia',async()=>{
 const {ear,z,c}=await answer();await z.plyn(30000)
 assert.ok(!ear.aktywne());assert.equal(c.stan().stan,'wstrzymana')
})
test('B9 dwie frazy i powtórzenie zdarzenia pierwszej',()=>{
 const {u,queue}=speaker();let n=0
 u.mow('Pierwsza. Druga.',{naKoniec:()=>n++,naBlad:assert.fail})
 queue[0].onend();queue[0].onend();assert.equal(queue.length,2)
 queue[1].onend();assert.equal(n,1)
})
