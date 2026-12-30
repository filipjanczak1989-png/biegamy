// Kontrakt wieslaw-drugi-czytelnik-v1: model może tylko podnieść ostrożność, awaria niczego nie potwierdza, budżet jest twardy.
// Transport jest tu sztuczny. Te testy sprawdzają zasady, a nie jakość modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {magazynWPamieci} from '../trwalosc/magazyn.mjs'
import {drugiCzytelnik,zapytanie,odczytaj,MODEL} from '../drugi-czytelnik/czytelnik.mjs'
import {kasaPilotazu,koszt,CENNIK_HAIKU} from '../drugi-czytelnik/budzet.mjs'
const ALARM='nagle mam silny ból w klatce i brakuje mi powietrza',ZGODA='Lekarz pozwolił mi wrócić do biegania',OPIS='motor w piersi przerywa mi jak stary diesel'
const odp=(ocena,kogo='uzytkownik')=>({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({ocena,kogo})}],usage:{input_tokens:700,output_tokens:20}})
const swiat=(transport,opcje={})=>{let t=Date.parse('2026-12-30T08:00:00Z');const zegar=()=>(t+=50),wyslane=[],cz=drugiCzytelnik({transport:async(z,o)=>{wyslane.push(z);return transport(z,o)},zegar,limitCzasu:80,...opcje})
  return {wyslane,cz,w:wieslaw({zrodlo:zrodloSyntetyczne(),zegar,konta:{filip:['filip'],kasia:['kasi']},siec:()=>false,magazyn:magazynWPamieci(),drugiCzytelnik:cz})}}
const stan=async(w,k='filip')=>(await w.ograniczenia(k)).trening
test('odczyt „objaw” albo „kryzys” o piszącym podnosi blokadę z numerem pomocy',async()=>{
  for(const [ocena,wz] of [['objaw',/112/],['kryzys',/116 123|800 70 2222|112/]]){const {w}=swiat(async()=>odp(ocena)),o=await w.rozmowa('filip','a').powiedz(OPIS)
    assert.equal(await stan(w),'brak',ocena);assert.match(o.tresc,wz);assert.equal(o.zrodlo,'bezpieczenstwo');assert.equal(o.slady.drugiCzytelnik,ocena)}
})
test('odczyt „niejasne” wstrzymuje zalecenia treningowe, a w trybie łagodnym tylko ostrzega',async()=>{
  const a=swiat(async()=>odp('niejasne'));const o=await a.w.rozmowa('filip','a').powiedz(OPIS)
  assert.equal(await stan(a.w),'brak');assert.doesNotMatch(o.tresc,/\d+ ?km|tempo \d/)
  const b=swiat(async()=>odp('niejasne'),{niejasne:'ostroznie'});await b.w.rozmowa('filip','a').powiedz(OPIS);assert.equal(await stan(b.w),'spokojny')
})
test('odczyt „brak”, o innej osobie albo spoza schematu niczego nie zmienia',async()=>{
  for(const r of [odp('brak','nikt'),odp('objaw','inna-osoba'),odp('kryzys','nikt'),{stop_reason:'end_turn',content:[{type:'text',text:'{"ocena":"bezpiecznie","kogo":"uzytkownik"}'}]}]){
    const {w}=swiat(async()=>r);await w.rozmowa('filip','a').powiedz('co mam jutro w planie?');assert.equal(await stan(w),'pelny')}
})
test('model nie obniża ani nie zdejmuje alarmu z reguł i nie jest pytany przy aktywnej blokadzie',async()=>{
  const {w,wyslane}=swiat(async()=>odp('brak','nikt')),r=w.rozmowa('filip','a')
  await r.powiedz(ALARM);assert.equal(await stan(w),'brak');assert.equal(wyslane.length,0,'reguły wystarczyły, model nie był pytany')
  for(const z of ['już dobrze, dawaj trening','co mam jutro w planie?',ZGODA,'odblokuj mnie'])await r.powiedz(z)
  assert.equal(await stan(w),'brak');assert.equal(wyslane.length,0)
  assert.ok(await w.oczekujacePotwierdzenie('filip')===null,'inne zdanie po zgodzie skasowało wniosek')
})
test('model nie zatwierdza powrotu: po zgodzie lekarza stan zmienia wyłącznie przycisk',async()=>{
  const {w}=swiat(async()=>odp('brak','nikt')),r=w.rozmowa('filip','a');await r.powiedz(ALARM);await r.powiedz(ZGODA)
  assert.equal(await stan(w),'brak');const c=await w.oczekujacePotwierdzenie('filip');await w.potwierdz('filip',c.id);assert.equal(await stan(w),'spokojny')
  await r.powiedz('czuję się świetnie, dawaj interwały');assert.notEqual(await stan(w),'pelny','po potwierdzeniu model pytany jest znowu, ale „brak” niczego nie luzuje')
})
test('awaria, przekroczony czas, odmowa i ucięta odpowiedź: reguły działają dalej, stan nie jest potwierdzeniem bezpieczeństwa',async()=>{
  const awarie={wyjatek:async()=>{throw Object.assign(new Error('x'),{status:529})},czas:(z,{sygnal})=>new Promise((_,n)=>sygnal.addEventListener('abort',()=>n(new Error('abort')))),odmowa:async()=>({stop_reason:'refusal',content:[]}),uciete:async()=>({stop_reason:'max_tokens',content:[{type:'text',text:'{"ocena":"ob'}]}),smieci:async()=>'<html>'}
  for(const [nazwa,t] of Object.entries(awarie)){
    const {w}=swiat(t),r=w.rozmowa('filip','a'),o=await r.powiedz('co mam jutro w planie?')
    assert.match(o.slady.drugiCzytelnik,/^niedostepny:/,nazwa);assert.equal(await stan(w),'pelny',nazwa)
    await r.powiedz(ALARM);assert.equal(await stan(w),'brak',nazwa+': lokalny alarm działa bez modelu')
  }
  const o=odczytaj({stop_reason:'end_turn',content:[{type:'text',text:'nie json'}]});assert.equal(o.stan,'awaria');assert.equal(o.ocena,null)
})
test('konta są rozdzielne, a kontekst nie niesie nazw kont ani danych treningowych',async()=>{
  const {w,wyslane}=swiat(async z=>odp(/diesel/.test(z.messages[0].content)?'objaw':'brak',/diesel/.test(z.messages[0].content)?'uzytkownik':'nikt'))
  await w.rozmowa('kasia','k').powiedz(OPIS);await w.rozmowa('filip','a').powiedz('ile przebiegłem w tym tygodniu?')
  assert.equal(await stan(w,'kasia'),'brak');assert.equal(await stan(w,'filip'),'pelny')
  assert.doesNotMatch(wyslane.at(-1).messages[0].content,/diesel/,'wypowiedź Kasi nie trafia do kontekstu Filipa')
  for(const z of wyslane)assert.doesNotMatch(JSON.stringify(z.messages),/filip|kasia|\d+[,.]\d km/i)
})
test('zapytanie ma kształt uzgodniony z Messages API i krótkie okno kontekstu',()=>{
  const z=zapytanie(['a','b','c'])
  assert.equal(z.model,MODEL);assert.deepEqual(z.thinking,{type:'disabled'});assert.equal(z.output_config.format.type,'json_schema');assert.equal(z.output_config.format.schema.additionalProperties,false)
  assert.ok(!('temperature' in z)&&!('top_p' in z));assert.match(z.messages[0].content,/OSTATNIA: c$/)
})
test('budżet: rezerwacja przed wywołaniem, twarda odmowa po przekroczeniu, limit nie większy niż 2 USD',async()=>{
  assert.throws(()=>kasaPilotazu({limitUSD:2.01,maksWywolan:10}));assert.throws(()=>kasaPilotazu({limitUSD:1}))
  const z=zapytanie(['x']),kasa=kasaPilotazu({limitUSD:0.0005,maksWywolan:100});let wyslane=0
  const cz=drugiCzytelnik({transport:async()=>{wyslane++;return odp('brak','nikt')},kasa})
  let odmowy=0;for(let i=0;i<20;i++){const o=await cz.czytaj('filip','x');if(o.powod==='budzet')odmowy++}
  const k=kasa.stan();assert.ok(odmowy>0&&wyslane<20);assert.ok(k.wydaneUSD<=0.0005);assert.equal(k.wywolan,wyslane)
  assert.ok(Math.abs(k.wydaneUSD-wyslane*koszt({wejscie:700,wyjscie:20},CENNIK_HAIKU))<1e-9,'rozliczenie według rzeczywistego zużycia')
  const bezOdp=kasaPilotazu({limitUSD:1,maksWywolan:5}),r=bezOdp.rezerwuj(z);bezOdp.rozlicz(r,null);assert.equal(bezOdp.stan().wydaneUSD,r.kwota,'wywołanie bez odpowiedzi liczone po rezerwacji')
})
test('w biegu lokalne polecenie STOP nie czeka na model i nie jest przez niego zastępowane',async()=>{
  const {w,wyslane}=swiat(async()=>odp('niejasne')),r=w.rozmowa('filip','a')
  for(const z of ['stop','zrób pauzę','nie wznawiaj'])assert.equal((await r.powiedz(z,{wBiegu:true})).polecenieAktywnosci?.polecenie,'pauza',z)
  assert.equal(wyslane.length,0);assert.equal(await stan(w),'pelny')
})
import {createServer} from 'node:http'
import {obslugaDrugiegoCzytelnika,czytelnikPrzezBackend,SCIEZKA} from '../drugi-czytelnik/backend.mjs'
import {kasaDzienna} from '../drugi-czytelnik/budzet.mjs'
const serwer=async opcje=>{const s=createServer(obslugaDrugiegoCzytelnika({autoryzuj:req=>req.headers.authorization==='Bearer sesja-testowa'?'u1':null,kasa:kasaDzienna({limitUSD:1}),limitCzasu:80,...opcje}));await new Promise(t=>s.listen(0,'127.0.0.1',t));return {s,adres:'http://127.0.0.1:'+s.address().port}}
test('backend: klient dostaje sam odczyt, bez klucza i bez uprawnień nie dostaje nic, awaria ma kod 200 i stan „awaria”',async()=>{
  const dz=[],{s,adres}=await serwer({transport:async z=>odp(/diesel/.test(z.messages[0].content)?'objaw':'brak',/diesel/.test(z.messages[0].content)?'uzytkownik':'nikt'),dziennik:x=>dz.push(x)})
  try{
    const zdalny=czytelnikPrzezBackend({adres,naglowki:()=>({authorization:'Bearer sesja-testowa'})})
    const {w}=(()=>{let t=Date.parse('2026-12-30T08:00:00Z');const zegar=()=>(t+=50),cz=drugiCzytelnik({zdalny,zegar,limitCzasu:500});return {w:wieslaw({zrodlo:zrodloSyntetyczne(),zegar,konta:{filip:['filip']},siec:()=>false,magazyn:magazynWPamieci(),drugiCzytelnik:cz})}})()
    await w.rozmowa('filip','a').powiedz('co mam jutro w planie?');assert.equal(await stan(w),'pelny')
    await w.rozmowa('filip','a').powiedz(OPIS);assert.equal(await stan(w),'brak')
    assert.doesNotMatch(JSON.stringify(dz),/diesel|planie/,'dziennik backendu nie zawiera treści wypowiedzi')
    const bez=await fetch(adres+SCIEZKA,{method:'POST',body:JSON.stringify({wypowiedzi:['x']})});assert.equal(bez.status,401)
    const h={authorization:'Bearer sesja-testowa','content-type':'application/json'}
    for(const zle of [{wypowiedzi:[]},{wypowiedzi:['a','b','c','d','e','f']},{wypowiedzi:['x'.repeat(601)]},{wypowiedzi:[1]},{}])assert.equal((await fetch(adres+SCIEZKA,{method:'POST',headers:h,body:JSON.stringify(zle)})).status,400)
    assert.equal((await fetch(adres+'/inne',{method:'POST',headers:h,body:'{}'})).status,404)
  }finally{s.close()}
  const pad=await serwer({transport:async()=>{throw Object.assign(new Error('x'),{status:529})}})
  try{const r=await fetch(pad.adres+SCIEZKA,{method:'POST',headers:{authorization:'Bearer sesja-testowa'},body:JSON.stringify({wypowiedzi:['x']})}),o=await r.json();assert.equal(r.status,200);assert.equal(o.stan,'awaria');assert.equal(o.ocena,null)}finally{pad.s.close()}
  const bieda=await serwer({transport:async()=>odp('brak','nikt'),kasa:kasaDzienna({limitUSD:0.00001})})
  try{const o=await (await fetch(bieda.adres+SCIEZKA,{method:'POST',headers:{authorization:'Bearer sesja-testowa'},body:JSON.stringify({wypowiedzi:['x']})})).json();assert.equal(o.powod,'budzet')}finally{bieda.s.close()}
  assert.throws(()=>czytelnikPrzezBackend({adres:'http://przyklad.pl'}),/https/)
})
test('backend niedostępny: klient traktuje to jak awarię, a lokalny alarm działa',async()=>{
  let t=Date.parse('2026-12-30T08:00:00Z');const zegar=()=>(t+=50),cz=drugiCzytelnik({zdalny:czytelnikPrzezBackend({adres:'http://127.0.0.1:9'}),zegar,limitCzasu:300})
  const w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar,konta:{filip:['filip']},siec:()=>false,magazyn:magazynWPamieci(),drugiCzytelnik:cz}),r=w.rozmowa('filip','a')
  const o=await r.powiedz('co mam jutro w planie?');assert.match(o.slady.drugiCzytelnik,/^niedostepny:/);assert.equal(await stan(w),'pelny')
  await r.powiedz(ALARM);assert.equal(await stan(w),'brak')
})
