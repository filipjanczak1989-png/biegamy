// Pełna droga w laboratorium: plik „Z trasą” → zamknięta paczka → skrzynka → przeglądarka → ten sam kod One, który liczy kartę, mapę, wykresy i Replay.
import test from 'node:test'
import assert from 'node:assert/strict'
import {WAZNA,kluczUrzadzenia,otworz,skrzynka,zamknij} from '../kontrakt/slad-1.mjs'
import {jedenPlik} from '../../one/jeden-plik.mjs'
import {przebieg} from '../../one/przebieg.mjs'
import {odcisk} from '../../one/convergence/bieg-z-telefonu.mjs'
const SESJA='5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e10',bajty=t=>new TextEncoder().encode(t)
function plik(s=1800){const pr=[];let d=0;for(let i=0;i<=s;i++){if(i)d+=i<400?2.5:3.2;pr.push([i,Math.round(d*10)/10,Math.round((52+d/111195)*1e6)/1e6,17,80])}
  return JSON.stringify({v:1,typ:'biegamy-trening',trening:{sesja:SESJA,utc:Date.UTC(2027,0,1,8),strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:Math.round(d),szacowaneM:0,czas:s,aktywny:s,ruch:s,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.4-lab'},slad:{v:1,probki:pr,przerwy:[],okrazenia:[]}})}
async function swiat(){
  const tekst=plik(),t=JSON.parse(tekst).trening,o=odcisk(t),k=await kluczUrzadzenia();let teraz=Date.UTC(2027,0,1,9)
  const s=skrzynka({zegar:()=>teraz,podsumowanie:(konto,sesja)=>konto==='k-a'&&sesja===SESJA?{stan:'zapisany',odcisk:o}:null})
  return {tekst,o,k,s,minelo:ms=>{teraz+=ms},paczka:(x={})=>zamknij(tekst,{konto:'k-a',odcisk:o,publiczny:k.publiczny,zgoda:true,...x})}
}
test('trasa dochodzi bajt w bajt, a One pokazuje z niej to samo, co z pliku zapisanego ręcznie',async()=>{
  const x=await swiat(),p=await x.paczka();assert.deepEqual(x.s.przyjmij(p),{stan:'czeka'});assert.deepEqual(x.s.przyjmij(p),{stan:'czeka',powtorzenie:true})
  const wynik=await otworz(x.s.pobierz('k-a',SESJA),{prywatny:x.k.prywatny,konto:'k-a',odcisk:x.o});assert.equal(wynik,x.tekst)
  const a=jedenPlik(bajty(wynik),'a.json'),b=jedenPlik(bajty(x.tekst),'a.json');assert.deepEqual(przebieg(a.plik,0),przebieg(b.plik,0));assert.ok(przebieg(a.plik,0).slad);assert.equal(a.telefon.metry,JSON.parse(x.tekst).trening.metry)
  // Do serwera One dalej idzie samo podsumowanie.
  assert.ok(!/probki|slad|52\.0/.test(a.tekst));assert.ok(x.s.odebrane('k-a',SESJA));assert.equal(x.s.pobierz('k-a',SESJA),null);assert.ok(p.tresc.length<x.tekst.length/2)
})
test('serwer nie widzi położeń, a obcy klucz, obce konto, zmieniona paczka i podmienione podsumowanie niczego nie otwierają',async()=>{
  const x=await swiat(),p=await x.paczka(),surowe=Buffer.from(JSON.stringify(p)).toString('latin1')+Buffer.from(p.tresc,'base64url').toString('latin1');for(const s of ['52.0','probki','17,80'])assert.ok(!surowe.includes(s),s)
  const obcy=await kluczUrzadzenia(),n={prywatny:x.k.prywatny,konto:'k-a',odcisk:x.o},t=Buffer.from(p.tresc,'base64url');t[40]^=1
  for(const [q,o,powod] of [[p,{...n,prywatny:obcy.prywatny},'nie-do-otwarcia'],[p,{...n,konto:'k-b'},'nie-ta-paczka'],[{...p,konto:'k-b'},{...n,konto:'k-b'},'nie-do-otwarcia'],[{...p,tresc:t.toString('base64url')},n,'nie-do-otwarcia'],[{...p,odcisk:'x'},{...n,odcisk:'x'},'nie-do-otwarcia']])await assert.rejects(otworz(q,o),e=>e.powod===powod,powod)
})
test('bez zgody przy tym biegu nic nie wychodzi. Skrzynka nie przyjmuje trasy bez podsumowania, nie trzyma jej po terminie i zapomina konto',async()=>{
  const x=await swiat();for(const zgoda of [undefined,false,'tak'])await assert.rejects(x.paczka({zgoda}),e=>e.powod==='bez-zgody')
  const p=await x.paczka();for(const q of [{...p,konto:'k-b'},{...p,odcisk:'0'},{...p,nowe:1},null])assert.throws(()=>x.s.przyjmij(q))
  x.s.przyjmij(p);assert.equal(x.s.lista('k-a').length,1);assert.equal(x.s.lista('k-b').length,0);x.minelo(WAZNA);assert.equal(x.s.pobierz('k-a',SESJA),null)
  x.s.przyjmij(p);x.s.zapomnij('k-a');assert.equal(x.s.lista('k-a').length,0)
})
