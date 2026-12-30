// Próby warstwy „Moja historia biegania”: karty, dane, momenty, prezentacje, Replay i prywatność. Dane wyłącznie zmyślone.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as silnik from '../../native-run/wzorzec/silnik.mjs'
import {los} from '../swiat-przebieg.mjs'
import {analiza} from '../mapy/analiza.mjs'
import {scena,klatka,prezentacja} from '../mapy/kontrakty.mjs'
import {nowaStrefa,ukryj} from '../mapy/prywatnosc.mjs'
import {zbuduj as scenariusz} from '../mapy/scenariusze.mjs'
import {merkator} from '../mapy/geometria.mjs'
import {FORMATY,MOTYWY,AKCENTY,KROJE,RODZAJE,POLA,modelKarty,dostepnePola,domyslnePola,zegar} from './karty.mjs'
import {zTreningu,okres,tygodnie,OKRES} from './dane.mjs'
import {momenty} from './momenty.mjs'
import {PREZENTACJE,zbuduj} from './prezentacje.mjs'
import {kawalki,odtwarzacz,PREDKOSCI} from './replay.mjs'
import {ramkaTrasy,kameraKarty} from './karta-mapa.mjs'
import * as probne from './dane-probne.mjs'

const tu=new URL('.',import.meta.url)
const trening=id=>{const p=scenariusz(id,{silnik}).przebieg,s=p.probki.find(x=>x.lat!==undefined),strefy=s?[nowaStrefa({lat:s.lat,lon:s.lon,promien:300},los(5))]:[];return {p,strefy,a:analiza(p,{tetno:{maks:186}})}}
const bieg=trening('spokojny-10km'),dBieg=zTreningu(bieg.p,bieg.a,{strefy:bieg.strefy})
const dane=r=>r==='tydzien'?{okres:probne.tydzienProbny()}:r==='miesiac'?{okres:probne.miesiacProbny()}:r==='wyzwanie'?{wyzwanie:probne.WYZWANIE}:r==='fabianka'?{fabianka:probne.FABIANKA}:r==='zawody'?{...dBieg,zawody:probne.ZAWODY}:r==='pierwszy'?{...dBieg,pierwszy:{co:'trening'}}:r==='interwaly'?(t=>zTreningu(t.p,t.a,{strefy:t.strefy}))(trening('6x800')):dBieg
const jasnosc=h=>{const k=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*k[0]+.7152*k[1]+.0722*k[2]}
const kontrast=(a,b)=>{const [x,y]=[jasnosc(a),jasnosc(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}

test('każdy rodzaj karty powstaje w każdym formacie i mieści się w karcie',()=>{
  assert.deepEqual(Object.keys(FORMATY),['1:1','4:5','9:16','poziomy'])
  assert.equal(Object.keys(RODZAJE).length,10)
  for(const r of Object.keys(RODZAJE))for(const f of Object.keys(FORMATY))for(const uklad of ['gora','dol']){
    const m=modelKarty({rodzaj:r,dane:dane(r),format:f,uklad,opis:'Własny opis karty.'})
    assert.equal(m.stan,'gotowa',r+' '+f)
    assert.deepEqual([m.w,m.h],FORMATY[f].slice(0,2))
    for(const e of m.elementy.filter(e=>e.w!==undefined&&e.typ!=='tlo')){
      assert.ok(e.x>=0&&e.x+e.w<=m.w+1,r+' '+f+' '+e.typ+' '+(e.rola??'')+' wychodzi w poziomie')
      if(e.h!==undefined)assert.ok(e.y>=0&&e.y+e.h<=m.h+1,r+' '+f+' '+e.typ+' wychodzi w pionie')
    }
    const obraz=m.elementy.find(e=>['trasa','slupki','pasek'].includes(e.typ)),hero=m.elementy.find(e=>e.rola==='hero')
    if(obraz&&obraz.h!==undefined&&f!=='poziomy')assert.ok(obraz.y>=hero.y+hero.rozmiar*.4||obraz.y+obraz.h<=hero.y-hero.rozmiar*.4,r+' '+f+' '+uklad+': obraz zachodzi na wielką liczbę')
    assert.ok(m.alt.length>8)
  }
})
test('karta bez potrzebnych danych nie powstaje i mówi dlaczego, a brak pomiaru nie staje się zerem',()=>{
  assert.equal(modelKarty({rodzaj:'interwaly',dane:dBieg}).stan,'brak danych')
  assert.equal(modelKarty({rodzaj:'mapa',dane:{...dBieg,ksztalt:null}}).stan,'brak danych')
  const bez=trening('bez-gps'),d=zTreningu(bez.p,bez.a)
  assert.equal(d.ksztalt,null)
  const m=modelKarty({rodzaj:'minimal',dane:d,pola:['czas','tempo','podejscia','tetno']})
  assert.equal(m.stan,'gotowa')
  assert.ok(!m.pola.includes('podejscia')&&!m.pola.includes('tetno'))
  assert.ok(!m.elementy.some(e=>e.typ==='liczba'&&/^0([,.]0+)?$/.test(e.tekst)))
})
test('tętno trafia na kartę tylko na wyraźne życzenie właściciela',()=>{
  assert.ok(!('tetnoSrednie' in dBieg.liczby))
  assert.ok(!dostepnePola('mapa',dBieg).includes('tetno'))
  const d=zTreningu(bieg.p,bieg.a,{strefy:bieg.strefy,zTetnem:true})
  assert.ok(dostepnePola('mapa',d).includes('tetno'))
  assert.ok(!domyslnePola('mapa',d).includes('tetno'))
  assert.ok(modelKarty({rodzaj:'mapa',dane:d,pola:['tetno']}).alt.includes('tętno'))
  assert.ok(POLA.tetno.wrazliwe)
})
test('karta nie niesie miejsca: żadnych współrzędnych, godziny startu ani nazwy pliku',()=>{
  for(const r of Object.keys(RODZAJE)){
    const tekst=JSON.stringify(modelKarty({rodzaj:r,dane:dane(r),format:'4:5'}))
    assert.doesNotMatch(tekst,/"lat"|"lon"|5[01]\.\d{3,}|1[67]\.\d{3,}/,r)
    assert.doesNotMatch(tekst,/T\d\d:\d\d|\d\d:\d\d:\d\d\.\d/,r)
  }
  assert.equal(dBieg.dzien,'2026-10-03')
})
test('kształt trasy na karcie omija okolice domu przy każdym przejściu i przy pętlach',()=>{
  for(const id of ['spokojny-10km','stadion-400','nawroty-petle','maraton']){
    const t=trening(id),d=zTreningu(t.p,t.a,{strefy:t.strefy}),r=ramkaTrasy(t.p,{strefy:t.strefy})
    if(!d.ksztalt){assert.equal(r,null,id);continue}
    // Odtwarzamy położenie każdego punktu kształtu z ramki i sprawdzamy odległość od domu.
    const dom=merkator(t.strefy[0].lat,t.strefy[0].lon),mNaJedn=40075016.686*Math.cos(t.strefy[0].lat*Math.PI/180)
    for(const o of d.ksztalt.odcinki)for(const [x,y] of o){
      const mx=r.sx+(x/d.ksztalt.rozmiar-.5)*r.bok,my=r.sy+(y/d.ksztalt.rozmiar-.5)*r.bok
      assert.ok(Math.hypot(mx-dom[0],my-dom[1])*mNaJedn>=t.strefy[0].promien-25,id+': punkt kształtu w strefie domu')
    }
  }
  const st=trening('stadion-400'),ds=zTreningu(st.p,st.a,{strefy:st.strefy})
  assert.ok(ds.ksztalt===null||ds.ksztalt.odcinki.length>=1)
})
test('motywy i akcenty trzymają kontrast, wysoki kontrast co najmniej 7:1',()=>{
  assert.deepEqual(Object.keys(MOTYWY),['ciemny','jasny','kontrast'])
  for(const [m,M] of Object.entries(MOTYWY)){
    const prog=m==='kontrast'?7:4.5
    assert.ok(kontrast(M.tusz,M.tlo)>=prog&&kontrast(M.cichy,M.tlo)>=prog,m)
    for(const [a,A] of Object.entries(AKCENTY))assert.ok(kontrast(A[m],M.tlo)>=prog,m+' '+a+' '+kontrast(A[m],M.tlo).toFixed(2))
  }
  assert.ok(Object.keys(KROJE).length>=2)
})
test('wybór pól, własny opis i personalizacja zmieniają kartę, a nadmiar jest ucinany',()=>{
  const d=zTreningu(bieg.p,bieg.a,{strefy:bieg.strefy})
  assert.deepEqual(modelKarty({rodzaj:'mapa',dane:d,pola:['tempo']}).pola,['tempo'])
  assert.equal(modelKarty({rodzaj:'mapa',dane:d,format:'poziomy',pola:['czas','tempo','podejscia','kadencja']}).pola.length,3)
  const o=modelKarty({rodzaj:'minimal',dane:d,opis:'x'.repeat(400)}).elementy.find(e=>e.rola==='opis')
  assert.equal(o.tekst.length,140)
  const a=modelKarty({rodzaj:'mapa',dane:d,motyw:'jasny',akcent:'turkus',kroj:'prosty'}),b=modelKarty({rodzaj:'mapa',dane:d})
  assert.notEqual(a.elementy[0].kolor,b.elementy[0].kolor)
  assert.notEqual(a.elementy.find(e=>e.rola==='hero').rodzina,b.elementy.find(e=>e.rola==='hero').rodzina)
  assert.throws(()=>modelKarty({rodzaj:'nieznana',dane:d}))
  // Podkład mapy tylko wtedy, gdy ktoś go świadomie włączył.
  assert.ok(!b.elementy.some(e=>e.typ==='mapa')&&!b.podklad)
  const zMapa=modelKarty({rodzaj:'mapa',dane:d,podklad:true})
  assert.ok(zMapa.podklad&&zMapa.elementy.some(e=>e.rola==='podpis mapy'&&/OpenStreetMap/.test(e.tekst)))
  const k=kameraKarty(zMapa,ramkaTrasy(bieg.p,{strefy:bieg.strefy}))
  assert.ok(k.zoom>10&&k.zoom<18&&Math.abs(k.srodek.lat-51.1)<.1)
})
test('karta interwałów nie udaje różnic między równymi powtórzeniami',()=>{
  const m=modelKarty({rodzaj:'interwaly',dane:dane('interwaly')}),s=m.elementy.find(e=>e.typ==='slupki')
  assert.equal(s.wartosci.length,6)
  if(new Set(s.etykiety).size===1)assert.deepEqual(s.wyroznione,[])
  const rozne=modelKarty({rodzaj:'interwaly',dane:{interwaly:{powtorzenia:[1,2,3].map(nr=>({nr,metry:400,czas:90-nr*2,tempo:(90-nr*2)*2.5}))}}}).elementy.find(e=>e.typ==='slupki')
  assert.deepEqual(rozne.wyroznione,[2])
})
test('okres sumuje dni bez dopisywania brakujących i dzieli je na tygodnie',()=>{
  const o=okres([{data:'2026-09-29',metry:5000,sekundy:1700},{data:'2026-09-28',metry:0},{data:'2026-10-05',metry:8000,sekundy:2800}])
  assert.equal(o.wersja,OKRES)
  assert.deepEqual([o.od,o.do,o.metry,o.sekundy,o.treningow,o.podejscia],['2026-09-28','2026-10-05',13000,4500,2,null])
  assert.deepEqual(tygodnie(o.dni).map(w=>[w.od,w.metry]),[['2026-09-28',5000],['2026-10-05',8000]])
  assert.equal(probne.tydzienProbny().dni.length,7)
})
test('momenty wybierają z gotowej analizy i tłumaczą braki',()=>{
  const m=momenty(bieg.a)
  assert.ok(m.momenty.some(x=>x.id==='najszybszy-km'))
  for(const x of m.momenty)assert.ok(x.od>=0&&x.do<=bieg.p.czas+1&&x.do>x.od,x.id)
  const gps=momenty(trening('utrata-gps').a)
  assert.ok(gps.momenty.find(x=>x.id==='luka')?.ostrzezenie)
  assert.ok(momenty(trening('postoje').a).momenty.some(x=>x.id==='postoj'))
  assert.ok(momenty(trening('gorska').a).momenty.some(x=>x.id==='podbieg'))
  assert.ok(momenty(trening('6x800').a).momenty.some(x=>x.id==='powtorzenie'))
  const bez=momenty(trening('bez-gps').a)
  assert.ok(bez.brak.some(x=>/GPS/.test(x)))
  assert.ok(momenty(trening('nawroty-petle').a).brak.some(x=>/tętna/i.test(x)))
})
test('sześć prezentacji ma po 3–6 ekranów z liczbami i miejscem na komentarz',()=>{
  const wej={tydzien:{okres:probne.tydzienProbny()},dni30:{okres:probne.dni30Probne()},zawody:{okres:probne.przygotowaniaProbne(),start:probne.START},forma:{okres:probne.przygotowaniaProbne(),sprawdziany:probne.SPRAWDZIANY},bieg:{bieg:prezentacja(bieg.a)},sezon:{okres:probne.sezonProbny(),rekordy:probne.REKORDY}}
  assert.deepEqual(Object.keys(PREZENTACJE),Object.keys(wej))
  for(const [k,d] of Object.entries(wej)){
    const p=zbuduj(k,d,{komentarze:{suma:'  Dobry tydzień.  ',podsumowanie:'Równo.'}})
    assert.equal(p.stan,'gotowa',k)
    assert.ok(p.ekrany.length>=3&&p.ekrany.length<=6,k+' '+p.ekrany.length)
    for(const e of p.ekrany){
      assert.ok(e.liczby.length>=1&&e.liczby.every(l=>l.wartosc!==''&&!/NaN|undefined|Infinity/.test(l.wartosc+l.jednostka)),k+' '+e.id)
      assert.ok('komentarz' in e)
      if(e.wykres)assert.equal(e.wykres.serie[0].wartosci.length,e.wykres.x.length,k+' '+e.id)
    }
  }
  assert.equal(zbuduj('tydzien',wej.tydzien,{komentarze:{suma:'  Dobry tydzień.  '}}).ekrany[0].komentarz,'Dobry tydzień.')
  assert.equal(zbuduj('tydzien',wej.tydzien).ekrany[0].komentarz,null)
})
test('prezentacja z za małą ilością danych mówi to wprost i nie dopycha pustymi ekranami',()=>{
  const p=zbuduj('zawody',{okres:probne.przygotowaniaProbne()})
  assert.equal(p.stan,'za mało danych')
  assert.match(p.powod,/start/)
  const bez=trening('bez-gps'),b=zbuduj('bieg',{bieg:prezentacja(bez.a)})
  assert.ok(!b.ekrany.some(e=>e.id==='teren'))
  assert.throws(()=>zbuduj('nieznana',{}))
})
test('prezentacje i karty nie zawierają modelu językowego, głosu ani połączeń',()=>{
  for(const n of readdirSync(tu).filter(n=>n.endsWith('.mjs')&&!n.endsWith('.test.mjs'))){
    const t=readFileSync(new URL(n,tu),'utf8')
    assert.doesNotMatch(t,/speechSynthesis|SpeechSynthesisUtterance|anthropic|openai|XMLHttpRequest|WebSocket|sendBeacon/i,n)
    if(n!=='karta-mapa.mjs')assert.doesNotMatch(t,/\bfetch\(/,n)
    assert.doesNotMatch(t,/https?:\/\//,n)
    assert.doesNotMatch(t,/innerHTML|insertAdjacentHTML|document\.write/,n)
  }
  // Udostępnianie i pobieranie plików stoją wyłącznie za przyciskiem podglądu.
  assert.doesNotMatch(readFileSync(new URL('karty.mjs',tu),'utf8'),/\.click\(\)|download=/)
})
test('Replay: luki GPS i strefy prywatne przerywają tor, a znacznik w nich znika',()=>{
  const t=trening('utrata-gps'),s=scena(t.p,t.a,{dla:'wlasciciel',klatek:1200}),K=kawalki(s),luki=s.zdarzenia.filter(z=>z.rodzaj==='luka')
  assert.ok(luki.length>=2&&K.length>=luki.length)
  for(const q of K)for(let i=1;i<q.length;i++)for(const z of luki)assert.ok(!(s.tor.t[q[i-1]]<z.do&&s.tor.t[q[i]]>z.t&&s.tor.t[q[i]]-s.tor.t[q[i-1]]>(z.do-z.t)*.5),'odcinek przeskakuje lukę')
  const srodek=(luki[0].t+luki[0].do)/2,f=klatka(s,srodek)
  assert.equal(f.x,null);assert.ok(f.d>0)
  // Widok dla innych: żadna klatka toru nie leży w strefie domu, także na pętlach stadionu.
  for(const id of ['spokojny-10km','nawroty-petle','stadion-400']){
    const w=trening(id),u=ukryj(w.p,w.strefy),si=scena(w.p,analiza(u),{dla:'inni',strefy:w.strefy}),wl=scena(w.p,w.a,{dla:'wlasciciel',kotwica:true})
    assert.ok(!('kotwica' in si.uklad),id)
    const widac=si.tor.x.filter(v=>v!==null).length,calosc=wl.tor.x.filter(v=>v!==null).length
    // Stadion leży cały w strefie domu: wtedy nie zostaje żadne położenie.
    assert.ok(si.zdarzenia.some(z=>z.rodzaj==='ukryte')||widac===0,id)
    assert.ok(widac<calosc,id+': w widoku dla innych nic nie ubyło')
    for(const z of si.zdarzenia.filter(z=>z.rodzaj==='ukryte'))assert.equal(klatka(si,(z.t+z.do)/2).x,null,id)
    for(const q of kawalki(si))for(const z of si.zdarzenia.filter(z=>z.rodzaj==='ukryte'))assert.ok(!q.some(i=>si.tor.t[i]>z.t&&si.tor.t[i]<z.do),id)
  }
})
test('Replay: prędkość, pauza, przewijanie i koniec bez wyjścia poza trening',()=>{
  const s=scena(bieg.p,bieg.a,{dla:'wlasciciel'}),o=odtwarzacz(s,{predkosc:60})
  assert.deepEqual(PREDKOSCI,[10,30,60,120,300])
  assert.equal(o.krok(1000),0)
  o.graj();assert.equal(o.krok(1000),60)
  o.predkosc(300);assert.equal(o.krok(500),210)
  o.stoj();assert.equal(o.krok(5000),210)
  o.idz(1e9);assert.equal(o.stan().t,s.czas)
  o.graj();assert.equal(o.stan().t,0)
  o.idz(s.czas-1);o.krok(60000)
  assert.deepEqual([o.stan().t,o.stan().gra],[s.czas,false])
  const post=scena(trening('postoje').p,trening('postoje').a,{dla:'wlasciciel'}),z=post.zdarzenia.find(x=>x.rodzaj==='postoj')
  assert.ok(klatka(post,(z.t+z.do)/2).naPostoju)
})
test('warstwa nie rusza cudzych plików i ma tylko zmyślone dane',()=>{
  const html=readFileSync(new URL('demo/index.html',tu),'utf8')
  assert.match(html,/\/design3\/one\.css/)
  for(const n of ['karty.mjs','prezentacje.mjs','replay.mjs','momenty.mjs','dane.mjs','karta-mapa.mjs']){
    const im=[...readFileSync(new URL(n,tu),'utf8').matchAll(/from '([^']+)'/g)].map(m=>m[1])
    for(const i of im)assert.match(i,/^\.\/|^\.\.\/mapy\//,n+' importuje '+i)
  }
  assert.match(probne.ZAWODY.nazwa+probne.START.nazwa,/zmyślony/)
  assert.equal(zegar(3725),'1:02:05')
})
