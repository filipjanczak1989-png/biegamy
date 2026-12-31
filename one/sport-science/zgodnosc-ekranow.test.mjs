// Te same kilometry i rekordy na każdej powierzchni One i u Wiesława, także po korekcie, cofnięciu zgody, rozstaniu z trenerem i odejściu z klubu.
// Prawdziwy serwer One, dane zmyślone, bez modelu językowego. Moduły One z katalogu ONE (domyślnie ten sam).
process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const ONE=process.env.ONE?new URL('file://'+process.env.ONE+'/'):new URL('../',import.meta.url),z=n=>import(new URL(n,ONE).href)
const [{swiat},{dataLokalna}]=await Promise.all(['convergence/swiat-fit.mjs','dziennik.mjs'].map(z)),U=t=>Date.parse(t),W='Europe/Warsaw'
//                  start UTC            metry czas ruch strefa
const BIEGI=[['2026-12-30T16:00Z',7777,2500,2400,W],['2027-01-01T01:00Z',10000,3300,3200,'America/New_York'],['2027-01-04T16:00Z',12345,4001,null,W],['2027-01-05T16:00Z',21100,7000,6900,W]]
async function osoba(t,co=BIEGI){
  const x=await swiat(t,{teraz:U('2027-01-06T17:00Z')}),ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener'),{s}=x
  await s.ok('zapiszReczny',{utc:U('2026-12-22T10:00Z'),metry:5000,czas:1800,wersja:0,potwierdzam:true},ania)
  const db=new DatabaseSync(s.pliki.klub,{timeout:5000});try{const w=JSON.parse(db.prepare('SELECT zapis FROM przyjete_importy WHERE konto=?').get('ania').zapis)
    co.forEach(([utc,metry,czas,ruch,strefa],n)=>db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,?,?)').run('bm','ania','intervals','z'+n,1,JSON.stringify({...w,id:'z'+n,dostawca:'intervals',zrodlo:'sprzet',utc:U(utc),strefa,dzien:dataLokalna(U(utc),strefa),metry,czas,ruch})))}finally{db.close()}
  const pytaj=async(tekst,kto=ania,dod={})=>(await s.ok('czeslaw',{miejsce:'ogolne',tekst,...dod},kto)).tresc
  const popraw=async(id,operacja,dod={})=>s.ok('koryguj',{wersja:(await x.dziennik(ania)).wersja,dostawca:'intervals',id,operacja,...dod},ania)
  return {x,s,ania,piotr,pytaj,popraw}
}
const suma=(l,f)=>l.reduce((n,x)=>n+(f(x)??0),0),liczby=t=>[...t.matchAll(/(\d+(?:,\d+)?) km/g)].map(m=>+m[1].replace(',','.'))
// Wszystkie powierzchnie naraz. Zwraca liczby Wiesława, żeby porównać je po zmianie.
async function zgodne({x,s,ania,piotr,pytaj}){
  const l=(await x.dziennik(ania)).wpisy,wTyg=w=>w.dzien>='2027-01-04'&&w.dzien<='2027-01-10',r=n=>w=>w.dzien.startsWith(n),tyg=l.filter(wTyg),M=suma(tyg,w=>w.metry),C=suma(tyg,w=>w.czas)
  const [tr,ok,mi,ty,ro,st,an,cel,sport]=await Promise.all([s.ok('treningi',{},ania),s.ok('raportOkresu',{rodzaj:'tydzien',dzien:'2027-01-06'},ania),s.ok('raportOkresu',{rodzaj:'miesiac',dzien:'2027-01-06'},ania),s.ok('trendy',{skala:'tydzien'},ania),s.ok('trendy',{skala:'rok'},ania),s.ok('statystykiStartow',{},ania),s.ok('analiza',{},ania),s.ok('celTygodnia',{},ania),x.sport(ania)])
  const T=await s.ok('raportOkresu',{cel:'ania',rodzaj:'tydzien',dzien:'2027-01-06'},piotr),Z=(await s.ok('zestawienieZespolu',{od:'2027-01-04',do:'2027-01-10'},piotr)).osoby.find(o=>o.id==='ania')
  assert.deepEqual([tr.tydzien.grupy.bieg.metry,ok.okres.grupy.bieg.metry,ty.okresy.at(-1).bieg.metry,suma(cel.tygodnie[0].metry,m=>m),T.okres.grupy.bieg.metry,Z.bieg.metry,an.tygodnie.at(-1).metry,sport.celImportu.suma],Array(8).fill(M),'tydzień wszędzie taki sam')
  assert.deepEqual([tr.tydzien.grupy.bieg.czas,ok.okres.grupy.bieg.czas,T.okres.grupy.bieg.czas],[C,C,C],'czas całkowity')
  assert.equal(ty.okresy.at(-1).bieg.czas,suma(tyg,w=>w.ruch>0?w.ruch:w.czas),'trend liczy czas w ruchu, a bez pomiaru całkowity')
  const lata=n=>suma(l.filter(r(n)),w=>w.metry);assert.deepEqual(ro.okresy.map(o=>o.bieg.metry),[lata('2026'),lata('2027')]);assert.equal(st.bieganie.teraz.metry,lata('2027'));assert.equal(mi.okres.grupy.bieg.metry,lata('2027-01'))
  // Rekord jest jeden: strona startów, analiza zawodnika i analiza u trenera.
  const re=a=>a.rekordy.flatMap(q=>q.wyniki.slice(0,1).map(w=>[q.dystans,w.czas,w.dzien]));assert.deepEqual(re(an),re(await s.ok('analiza',{cel:'ania'},piotr)));assert.deepEqual(re(an),st.rekordy.map(q=>[q.dystans,q.czas,q.dzien]))
  const mowi={tydzien:await pytaj('Ile przebiegłem w tym tygodniu?'),rok:await pytaj('Ile przebiegłem w zeszłym roku?'),rekordy:await pytaj('Jakie mam rekordy?')}
  assert.ok(Math.abs(liczby(mowi.tydzien)[0]-M/1000)<=.0501,mowi.tydzien);assert.ok(Math.abs(liczby(mowi.rok)[0]-lata('2026')/1000)<=.0501,mowi.rok)
  for(const [d,c] of re(an)){const h=Math.floor(c/3600),m=Math.floor(c%3600/60),b=n=>String(n).padStart(2,'0');assert.ok(mowi.rekordy.includes(d+' '+(h?h+':'+b(m):m)+':'+b(c%60)),mowi.rekordy)}
  return {M,mowi}
}
test('kilometry, czas, lata i rekordy są takie same na każdym ekranie i u Wiesława, także po korekcie',async t=>{
  const o=await osoba(t),a=await zgodne(o);assert.equal(a.M,33445)
  await o.popraw('z3','dystans',{metry:20100});const b=await zgodne(o);assert.equal(b.M,32445);assert.notEqual(b.mowi.tydzien,a.mowi.tydzien,'po korekcie nowa liczba')
  assert.match(a.mowi.rekordy,/półmaraton/);assert.doesNotMatch(b.mowi.rekordy,/półmaraton/)
  await o.popraw('z3','wycofaj');assert.equal((await zgodne(o)).M,12345)
  await o.popraw('z3','przywroc');assert.equal((await zgodne(o)).M,32445)
})
test('w ciągu jednej rozmowy Wiesław nie powtarza starej liczby',async t=>{
  const o=await osoba(t),p='Jaki był mój ostatni bieg?',a=await o.pytaj(p);assert.match(a,/21,1 km/)
  await o.popraw('z3','dystans',{metry:18000});for(const q of [p,'a jakie miałem tempo?','ile to było kilometrów?']){const b=await o.pytaj(q);assert.doesNotMatch(b,/21,1/,q+' → '+b)}
})
test('brak pomiaru to nie zero',async t=>{
  const o=await osoba(t,[['2027-01-05T16:00Z',0,3600,null,W]]),r=await o.s.ok('raportOkresu',{rodzaj:'tydzien',dzien:'2027-01-06'},o.ania),b=r.okres.grupy.bieg
  assert.deepEqual([b.ile,b.metry,b.bezDystansu],[1,0,1]);assert.equal(r.poprzedni.grupy.bieg.ile,0);assert.equal(r.poprzedni.grupy.bieg.bezDystansu,0)
  const m=await o.pytaj('Jakie mam średnie tempo w tym tygodniu?');assert.doesNotMatch(m,/0:00\/km|NaN|Infinity/);const n=await o.pytaj('Ile przebiegłem w zeszłym tygodniu?');assert.doesNotMatch(n,/NaN|undefined|null/)
})
test('po zmianie zgód, trenera i klubu nikt nie czyta dawnych wyników',async t=>{
  // Zmiana zgody albo relacji unieważnia sesję (401). Po ponownym zalogowaniu serwer nadal nie oddaje dawnych liczb, więc odmowa nie zależy od samej sesji.
  const o=await osoba(t),{x,s}=o,STARE=/33,4|33445|półmaraton|1:56:40/,trener=()=>x.wejdz('piotr','trener'),q=(tekst,cel='ania')=>({miejsce:cel?'zawodnik':'ogolne',...(cel?{cel}:{}),tekst})
  const okres={rodzaj:'tydzien',dzien:'2027-01-06'},pyta=async sesja=>[await s.post('czeslaw',q('Jakie ma rekordy?'),sesja),await s.post('raportOkresu',{cel:'ania',...okres},sesja),await s.post('czeslaw',q('A ile przebiegła w tym tygodniu?'),sesja)]
  const przed=await pyta(o.piotr);assert.deepEqual(przed.map(r=>r.s),[200,200,200]);assert.match(JSON.stringify(przed[0]),STARE);assert.match(JSON.stringify(przed[1]),STARE)
  const niema=async(kto,co)=>{const r=await pyta(kto);assert.ok(r.every(a=>a.s!==401),co+': próba na ważnej sesji');assert.doesNotMatch(JSON.stringify(r),STARE,co)}
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']});assert.ok((await pyta(o.piotr)).every(r=>!STARE.test(JSON.stringify(r))));await niema(await trener(),'cofnięta zgoda')
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'});await niema(await trener(),'koniec relacji')
  const ania=await x.wejdz('ania');assert.equal((await s.ok('raportOkresu',okres,ania)).okres.grupy.bieg.metry,33445,'własny dziennik zostaje');assert.match((await s.ok('czeslaw',q('Jakie mam rekordy?',null),ania)).tresc,/półmaraton/)
  x.g.odbierzRole('ewa',{org:'bm',konto:'ania',rola:'zawodnik',powod:'odejscie'});for(const r of [await s.post('czeslaw',q('Jakie mam rekordy?',null),ania),await s.post('raportOkresu',okres,ania)]){assert.notEqual(r.s,200);assert.doesNotMatch(JSON.stringify(r),STARE)}
})
