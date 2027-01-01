// F16, F20 i F16-PLAN: ten sam sprzeczny plik FIT (licznik 10 km, ślad 6,7 km) na sześciu drogach. Prawdziwe One po HTTP, bez podmiany modułów.
// Uruchomienie: TZ=Europe/Warsaw ONE=<katalog one> node --test odbior/sprzeczny-slad.test.mjs   Wynik opisowy: RAPORT=<plik.json>
// Próba opisuje stan, a nie ocenia go: sprawdza tylko to, że plik jest sprzeczny i że każda droga doszła do dziennika.
import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,mkdirSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
const ONE=process.env.ONE??fileURLToPath(new URL('../../',import.meta.url)),z=n=>import(pathToFileURL(join(ONE,n)).href)
const [{swiat},{swiatPrzebiegu,doFit,doTcx},L,{katalogProby}]=await Promise.all(['convergence/swiat-fit.mjs','swiat-przebieg.mjs','lapy.mjs','convergence/katalog-proby.mjs'].map(z))
export const START=Date.parse('2026-12-23T08:00:00Z'),DZIEN='2026-12-23',E89=Date.UTC(1989,11,31)
// 3600 s po 2,778 m/s licznika. Ślad idzie z prędkością v*udzial, więc przy 2/3 pokazuje 6,7 km zamiast 10.
export function bieg({udzial=2/3,utc=START,metry=10000,czas=3600,luka=0}={}){
  const p=swiatPrzebiegu([{s:czas,v:metry/czas*udzial}],{utc,szum:0,tetno:false}),n=p.probki.length-1
  p.probki.forEach((x,i)=>{x.d=Math.round(metry*100*i/n)/100})
  if(luka)p.probki=p.probki.filter(x=>x.t<600||x.t>600+luka)
  return p
}
const czytaj=b=>{const slad={},lapy=L.czytajFit(b,slad);return {lapy,slad,hash:createHash('sha256').update(b).digest('hex')}}
const nowy=async(t,opcje={})=>{
  const ulica={org:'bm',id:'ulica-f16',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',ulica,wieslaw:false,...opcje}}),{ok}=x.s,a=()=>x.wejdz('ania')
  await x.s.her(await a(),{typ:'profil',nazwa:'Biegaczka',widok:'publiczny',klucz:'prof'});await ok('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true},await a())
  const wersja=async()=>(await ok('porownaj',{},await a())).wersja
  return {x,ok,a,wersja,
    async dodaj(b,o={}){const {lapy,slad}=czytaj(b);return x.s.post('zapiszGpx',{lapy:L.bezPomiarow(lapy),wersja:await wersja(),zrodlo:'fit',potwierdzam:true,...(slad.jakosc?.slad?{slad:true}:{}),...o},await a())},
    async popraw(metry,w){return x.s.post('koryguj',{operacja:'dystans',dostawca:w.dostawca,id:w.id,wersja:await wersja(),metry},await a())},
    async wpisy(){return (await ok('treningi',{},await a())).wpisy},
    async skutki(){
      const s=await a(),an=await ok('analiza',{},s),h=await x.s.her(s,{typ:'sport'}),w=(await ok('treningi',{},s)).wpisy,tr=await x.wejdz('piotr','trener'),rap=await ok('raportOkresu',{cel:'ania',rodzaj:'tydzien',dzien:DZIEN},tr),at=await ok('analiza',{cel:'ania'},tr),por=await ok('porownajOsoby',{osoby:['ania','ela']},tr)
      const r=an.rekordy.find(r=>r.dystans==='10 km')?.wyniki[0],rt=at.rekordy.find(r=>r.dystans==='10 km')?.wyniki[0]
      return {wpisow:w.length,metry:w.map(q=>q.metry),flaga:w.map(q=>!!q.doWyjasnienia),
        rekord:r?{czas:r.czas,zrodlo:r.skad}:null,prognoz:an.prognozy?.length??(an.prognozy?Object.values(an.prognozy).flat().filter(Boolean).length:0),tydzien:an.tygodnie.at(-1).metry,
        akcja:(await x.s.her(s,{typ:'akcje'})).wklad?.metry??null,odznaka10km:h.historia.some(o=>o.id==='dwucyfrowy'&&o.stan==='ważna'),odznak:h.historia.filter(o=>o.stan==='ważna').length,
        tempoTydzien:rap.okres.tempo??null,raportKm:rap.okres.obciazenie!==undefined?rap.okres.najdluzszy:null,flagaUTrenera:JSON.stringify(rap).includes('doWyjasnienia')||JSON.stringify(at).includes('doWyjasnienia'),rekordUTrenera:rt?.czas??null,
        porownanieRekord:por.strony[0].rekordy['10 km']?.czas??null,porownanieKm:por.strony[0].okresy[0].metry}
    }}
}
const zapis=(droga,w)=>{if(process.env.RAPORT)appendFileSync(process.env.RAPORT,JSON.stringify({droga,...w})+'\n');else console.log(droga,JSON.stringify(w))}
const PLIK=doFit(bieg()),ZGODNY=doFit(bieg({udzial:1}))
test('plik próby jest sprzeczny, a kontrolny nie',()=>{
  assert.ok(czytaj(PLIK).slad.jakosc?.slad);assert.equal(czytaj(ZGODNY).slad.jakosc,undefined)
  assert.equal(L.podsumujFit(L.bezPomiarow(czytaj(PLIK).lapy)).metry,10000)
})
test('0 kontrola: plik zgodny',async t=>{const q=await nowy(t);assert.equal((await q.dodaj(ZGODNY)).s,200);zapis('0 kontrola',await q.skutki())})
test('1 prosto do dziennika, 3 ponowny import, 4 poprawki',async t=>{
  const q=await nowy(t);assert.equal((await q.dodaj(PLIK)).s,200);zapis('1 dziennik',await q.skutki())
  const r=await q.dodaj(PLIK);zapis('3 ponowny import',{odp:r.j,...await q.skutki()})
  const [w]=await q.wpisy(),ta=await q.popraw(10000,w);zapis('4a poprawka na tę samą liczbę',{status:ta.s,...await q.skutki()})
  await q.popraw(10001,w);zapis('4b poprawka o 1 m',await q.skutki());await q.popraw(6700,w);zapis('4c poprawka na 6,7 km',await q.skutki())
})
test('2 do planu',async t=>{
  const q=await nowy(t),{ok}=q,odcinki=[{rodzaj:'Bieg',metry:10000,powtorzenia:1,tempo:null,przerwa:0}]
  await ok('zlecBieg',{cel:'ania',data:DZIEN,typ:'Spokojny bieg',metry:10000,odcinki,id:null,wersja:0},await q.x.wejdz('piotr','trener'))
  const {lapy,hash}=czytaj(PLIK);lapy.at(-1)[8]=7 // wyzwalacz „koniec sesji”, jak w pliku z zegarka
  const zlec={plan:1,nr:0,lapy,mapa:L.proponuj(lapy,L.kroki(odcinki)),hash},zFlaga=await q.x.s.post('importFit',{...zlec,slad:true},await q.a())
  await ok('importFit',zlec,await q.a())
  const w=(await ok('rejestrFit',{},await q.a())).wpisy[0];await q.x.s.her(await q.a(),{typ:'zatwierdzImport',id:w.id,plan:w.plan,wersja:w.wersja,klucz:'k1'})
  zapis('2 plan',{portPrzyjmujeZnak:zFlaga.s,...await q.skutki()})
})
test('3b plik dodany przed wydaniem ze znakiem, potem ponownie',async t=>{
  const q=await nowy(t),{lapy}=czytaj(PLIK);await q.ok('zapiszGpx',{lapy:L.bezPomiarow(lapy),wersja:await q.wersja(),zrodlo:'fit',potwierdzam:true},await q.a())
  const r=await q.dodaj(PLIK);zapis('3b dawny wpis, ponowny import',{odp:r.j,...await q.skutki()})
})
test('5 scalenie z zegarkiem',async t=>{
  for(const [nazwa,metry,czas,ruch] of [['5a pierwszy wpis ma inne liczby',9950,3590],['5b pierwszy wpis ma te same liczby',10000,3600],['5c pierwszy wpis ma te same liczby i ten sam czas ruchu',10000,3600,3600]]){
    const q=await nowy(t)
    await q.ok('zapiszReczny',{utc:START,metry,czas,...(ruch?{ruch}:{}),wersja:await q.wersja(),potwierdzam:true},await q.a())
    const pyta=await q.dodaj(PLIK);zapis(nazwa+', „już jest”',{status:pyta.s,wybor:pyta.j?.kolizje?.[0]??null,...await q.skutki()})
    const r=await q.dodaj(PLIK,{zamiast:true});zapis(nazwa+', „weź z pliku”',{odp:r.j,...await q.skutki()});t.mock.timers.reset()
  }
})
test('6 kopia i odtworzenie',async t=>{
  const k=katalogProby('f16-'),dane=join(k,'dane'),obraz=join(k,'obraz');mkdirSync(dane)
  const q=await nowy(t,{katalogProby:dane}),{x}=q,{s}=x
  const obrot=async f=>{await s.stop();f();x.g=await s.start(x.zasiej)}
  await obrot(()=>cpSync(dane,obraz,{recursive:true}))
  assert.equal((await q.dodaj(PLIK)).s,200);const przed=await q.skutki()
  await obrot(()=>{rmSync(dane,{recursive:true});cpSync(obraz,dane,{recursive:true})})
  zapis('6a bieg po kopii, oddał świadek',await q.skutki());assert.deepEqual((await q.skutki()).flaga,przed.flaga)
  await obrot(()=>{rmSync(obraz,{recursive:true});cpSync(dane,obraz,{recursive:true})});await obrot(()=>{rmSync(dane,{recursive:true});cpSync(obraz,dane,{recursive:true})})
  zapis('6b bieg w kopii',await q.skutki())
})
test('7 luka w zapisie i TCX',async t=>{
  const q=await nowy(t),l=doFit(bieg({luka:40})),{slad}=czytaj(l);assert.equal((await q.dodaj(l)).s,200);zapis('7a sprzeczny plik z luką 40 s',{zdanie:L.zdaniaJakosci(slad.jakosc),...await q.skutki()})
})
