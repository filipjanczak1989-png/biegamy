import test from 'node:test'
import assert from 'node:assert/strict'
import {ustaZeStanem,ustaLokalne,silnikNaKomputerze,znakiOdpowiedzi,WARIANTY} from './glos.mjs'
import {rozmowaGlosowa,TRYBY} from '../one-button/sterownik.mjs'
import {registerHooks} from 'node:module'
// W przeglądarce te dwa pliki One podaje serwer pod adresem widoku. Tu wskazuję ich prawdziwe miejsce.
registerHooks({resolve:(n,c,d)=>['./glos.mjs','./wymowa.mjs'].includes(n)&&c.parentURL?.endsWith('one-button/usta-chrome.mjs')?{url:new URL('../../one/'+n,import.meta.url).href,shortCircuit:true}:d(n,c)})
const {ustaChrome}=await import('../one-button/usta-chrome.mjs')
// Atrapa Web Speech: zdarzenia wywołuje próba.
function okno({glos=true}={}){
  const kolejka=[];return {kolejka,localStorage:{getItem:()=>null,setItem(){}},SpeechSynthesisUtterance:class{constructor(t){this.text=t}},
    speechSynthesis:{getVoices:()=>glos?[{name:'Microsoft Adam',lang:'pl-PL',localService:true}]:[],speak:u=>kolejka.push(u),cancel(){},addEventListener(){}}}
}
function zegarek(){let t=0,l=[];return {teraz:()=>t,za(ms,f){const z={t:t+ms,f};l.push(z);return ()=>{l=l.filter(x=>x!==z)}},async idz(ms){const cel=t+ms;for(;;){const z=l.filter(x=>x.t<=cel).sort((a,b)=>a.t-b.t)[0];if(!z)break;l=l.filter(x=>x!==z);t=z.t;z.f();await new Promise(setImmediate)}t=cel;await new Promise(setImmediate)}}}
const ucho=()=>{const u={otwarte:0,start:0};return Object.assign(u,{dostepne:()=>true,sluchaj(){u.start++;u.otwarte++;let z=false;const zamknij=()=>{if(!z){z=true;u.otwarte--}};return {zatrzymaj:zamknij,przerwij:zamknij,stop:zamknij}}})}
const fazy=l=>l.map(x=>x.faza)

test('usta ruszają dopiero od prawdziwego początku dźwięku; granice słów, pauza, wznowienie i koniec idą jako prawdziwe zdarzenia',()=>{
  const o=okno(),l=[],u=ustaZeStanem(ustaChrome(o),x=>l.push(x));u.mow('Dzień dobry.',{naKoniec(){},naBlad(){}})
  assert.deepEqual([l.at(-1).faza,l.at(-1).ruchUst],['przygotowanie',false])
  const w=o.kolejka[0];w.onstart();assert.equal(u.stan().ruchUst,true)
  w.onboundary({name:'word',charIndex:7,charLength:5});assert.deepEqual([u.stan().granice,u.stan().slowo.od],['slowa',7])
  w.onpause();assert.equal(u.stan().ruchUst,false);w.onresume();assert.equal(u.stan().ruchUst,true)
  w.onend();assert.deepEqual([u.stan().faza,u.stan().ruchUst,u.stan().granice],['koniec',false,'slowa'])
})
test('głos bez granic słów: koniec mówi wprost „brak”, a zdarzenia spóźnione po STOP i z poprzedniego odczytu nie ruszają ust',()=>{
  const o=okno(),l=[],u=ustaZeStanem(ustaChrome(o),x=>l.push(x)),cb={naKoniec(){},naBlad(){}}
  u.mow('Pierwsze.',cb);o.kolejka[0].onstart();o.kolejka[0].onend();assert.equal(u.stan().granice,'brak')
  const m=u.mow('Drugie.',cb);o.kolejka[1].onstart();m.przerwij();assert.equal(u.stan().faza,'przerwano');const ile=l.length
  o.kolejka[1].onboundary({charIndex:0});o.kolejka[1].onresume();o.kolejka[1].onend();o.kolejka[1].onstart();assert.equal(l.length,ile)
  u.mow('Trzecie.',cb);o.kolejka[2].onstart();u.mow('Czwarte.',cb);assert.equal(u.stan().faza,'przygotowanie');o.kolejka[2].onend();assert.equal(u.stan().faza,'przygotowanie')
  o.kolejka[3].onerror({error:'audio-hardware'});assert.deepEqual([u.stan().faza,u.stan().kod,u.stan().ruchUst],['blad','audio-hardware',false])
})
test('trzy warianty: pisanie nie otwiera mikrofonu, każdy ma własny STOP, a po STOP nic nie wraca samo',async()=>{
  assert.deepEqual(Object.values(WARIANTY).map(x=>x.tryb).sort(),Object.keys(TRYBY).sort())
  for(const [tryb,w] of Object.entries(WARIANTY)){
    const o=okno(),z=zegarek(),u=ustaZeStanem(ustaChrome(o)),e=ucho();let stopy=0
    const r=rozmowaGlosowa({ucho:e,usta:u,zegar:z,pytaj:async()=>({text:'Jutro masz osiem kilometrów.'}),stopTreningu:async()=>{stopy++;return {ok:true}},ustawienia:{tryb}})
    const p=r.napisz('Co mam jutro?');await z.idz(50)
    assert.equal(o.kolejka.length>0,w.lektor,tryb);assert.equal(e.start,0,tryb+' mikrofon')
    if(w.lektor){o.kolejka[0].onstart();assert.equal(u.stan().ruchUst,true);(r.przerwijOdczyt??r.przerwij)();assert.equal(u.stan().ruchUst,false)}
    void p;const ile=o.kolejka.length;await z.idz(200000);assert.equal(o.kolejka.length,ile);assert.equal(e.start,0);assert.equal(stopy,0,'STOP głosu nie jest STOP treningu')
  }
})
test('lokalny silnik: zdanie po zdaniu, granice z silnika, przerwanie ucina wszystko; zapas tylko przed pierwszym dźwiękiem',async()=>{
  const tik=()=>new Promise(setImmediate),z=zegarek(),gra=[],odtw={graj(d,c){const x={d,c,stop:0,przerwij(){x.stop++}};gra.push(x);return x}}
  let psuj=false,gotowy=true;const silnik={nazwa:'Zosia',gotowy:()=>gotowy,syntezuj:async t=>{if(psuj)throw Error('x');return {dzwiek:t,granice:[{ms:100,od:0,dlugosc:4}]}}}
  const zapas={mowil:[],dostepne:()=>true,mow(t){zapas.mowil.push(t);return {przerwij(){zapas.stop=true}}},cisza(){}},l=[],u=ustaZeStanem(ustaLokalne({silnik,odtwarzacz:odtw,zapas,zegar:z}),x=>l.push(x));let koniec=0
  u.mow('Raz. Dwa.',{naKoniec:()=>koniec++});await tik();await tik();gra[0].c.naStart();await z.idz(150);assert.equal(u.stan().slowo.zdanie,0)
  gra[0].c.naKoniec();await tik();assert.equal(gra[1].d,'Dwa.');gra[1].c.naStart();gra[1].c.naKoniec();assert.deepEqual([koniec,u.stan().faza],[1,'koniec'])
  const m=u.mow('Trzy. Cztery.',{naKoniec:()=>koniec++});await tik();await tik();gra[2].c.naStart();m.przerwij();assert.equal(gra[2].stop,1);gra[2].c.naKoniec();await tik();assert.deepEqual([gra.length,koniec],[3,1])
  psuj=true;u.mow('Pięć.',{});await tik();await tik();await tik();assert.deepEqual(zapas.mowil,['Pięć.'])
  gotowy=false;u.mow('Sześć.',{});assert.deepEqual(zapas.mowil,['Pięć.','Sześć.'])
})
test('silnik poza tym komputerem jest odrzucany; brak żadnego głosu jest jawnym błędem, a tekst zostaje na ekranie',()=>{
  for(const a of ['https://tts.example.com/','http://192.168.1.5:9/','http://127.0.0.1.example.com/','http://a:b@127.0.0.1/'])assert.throws(()=>silnikNaKomputerze({adres:a}),a)
  assert.equal(silnikNaKomputerze({adres:'http://127.0.0.1:5005/'}).gotowy(),false)
  const u=ustaZeStanem(ustaChrome(okno({glos:false})));assert.throws(()=>u.mow('Hej.',{}));assert.deepEqual([u.stan().faza,u.stan().kod],['blad','brak-glosu'])
})
test('znaki dla twarzy: poprawka jest jawna także przy poleceniu załatwionym lokalnie; widok nie czyta tekstu',()=>{
  assert.equal(znakiOdpowiedzi({diag:{kod:'pamiec',zmianyPamieci:[{co:'poprawiono',rodzaj:'fakt'}]}}).poprawka,true)
  assert.equal(znakiOdpowiedzi({diag:{sygnaly:['niezrozumienie']}}).poprawka,true)
  assert.deepEqual([znakiOdpowiedzi({diag:{sygnaly:['ironia']}}).ironia,znakiOdpowiedzi({silent:true}).cisza,znakiOdpowiedzi({held:true}).ochrona,znakiOdpowiedzi(null).poprawka],[true,true,true,false])
})
