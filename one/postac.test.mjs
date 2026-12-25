import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STANY,ZASTEPSTWA,WSPOLNE,WARIANTY,najblizszy,naPowierzchni,stanOdpowiedzi,stanRozmowy,stanTreningu,stanDnia,stanZespolu,stanSytuacji,ileTrwa,wariant,Z_EMOCJI} from './czeslaw/stany.mjs'
import {EMOCJE} from './czeslaw/wieslaw.mjs'
import {POZY,WYBORY,wybor,ustawWybor} from './widok-postaci.mjs'
import {EKRANY} from './widok-obecnosci.mjs'
import {RODZAJE_PODPOWIEDZI} from './czeslaw/proaktywny.mjs'
import {POWIERZCHNIE} from './czeslaw/kontrakty.mjs'

test('dwanaście stanów, każdy z pozą, a droga zastępstw zawsze kończy się w spoczynku',()=>{
  assert.equal(STANY.length,12)
  assert.deepEqual(Object.keys(POZY).sort(),[...STANY].sort())
  // Pozy istnieją w przypiętym rysunku. Literówka zostawiłaby postać bez gestu.
  const rysunek=readFileSync(new URL('next-lokalny/czeslaw-next/alive/alive.js',import.meta.url),'utf8')
  for(const [poza,usta] of Object.values(POZY))assert.ok(new RegExp('\\b'+poza+':').test(rysunek)&&usta>=0&&usta<=4,poza)
  for(const s of STANY){
    assert.ok(s==='spoczynek'||STANY.includes(ZASTEPSTWA[s]),s)
    assert.equal(najblizszy(s,x=>x==='spoczynek'),'spoczynek',s)
    assert.equal(najblizszy(s,()=>true),s)
  }
  assert.equal(najblizszy('nieznany',()=>true),'spoczynek')
  assert.equal(najblizszy('radosc',()=>false),null)
})

test('stan odpowiedzi bierze się z jej kształtu, a zdrowie i brak wiedzy wygrywają z uśmiechem',()=>{
  const c=(...r)=>r.map(rodzaj=>({rodzaj,tekst:'x'}))
  assert.equal(stanOdpowiedzi(null),'namysl')
  assert.equal(stanOdpowiedzi({zrodlo:'brak',puenta:'x'}),'namysl')
  assert.equal(stanOdpowiedzi({zrodlo:'lokalna',zdrowie:true,puenta:'x',czesci:c('fakt')}),'troska')
  assert.equal(stanOdpowiedzi({zrodlo:'lokalna',czesci:c('uwaga','fakt')}),'ostrzezenie')
  assert.equal(stanOdpowiedzi({zrodlo:'lokalna',czesci:c('fakt','uwaga')}),'wyjasnianie','uwaga na końcu zestawienia to nie alarm')
  assert.equal(stanOdpowiedzi({zrodlo:'lokalna',propozycja:{}}),'wyjasnianie')
  assert.equal(stanOdpowiedzi({zrodlo:'lokalna',puenta:'x'}),'radosc')
  assert.equal(stanOdpowiedzi({zrodlo:'lokalna',tresc:'x'}),'mowienie')
  // Jeden kontrakt emocji: każda emocja silnika ma stan, a objaw i zdrowie wygrywają także z nią.
  const e=(emotion,o={})=>({zrodlo:'lokalna',tresc:'x',prezentacja:{emocja:{emotion}},...o})
  assert.deepEqual(Object.keys(Z_EMOCJI).sort(),[...EMOCJE].sort())
  assert.ok(Object.values(Z_EMOCJI).every(s=>STANY.includes(s)))
  assert.deepEqual(['celebrating','amused','serious','neutral','constructor'].map(x=>stanOdpowiedzi(e(x))),['gratulacje','radosc','ostrzezenie','mowienie','mowienie'])
  assert.deepEqual([stanOdpowiedzi(e('amused',{zdrowie:true})),stanOdpowiedzi(e('concerned',{zdrowie:true,zrodlo:'brak'})),stanOdpowiedzi(e('amused',{zdrowie:true,pilne:true})),stanOdpowiedzi(e('neutral',{zrodlo:'brak'}))],['troska','troska','ostrzezenie','namysl'])
  assert.deepEqual(['otwarcie','pisze','czeka','blad','zatwierdzono','odrzucono','cisza'].map(f=>stanRozmowy(f)),['powitanie','sluchanie','namysl','spoczynek','radosc','spoczynek','spoczynek'])
})

test('na ekranie wspólnym z twarzy nie da się wyczytać zdrowia ani ostrzeżenia, na żadnej drodze',()=>{
  assert.ok(WSPOLNE.every(p=>POWIERZCHNIE[p]&&!POWIERZCHNIE[p].prywatna))
  for(const p of WSPOLNE){
    for(const s of STANY)assert.ok(!['troska','ostrzezenie'].includes(naPowierzchni(s,p)),p+' '+s)
    assert.equal(stanOdpowiedzi({zrodlo:'lokalna',zdrowie:true},p),stanOdpowiedzi({zrodlo:'brak'},p),'odpowiedź o zdrowiu wygląda jak każda, na którą nie ma danych')
    assert.equal(stanTreningu('sygnal',p),'namysl')
    assert.equal(stanSytuacji('rozmowa-o-obciazeniu',p),'namysl')
  }
  assert.equal(naPowierzchni('troska'),'troska')
})

test('dzień, zespół i trening: mina zgadza się z tym, co stoi na ekranie',()=>{
  assert.deepEqual([stanDnia({rekord:true,treningi:1}),stanDnia({pierwszyRaz:true}),stanDnia({treningi:2,wykonane:2}),stanDnia({treningi:2,wykonane:1}),stanDnia(),stanDnia({treningi:0,wykonane:0})],['gratulacje','powitanie','radosc','motywowanie','spoczynek','spoczynek'])
  assert.deepEqual([stanZespolu({uwagi:3,osob:8}),stanZespolu({osob:8}),stanZespolu()],['wyjasnianie','radosc','spoczynek'])
  assert.deepEqual(['start','meta','rekord','pauza','stop','cokolwiek'].map(z=>stanTreningu(z)),['motywowanie','gratulacje','gratulacje','sluchanie','pozegnanie','spoczynek'])
  // Każda sytuacja, którą silnik potrafi zauważyć, ma własną minę i dokładnie jedno miejsce na ekranach.
  const wszystkie=Object.values(RODZAJE_PODPOWIEDZI).flat(),miejsca=Object.values(EKRANY).flat()
  assert.deepEqual([...miejsca].sort(),[...wszystkie].sort())
  assert.ok(wszystkie.every(r=>stanSytuacji(r)!=='spoczynek'))
  assert.equal(stanSytuacji('constructor'),'spoczynek')
})

test('gest trwa tyle, ile czytanie, a słuchanie i namysł do następnego zdarzenia',()=>{
  assert.deepEqual(['spoczynek','sluchanie','namysl'].map(s=>ileTrwa(s,500)),[null,null,null])
  assert.equal(ileTrwa('powitanie'),2600)
  assert.deepEqual([ileTrwa('mowienie',0),ileTrwa('mowienie',100),ileTrwa('mowienie',1e6),ileTrwa('mowienie',NaN)],[3200,5500,14000,3200])
})

test('wariant dla sprzętu: brak wiedzy to nie zapas, a wolna klatka schodzi niżej',()=>{
  const pelny={full:true,lite:true,static:true},dzis={lite:true,static:true}
  assert.deepEqual(WARIANTY,['full','lite','static','text'])
  assert.equal(wariant({jest:pelny,karta:'ANGLE (NVIDIA GeForce RTX 3060)',rdzenie:8,pamiec:16}),'full')
  for(const karta of [null,'','ANGLE (Intel, Intel(R) UHD Graphics 605)','Google SwiftShader','Microsoft Basic Render Driver'])assert.equal(wariant({jest:pelny,karta,rdzenie:8,pamiec:16}),'lite',String(karta))
  assert.equal(wariant({jest:pelny,karta:'NVIDIA',rdzenie:2,pamiec:16}),'lite')
  assert.equal(wariant({jest:pelny,karta:'NVIDIA',rdzenie:8,pamiec:16,klatka:30}),'lite')
  assert.equal(wariant({jest:dzis,klatka:41}),'static')
  assert.equal(wariant({jest:dzis,klatka:39}),'lite')
  for(const o of [{ograniczony:true},{oszczedzanie:true},{rozmiar:58}])assert.equal(wariant({jest:pelny,...o}),'static')
  // Wybór osoby jest ważniejszy, ale nie wyczaruje wariantu, którego nie ma.
  assert.deepEqual([wariant({wybor:'text',jest:dzis}),wariant({wybor:'static',jest:dzis}),wariant({wybor:'full',jest:dzis}),wariant({wybor:'cokolwiek',jest:dzis}),wariant({wybor:'lite',jest:{}})],['text','static','lite','lite','text'])
})

test('wybór postaci zostaje na urządzeniu, nie zna śmieci i działa bez pamięci przeglądarki',t=>{
  assert.deepEqual(WYBORY.map(([k])=>k),['auto','lite','static','text'])
  assert.equal(wybor(),'auto','bez pamięci przeglądarki')
  const m=new Map()
  globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,v)},removeItem:k=>{m.delete(k)}}
  t.after(()=>{delete globalThis.localStorage})
  ustawWybor('text')
  assert.equal(wybor(),'text')
  ustawWybor('<b>')
  assert.equal(wybor(),'text')
  m.set('one-wieslaw','smiec')
  assert.equal(wybor(),'auto')
  ustawWybor('static')
  ustawWybor('auto')
  assert.deepEqual([wybor(),m.size],['auto',0])
})
