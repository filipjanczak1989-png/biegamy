// Kontrakt dla Alive VI sprawdzany na prawdziwych modułach: gdy kod i kontrakt się rozjadą, test pada. Ucho, usta, zegar i model są atrapami.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rozmowaGlosowa,STANY,TRYBY} from '../one-button/sterownik.mjs'
import {lacze} from '../one-button/lacze.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from '../one-button/atrapy.mjs'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {STYLE} from '../dusza/style.mjs'
import {pamiecHttp} from '../one-button-3/serwer.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
const K=JSON.parse(readFileSync(new URL('./kontrakt.json',import.meta.url),'utf8'))
function scena({pytaj=async()=>({text:'No i dobrze.',source:'symulacja'}),tryb='rozmowa',stopTreningu=()=>({text:'STOP.'})}={}){
  const zegar=zegarWirtualny(),ucho=uchoAtrapa(),usta=ustaAtrapa({zegar}),s={zegar,ucho,usta,zapisy:[],stany:[],pytania:0,stopy:0}
  s.r=rozmowaGlosowa({ucho,usta,zegar,ustawienia:{tryb},pytaj:(...a)=>{s.pytania++;return pytaj(...a)},stopTreningu:z=>{s.stopy++;return stopTreningu(z)},naZapis:z=>s.zapisy.push(z),naStan:x=>s.stany.push(x)})
  s.start=async()=>{s.r.kliknij();await zegar.plyn(50)}
  return s
}
const pokoj=()=>{const app=lab({engine:{model:'x',live:false,ask:async()=>({text:'No i dobrze.',cost:0})},source:zrodloSyntetyczne(),soul:dusza()});return app}
test('kształt: metody, stany, tryby, pola stanu serwera i pamięci zgadzają się z kodem',async()=>{
  const s=scena();assert.deepEqual(Object.keys(s.r).sort(),[...K.sterownik.metody].sort());assert.deepEqual(Object.keys(STANY).sort(),[...K.sterownik.stany].sort());assert.deepEqual(Object.keys(TRYBY).sort(),[...K.sterownik.tryby].sort());assert.deepEqual(Object.keys(s.r.stan()).sort(),[...K.sterownik.stan].sort())
  assert.deepEqual(Object.keys(K.przycisk.opisy).sort(),[...K.sterownik.stany].sort())
  const m=Object.keys(lacze({token:'t',konto:'filip',pobierz:async()=>{throw Error()}}));for(const x of K.lacze.metody)assert.ok(m.includes(x),x)
  const app=pokoj(),p=app.open('filip');assert.deepEqual(Object.keys(p.state()).sort(),[...K.stanSerwera].sort())
  p.memory.ustawZgode('trwala',true);p.memory.zapisz({rodzaj:'fakt',tresc:'Mój kot wabi się Zefir'},{jawne:true});const w=p.memory.wykaz().wpisy[0];for(const x of K.pamiec.wpis)assert.ok(x in w,x)
  assert.deepEqual(Object.keys(STYLE),K.pamiec.style);const h=pamiecHttp();for(const a of K.pamiec.akcje)assert.notEqual((await h({account:'filip',action:a,id:w.id,text:'Mój kot wabi się Zefir',name:'kontekst',value:a==='style'?'kumpel':true},app)).blad,'nieznane',a)
  app.close()
})
test('jeden przycisk: zaczyna i kończy; w trybach pisanych nigdy nie otwiera mikrofonu',async()=>{
  const s=scena();await s.start();assert.equal(s.r.stan().stan,'slucham');await s.zegar.plyn(500);s.r.kliknij();assert.equal(s.r.stan().stan,'zakonczona');assert.equal(s.ucho.aktywne(),false)
  for(const tryb of ['pisze','pisze-glos']){const p=scena({tryb});await p.start();p.r.napisz('Cześć');await p.zegar.plyn(9000);assert.equal(p.ucho.otwarcia(),0,tryb);assert.equal(p.usta.powiedziane.length,tryb==='pisze'?0:1)}
})
test('odczyt po pytaniu pisanym w trybie rozmowy: lektor czyta, mikrofon się nie otwiera, przerwij ucisza',async()=>{
  const s=scena();s.r.napisz('Cześć');await s.zegar.plyn(100);assert.equal(s.r.stan().mowienie,true);s.r.przerwij();assert.equal(s.r.stan().mowienie,false);await s.zegar.plyn(9000);assert.equal(s.ucho.otwarcia(),0)
})
test('przerwanie i pauza: po przerwaniu odpowiedzi słucha dalej; urwane „i…” dostaje dłuższą pauzę niż pełne zdanie',async()=>{
  const s=scena({pytaj:async()=>({text:'To będzie dość długa odpowiedź o czajnikach i herbacie.',source:'symulacja'})});await s.start();s.ucho.slychac('Opowiedz mi o czajnikach');await s.zegar.plyn(1500);assert.equal(s.r.stan().stan,'odpowiadam');s.r.przerwij();assert.equal(s.r.stan().stan,'slucham')
  s.ucho.slychac('Chodzi mi o czajnik i');await s.zegar.plyn(1500);assert.equal(s.r.stan().stan,'slysze');await s.zegar.plyn(2000);assert.notEqual(s.r.stan().stan,'slysze')
})
test('cisza: po minucie mikrofon się wyłącza i sam nie wraca; milczenie Wiesława nie jest czytane',async()=>{
  const s=scena();await s.start();await s.zegar.plyn(62000);assert.deepEqual([s.r.stan().stan,s.r.stan().powod],['wstrzymana','bezczynnosc']);await s.zegar.plyn(300000);assert.equal(s.ucho.aktywne(),false)
  const c=scena({pytaj:async()=>({text:'',silent:true,source:'symulacja'})});await c.start();c.ucho.slychac('Pomilczmy chwilę');await c.zegar.plyn(2500);assert.equal(c.usta.powiedziane.length,0);assert.equal(c.r.stan().stan,'slucham')
})
for(const [stan,przygotuj] of [['slucham',async()=>{}],['przetwarzam',async s=>{s.ucho.slychac('Opowiedz mi o czajnikach');await s.zegar.plyn(1300)}],['odpowiadam',async s=>{s.odp?.({text:'Czajnik to poważna sprawa, naprawdę bardzo poważna.',source:'symulacja'});await s.zegar.plyn(200)}]])
test('powrót z uśpienia w stanie „'+stan+'”: mikrofon i lektor stoją, spóźniona odpowiedź przepada, nic nie rusza samo',async()=>{
  let oddaj;const s=scena({pytaj:()=>new Promise(r=>{oddaj=r})});s.odp=x=>oddaj(x);await s.start()
  if(stan==='odpowiadam'){s.ucho.slychac('Opowiedz mi o czajnikach');await s.zegar.plyn(1300)}
  await przygotuj(s);assert.equal(s.r.stan().stan,stan)
  s.zegar.uspij(2*3600e3);await s.zegar.plyn(3000);assert.equal(s.r.stan().stan,'wstrzymana');const n=s.ucho.otwarcia(),m=s.usta.powiedziane.length
  oddaj?.({text:'Spóźniona odpowiedź.',source:'symulacja'});await s.zegar.plyn(120000);assert.equal(s.r.stan().stan,'wstrzymana');assert.equal(s.ucho.aktywne(),false);assert.equal(s.ucho.otwarcia(),n);assert.equal(s.usta.powiedziane.length,m);assert.ok(!s.zapisy.some(z=>/Spóźniona/.test(z.tekst)))
})
test('krótkie przycięcie zegara (30 s) nie kończy rozmowy powodem „uspienie”',async()=>{const s=scena();await s.start();s.zegar.uspij(30000);await s.zegar.plyn(3000);assert.notEqual(s.r.stan().powod,'uspienie');assert.notEqual(s.r.stan().stan,'wstrzymana')})
test('zmiana konta i brak sieci: tura starego konta przepada; błąd sieci zamyka mikrofon i po powrocie nic nie rusza samo',async()=>{
  let oddaj;const s=scena({pytaj:()=>new Promise(r=>{oddaj=r})});await s.start();s.ucho.slychac('Opowiedz mi o czajnikach');await s.zegar.plyn(1300);s.r.uniewaznij('zmiana-konta');oddaj({text:'Dla starego konta.',source:'symulacja'});await s.zegar.plyn(5000)
  assert.equal(s.r.stan().powod,'zmiana-konta');assert.equal(s.usta.powiedziane.length,0)
  const b=scena({pytaj:async()=>{throw Error('sieć')}});await b.start();b.ucho.slychac('Opowiedz mi o czajnikach');await b.zegar.plyn(12000);assert.equal(b.r.stan().powod,'polaczenie');await b.zegar.plyn(60000);assert.equal(b.ucho.aktywne(),false)
})
test('STOP w każdym stanie: jedno wywołanie, cisza od razu, także gdy serwer milczy',async()=>{
  for(const ile of [0,50,1300,1500]){const s=scena({stopTreningu:()=>new Promise(()=>{}),pytaj:async()=>({text:'Długa odpowiedź o czajnikach i herbacie.',source:'symulacja'})});if(ile){await s.start();s.ucho.slychac('Opowiedz mi o czajnikach');await s.zegar.plyn(ile)}
    s.r.stop();assert.equal(s.stopy,1);assert.equal(s.ucho.aktywne(),false);assert.equal(s.r.stan().mowienie,false);await s.zegar.plyn(60000);assert.equal(s.ucho.aktywne(),false)}
})
test('zamknięcie alarmu oddaje osobno stan i komunikat ochrony, bez zaproszenia do treningu; druga sprawa trzyma ochronę',async()=>{
  const app=pokoj()
  for(const [konto,z] of [['filip','Od wczoraj boli mnie kolano przy bieganiu'],['kasia','Kłuje mnie w klatce i nie mogę złapać tchu.']]){
    const p=app.open(konto);assert.equal((await p.run({text:z,consent:true})).held,true)
    let e=p.state().explain,w;for(let i=0;e&&i<4;i++){w=await p.resolve({nr:e.nr,potwierdzam:true,powod:e.opcje[0].powod});assert.deepEqual(Object.keys(w).sort(),[...K.wyjasnienieAlarmu.pola].sort());assert.ok(K.wyjasnienieAlarmu.stanWyjasnienia.includes(w.stanWyjasnienia));assert.equal(w.wznawiaTrening,false);assert.doesNotMatch(w.komunikatOchrony,/wraca(my|j)|planu|trening|biegaj/i);assert.equal(w.stanWyjasnienia==='wyjasnione',p.state().held===false);e=w.wyjasnienie}
    assert.equal(p.state().held,false);assert.match(w.komunikatOchrony,/112|800 70/)
  }
  app.close()
})
