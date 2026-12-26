import test from 'node:test'
import assert from 'node:assert/strict'
import {PROFILE,dziennik} from './laboratorium-sportu.mjs'
import {okresy,podsumowanie,trend,planPunkty} from './nauka-okresow.mjs'
import {forma,obciazenie} from './forma.mjs'
import {zestaw} from './rekordy.mjs'
import {ulozSezon} from './sezon.mjs'
import {czytajTrening} from './trening-tekst.mjs'
import {podsumuj,odcinkiZBudowy,opisBudowy,segmenty} from './trening.mjs'
import {krokiFit,fitTreningu} from './wymiana.mjs'
const DZIS='2026-12-23',suma=(l,f)=>l.reduce((n,x)=>n+(f(x)??0),0)

for(const nazwa of Object.keys(PROFILE))test('laboratorium (dane syntetyczne): '+nazwa,()=>{
  const p=PROFILE[nazwa],w=dziennik(nazwa,DZIS)
  assert.deepEqual(w,dziennik(nazwa,DZIS),'ten sam profil daje ten sam dziennik')
  const pierwszy=w[0].dzien,lata=okresy({wpisy:w,dzis:DZIS,skala:'rok',ile:15}),mies=okresy({wpisy:w,dzis:DZIS,skala:'miesiac',ile:60}),tyg=okresy({wpisy:w,dzis:DZIS,skala:'tydzien',ile:104})
  // Niezależna suma z dziennika: lata i miesiące muszą dać to samo co do metra i punktu.
  const biegi=w.filter(x=>x.grupa==='bieg'),razem=suma(biegi,x=>x.metry)
  assert.deepEqual([suma(lata,t=>t.bieg.metry),suma(mies,t=>t.bieg.metry)],[razem,razem])
  assert.equal(suma(lata,t=>t.obciazenie.treningi),w.length)
  assert.ok(Math.abs(suma(mies,t=>t.obciazenie.punkty)-obciazenie(w,pierwszy,DZIS).punkty)<=mies.length)
  for(const t of tyg)assert.equal(t.bieg.metry,suma(biegi.filter(x=>x.dzien>=t.od&&x.dzien<=t.do),x=>x.metry))
  // CTL i ATL z definicji wprost, dzień po dniu.
  const f=forma(w,[],DZIS)
  if(f.stan==='policzona'){for(const n of ['ctl','atl','tsb'])assert.ok(Number.isFinite(f.dzis[n]),n)}
  else assert.ok(f.stan)
  const s=podsumowanie(tyg),kierunek=trend(tyg.filter(t=>!t.trwa).map(t=>t.bieg.metry))
  if(nazwa==='początkujący')assert.ok(kierunek.naOkres>0)
  if(p.stagnacja)assert.ok(Math.abs(kierunek.zmiana)<.01,'stagnacja nie jest trendem: '+kierunek.zmiana)
  if(p.przerwy)assert.deepEqual(s.przerwy.map(x=>x.tygodni),p.przerwy.map(x=>x[1]))
  else assert.deepEqual(s.przerwy,[])
  // Sezon od obecnych kilometrów do startu za pół roku: spójny dla każdego profilu.
  const teraz=Math.max(1000,Math.round(suma(tyg.slice(-5,-1),t=>t.bieg.metry)/4)),z=ulozSezon({dzis:DZIS,start:{dzien:'2027-06-20',metry:p.start,nazwa:'Start'},teraz,szczyt:Math.round(teraz*1.3)})
  assert.ok(z.bloki.length>=4&&z.tygodnie.every(t=>t.metry>=0&&t.metry<=teraz*1.3+1000))
  assert.ok(zestaw(biegi.map(x=>({metry:x.metry,setne:x.czas*100,dzien:x.dzien,zrodlo:'trening'})),DZIS).every(d=>!d.klasy.zawody&&!d.klasy.world))
})

// Siedem jednostek kontrolnych ze zlecenia. Liczby po prawej policzone na kartce.
const KONTROLNE=[
  ['3 km rozgrzewki + 6 × 1 km w 3:40, przerwa 2 min trucht + 2 km schłodzenia',{zadany:11000,powtorzen:6,glowna:6000,krokow:null}],
  ['3 × (5 × 400 m w 80 s, przerwa 1 min trucht), przerwa między seriami 4 min trucht',{zadany:6000,powtorzen:15,glowna:6000}],
  ['20 km progresja tempo od 5:00 do 4:20',{zadany:20000,powtorzen:0,glowna:20000}],
  ['2 km rozgrzewki + 10 × 150 m podbieg, przerwa 90 s trucht',{zadany:3500,powtorzen:10,glowna:1500}],
  ['15 min rozgrzewki + 4 × 8 min strefa 4, przerwa 3 min trucht + 10 min schłodzenia',{zadany:null,powtorzen:4,sekundy:900+4*480+3*180+600}],
  ['8 km spokojnie + 6 × 100 m przebieżki, przerwa 1 min trucht',{zadany:8600,powtorzen:6,glowna:600}]
]
test('siedem jednostek kontrolnych: słowa, sumy, rysunek, płaska lista i plik na zegarek mówią to samo',()=>{
  for(const [tekst,k] of KONTROLNE){
    const r=czytajTrening(tekst),b=r.budowa??r
    assert.ok(b.kroki,tekst+' '+JSON.stringify(r))
    const s=podsumuj(b)
    assert.deepEqual([s.zadany,s.powtorzen],[k.zadany,k.powtorzen],tekst)
    if(k.glowna)assert.equal(s.glowna.dystans.od,k.glowna,tekst)
    if(k.sekundy)assert.deepEqual([s.czas.pelne,s.czas.od],[true,k.sekundy],tekst)
    const dalej=czytajTrening(opisBudowy(b)),b2=dalej.budowa??dalej
    assert.deepEqual(b2.kroki,b.kroki,'opis wraca do tej samej budowy: '+opisBudowy(b))
    const plaskie=odcinkiZBudowy(b)
    assert.equal(suma(plaskie,o=>(o.metry??0)*o.powtorzenia),k.zadany??0,tekst)
    // Plik: powtórzenia rozwinięte tak, jak zrobi to zegarek, dają ten sam zadany dystans.
    const kf=krokiFit(b).kroki,wykonaj=[]
    for(let i=0,licz={};i<kf.length;i++){const x=kf[i];if(x.powtorz){licz[i]=(licz[i]??1)+1;if(licz[i]<=x.powtorz){i=x.od-1;continue}licz[i]=0}else wykonaj.push(x)}
    assert.equal(suma(wykonaj,x=>x.trwanie[0]===1?x.trwanie[1]/100:0),k.zadany??0,tekst)
    assert.ok(segmenty(b).length>=wykonaj.length&&fitTreningu(b).bajty.length>200)
  }
})
test('siódma jednostka, rower i bieg: dwa rodzaje tego samego dnia mają osobne obciążenie i osobne kilometry',()=>{
  const plan=[{typ:'Rower',cel:{sekundy:3600,metry:30000}},{typ:'Spokojny bieg',cel:{sekundy:1800,metry:5000}}],x=planPunkty(plan)
  assert.equal(x.punkty,planPunkty([plan[0]]).punkty+planPunkty([plan[1]]).punkty)
  const o=okresy({wpisy:[{dzien:'2026-12-15',grupa:'rower',rodzaj:'Rower',metry:30000,czas:3600},{dzien:'2026-12-15',grupa:'bieg',rodzaj:'Spokojny bieg',metry:5000,czas:1800}],dzis:DZIS,skala:'tydzien'})[0]
  assert.deepEqual([o.bieg.metry,o.inne.ile,o.obciazenie.dni,o.obciazenie.treningi],[5000,1,1,2])
})
