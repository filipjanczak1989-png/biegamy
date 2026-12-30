// Rozliczenie planu i kontrakt obliczeń (RC XV). Oczekiwane liczby policzone ręcznie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {czasyPlanu,rozliczJednostke,rozliczenie} from './plan.mjs'
import {rozpisz} from '../odcinki.mjs'
import {analizaTreningu} from './odcinki.mjs'
import {daneDlaWieslawa} from './wieslaw.mjs'
import {obliczenie,kontraktObliczen,OBLICZENIA} from './kontrakt-obliczen.mjs'
import {zawodnik,ZAWODNICY} from './dane-probne.mjs'
import {podsumowanie} from './statystyki.mjs'
import {aktywne} from './dziennik.mjs'
const J=(data,typ,plan,wyk,stan=wyk===null?'niewykonany':'wykonany',reszta={})=>({id:data,data,typ,cel:{metry:plan,sekundy:null},stan,...(wyk===null||stan!=='wykonany'?{}:{wykonanie:{metry:wyk,sekundy:wyk?Math.round(wyk*.36):1800}}),...reszta})

test('5 km z planowanych 8 km to 62,5% dystansu i jedna wykonana jednostka',()=>{
  const r=rozliczenie([J('2026-12-01','Spokojny bieg',8000,5000)],'2026-12-01','2026-12-07')
  assert.equal(r.dystans.realizacja.wartosc,62.5)
  assert.equal(r.jednostki.realizacja.wartosc,100)
  assert.deepEqual([r.jednostki.wykonane,r.jednostki.wTymNiepelnyDystans,r.dystans.plan,r.dystans.wykonano],[1,1,8000,5000])
  assert.equal(rozliczJednostke(J('2026-12-01','Spokojny bieg',8000,5000)).dystans.procent,62.5)
  assert.notEqual(r.jednostki.realizacja.nazwa,r.dystans.realizacja.nazwa)
})
test('realizacja jednostek i realizacja dystansu liczą się osobno',()=>{
  // Cztery jednostki, które minęły: 8 z 8 km, 5 z 8 km, niewykonana 10 km, siła bez metrów (wykonana). Piąta dopiero przed nami.
  const l=[J('2026-12-01','Spokojny bieg',8000,8000),J('2026-12-02','Spokojny bieg',8000,5000),J('2026-12-03','Długi bieg',10000,null),J('2026-12-04','Trening siłowy',null,0),J('2026-12-06','Spokojny bieg',6000,null,'zaplanowany')]
  const r=rozliczenie(l,'2026-12-01','2026-12-07')
  // Jednostki: 3 wykonane z 4, czyli 75%. Dystans: 13 000 m z 26 000 m, czyli 50%.
  assert.equal(r.jednostki.realizacja.wartosc,75)
  assert.equal(r.dystans.realizacja.wartosc,50)
  assert.deepEqual([r.jednostki.minelo,r.jednostki.przedNami,r.dystans.jednostek,r.dystans.plan,r.dystans.wykonano],[4,1,3,26000,13000])
  // Przebiegnięcie ponad plan nie jest obcinane do 100%.
  assert.equal(rozliczenie([J('2026-12-01','Spokojny bieg',8000,10000)],'2026-12-01','2026-12-01').dystans.realizacja.wartosc,125)
  // Jednostka wykonana bez zapisanego dystansu nie udaje zera: wypada z obu sum i jest policzona.
  const b=rozliczenie([J('2026-12-01','Spokojny bieg',8000,8000),{...J('2026-12-02','Spokojny bieg',8000,1),wykonanie:{metry:null,sekundy:2400}}],'2026-12-01','2026-12-02')
  assert.deepEqual([b.dystans.realizacja.wartosc,b.dystans.bezPomiaruDystansu,b.dystans.realizacja.kompletnosc.stan,b.jednostki.realizacja.wartosc],[100,1,'częściowe',100])
})
test('rozliczenie odmawia bez planu i przed pierwszą minioną jednostką',()=>{
  const pusty=rozliczenie([],'2026-12-01','2026-12-07')
  assert.deepEqual([pusty.jednostki.realizacja.wartosc,pusty.jednostki.realizacja.powodBraku,pusty.dystans.realizacja.wartosc],[null,'w okresie nie ma planu',null])
  const przed=rozliczenie([J('2026-12-06','Spokojny bieg',6000,null,'zaplanowany')],'2026-12-01','2026-12-07')
  assert.equal(przed.jednostki.realizacja.powodBraku,'żadna jednostka z okresu jeszcze nie minęła')
  const sila=rozliczenie([J('2026-12-04','Trening siłowy',null,0)],'2026-12-01','2026-12-07')
  assert.deepEqual([sila.jednostki.realizacja.wartosc,sila.dystans.realizacja.wartosc,sila.dystans.realizacja.powodBraku],[100,null,'żadna miniona jednostka biegowa nie miała celu w metrach'])
})
test('3 × 1000 m z dwiema minutowymi przerwami: 120 s to czas przerw, nie czas treningu',()=>{
  const odcinki=[{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:0,postojSek:60,tempo:null}]
  // Wspólny silnik One sumuje to, co zadano w sekundach, i oddaje 120. To suma przerw.
  assert.equal(rozpisz(odcinki).sekundy,120)
  const c=czasyPlanu(odcinki)
  assert.deepEqual([c.odcinki.metry,c.odcinki.sekundy,c.przerwy.ile,c.przerwy.sekundy,c.calosc.sekundy,c.calosc.zakres],[3000,null,2,120,null,null])
  assert.match(c.calosc.powod,/nie da się podać/)
  const j=rozliczJednostke({id:'i',data:'2026-12-01',typ:'Interwały',odcinki,cel:{metry:3000,sekundy:120},stan:'wykonany',wykonanie:{metry:3000,sekundy:840}})
  assert.deepEqual([j.czas.plan.calosc.sekundy,j.czas.plan.przerwy.sekundy,j.czas.wykonano.calkowity,j.czas.procentCalosci],[null,120,840,null])
  // Z zadanym tempem 3:50–4:00/km czas całości jest przedziałem: 690–720 s odcinków plus 120 s przerw.
  const t=czasyPlanu([{...odcinki[0],tempo:230,tempoDo:240}])
  assert.deepEqual([t.odcinki.zTempa,t.calosc.zakres,t.calosc.sekundy],[{od:690,do:720},{od:810,do:840},null])
  // Odcinki na czas: 3 × 3 min i 2 × 1 min przerwy to 540 s odcinków, 120 s przerw i 660 s całości.
  const s=czasyPlanu([{rodzaj:'Interwał',sekundy:180,powtorzenia:3,przerwa:0,postojSek:60,tempo:null}])
  assert.deepEqual([s.odcinki.sekundy,s.przerwy.sekundy,s.calosc.sekundy],[540,120,660])
  // Przerwa w metrach truchtu: czasu przerw nie ma.
  const m=czasyPlanu([{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:200,tempo:240}])
  assert.deepEqual([m.przerwy.sekundy,m.przerwy.metry,m.calosc.sekundy,m.calosc.zakres],[null,400,null,null])
  assert.equal(czasyPlanu(undefined),null)
})
test('analiza interwałów oddaje osobno czas odcinków, przerw i całego treningu',()=>{
  const odc=[{rodzaj:'rozgrzewka',metry:2000,czas:720},{rodzaj:'praca',metry:1000,czas:236},{rodzaj:'przerwa',metry:150,czas:60},{rodzaj:'praca',metry:1000,czas:238},{rodzaj:'przerwa',metry:150,czas:60},{rodzaj:'praca',metry:1000,czas:240},{rodzaj:'schlodzenie',metry:1500,czas:600}]
  const a=analizaTreningu({id:'t',dzien:'2026-12-19',plan:{powtorzen:3,metry:1000,tempo:{od:230,do:240},przerwa:60},odcinki:odc})
  assert.deepEqual([a.czasy.odcinki.wartosc,a.czasy.przerwy.wartosc,a.czasy.calosc.wartosc],[714,120,2154])
  assert.deepEqual([a.czasy.plan.odcinki,a.czasy.plan.przerwy,a.czasy.plan.calosc],[null,120,null])
  assert.equal(a.odpoczynek.czas.wartosc,60)
  // Czas zapisu, gdy jest, wygrywa z sumą odcinków: zegarek mógł stać między nimi.
  assert.equal(analizaTreningu({id:'t',dzien:'2026-12-19',czas:2300,odcinki:odc}).czasy.calosc.wartosc,2300)
})
test('kontrakt obliczeń opisuje każdy fakt, który dostaje Wiesław',()=>{
  const bez=new Set
  for(const k of ZAWODNICY){const d=daneDlaWieslawa(zawodnik(k));for(const q of Object.values(d.pytania))for(const f of q.fakty)if(!obliczenie(f))bez.add(f.nazwa)}
  assert.deepEqual([...bez],[])
  const k=kontraktObliczen()
  assert.equal(k.obliczenia.length,OBLICZENIA.length)
  for(const o of k.obliczenia)assert.ok(o.id&&o.wzor&&o.jednostka&&o.zaokraglenie&&o.odmowa!==undefined&&o.wzorzecNazwy,o.id)
  assert.equal(new Set(k.obliczenia.map(o=>o.id)).size,k.obliczenia.length)
  assert.equal(obliczenie({nazwa:'realizacja dystansu: bieżący tydzień'}).id,'realizacja-dystansu')
  assert.equal(obliczenie({nazwa:'czas przerw'}).id,'interwaly-czasy')
})
test('pytanie o plan ma dwa fakty na okres, a podsumowanie niesie rozliczenie',()=>{
  const z=zawodnik('marek'),q=daneDlaWieslawa(z).pytania.realizacjaPlanu
  assert.deepEqual(q.fakty.map(f=>f.nazwa.split(':')[0]),['realizacja jednostek','realizacja dystansu','realizacja jednostek','realizacja dystansu','realizacja jednostek','realizacja dystansu'])
  const p=podsumowanie(aktywne(z.zapisy).wpisy,'2026-11-23','2026-12-20',{jednostki:z.jednostki}),R=p.plan.rozliczenie
  assert.equal(R.jednostki.realizacja.wartosc,Math.round(1000*R.jednostki.wykonane/R.jednostki.minelo)/10)
  assert.equal(R.dystans.realizacja.wartosc,Math.round(1000*R.dystans.wykonano/R.dystans.plan)/10)
  assert.ok(R.jednostki.realizacja.wartosc!==R.dystans.realizacja.wartosc)
  const piotr=daneDlaWieslawa(zawodnik('piotr')).pytania.realizacjaPlanu
  assert.equal(piotr.stan,'brak danych')
})
test('kontrakt realizacji: 5 km z 8 km to wykonana jednostka i 62,5% dystansu, a przykład w repozytorium jest tym, co oddaje moduł',async()=>{
  const {przyklad}=await import('./przyklady/generuj-realizacje.mjs'),{readFileSync}=await import('node:fs'),p=przyklad()
  assert.deepEqual(JSON.parse(readFileSync(new URL('./przyklady/realizacja-5-z-8.json',import.meta.url),'utf8')),p)
  // 5000 ÷ 8000 = 62,5%. Tydzień: wykonane 2 z 2 minionych (100%), dystans 15 000 ÷ 18 000 = 83,3%. Trzecia jednostka jest przed nami i nie wchodzi do żadnej sumy.
  assert.deepEqual([p.jednostka.stan,p.jednostka.dystans],['wykonany',{plan:8000,wykonano:5000,procent:62.5}])
  const t=p.tydzien
  assert.deepEqual([t.jednostki.wykonane,t.jednostki.minelo,t.jednostki.realizacja.wartosc,t.jednostki.wTymNiepelnyDystans,t.jednostki.przedNami,t.dystans.wykonano,t.dystans.plan,t.dystans.realizacja.wartosc],[2,2,100,1,1,15000,18000,83.3])
})
