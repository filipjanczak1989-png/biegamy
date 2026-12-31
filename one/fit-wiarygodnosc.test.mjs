// Never Lose a Run V (Astra III), F15, F16 i F20: plik jest poprawny, kilometry też, ale kadencja albo ślad mówi coś niemożliwego. Mówimy o tym przed zapisem.
import test from 'node:test'
import assert from 'node:assert/strict'
import {jakoscZapisu,kadencjaNiewiarygodna,sladObokLicznika,zdaniaJakosci} from './lapy.mjs'
import {czytajPrzebieg,miary,przebieg} from './przebieg.mjs'
// 900 s po 3,33 m/s na północ. krotnosc: ile razy dalej idzie ślad niż licznik.
const zapis=({krotnosc=1,kad=174,s=900}={})=>Array.from({length:s+1},(_,t)=>({t,cm:Math.round(t*1000/3),sz:52.2+t*10/3*krotnosc/111195,dl:17.3,kad}))
const zdania=o=>zdaniaJakosci(jakoscZapisu(zapis(o)))

test('zwykły bieg i zwykły błąd GPS nie dostają uwagi, a ślad stojący w miejscu albo dwa razy za długi tak',()=>{
  for(const krotnosc of [1,.9,1.1,1.2])assert.deepEqual(zdania({krotnosc}),[],'krotność '+krotnosc)
  assert.match(zdania({krotnosc:0})[0],/po śladzie 0 km, według licznika 3 km\. Zapisujemy dystans z licznika/)
  assert.match(zdania({krotnosc:2})[0],/po śladzie 6 km, według licznika 3 km/)
  assert.deepEqual(zdania({krotnosc:2,s:60}),[],'poniżej 300 m różnicy nie ma o czym mówić')
  assert.equal(sladObokLicznika(zapis({krotnosc:2}).map(({sz,dl,...x})=>x)),null,'bieżnia bez GPS')
  const l=zapis({krotnosc:2}).filter(x=>x.t<300||x.t>500)
  assert.deepEqual(zdaniaJakosci(jakoscZapisu(l)).length,1,'luka mówi o sobie sama, bez drugiego zdania o tym samym')
})

test('kadencja, z którą nie da się biec, dostaje uwagę i nie wchodzi do średniej ani do długości kroku. Sprint i pojedynczy skok zostają',async()=>{
  assert.match(zdania({kad:496})[0],/około 496 kroków na minutę/)
  for(const kad of [150,200,240,260])assert.deepEqual(zdania({kad}),[])
  assert.equal(kadencjaNiewiarygodna([...Array(99).fill(176),500]),null)
  const gpx=kad=>'<?xml version="1.0"?><gpx version="1.1" creator="t" xmlns="http://www.topografix.com/GPX/1/1" xmlns:g="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"><trk><type>running</type><trkseg>'+Array.from({length:120},(_,i)=>`<trkpt lat="${52.2+i*3.3/111195}" lon="17.3"><time>${new Date(Date.parse('2026-12-20T10:00:00Z')+i*1000).toISOString()}</time><extensions><g:TrackPointExtension><g:cad>${kad}</g:cad></g:TrackPointExtension></extensions></trkpt>`).join('')+'</trkseg></trk></gpx>'
  const czytaj=async kad=>{const p=przebieg(await czytajPrzebieg(new TextEncoder().encode(gpx(kad)),'t.gpx'));return [p.uwagi.some(z=>/kroków na minutę/.test(z)),miary(p).kadencja?.srednia??null,miary(p).krok===null]}
  assert.deepEqual(await czytaj(88),[false,176,false])
  assert.deepEqual(await czytaj(496),[true,null,true])
})
