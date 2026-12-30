// Egzamin 10: Voice Pack PL. Bank tekstów, wybór wariantów, priorytety, cisza, manifest i kontrakt lokalnej syntezy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bank,KATEGORIE,WERSJA_BANKU} from '../voicepack/bank.mjs'
import {dyrygent,ZDARZENIA_DYRYGENTA} from '../voicepack/wybor.mjs'
import {manifest} from '../voicepack/manifest.mjs'
import {odtwarzacz,atrapaSilnika,sprawdzSilnik,KONTRAKT_TTS} from '../voicepack/tts.mjs'
import {pamiecPodreczna} from '../ekonomia/cache.mjs'

const b=bank()
const WYMAGANE=['start','rozgrzewka','tempo-za-szybko','tempo-za-wolno','tempo-ok','interwaly','przerwy','kilometry','ostatnie-metry','marsz','motywacja','gps','pauza','zakonczenie','bezpieczenstwo']
test('bank ma co najmniej 300 tekstów w 15 wymaganych kategoriach, każda z zapasem wariantów',()=>{
  assert.ok(b.length>=300,String(b.length))
  assert.deepEqual(Object.keys(KATEGORIE).sort(),[...WYMAGANE].sort())
  for(const k of WYMAGANE)assert.ok(b.filter(w=>w.kat===k).length>=20,k)
})
test('identyfikatory i teksty są niepowtarzalne, krótkie, bez cyfr i bez znaków do czytania',()=>{
  assert.equal(new Set(b.map(w=>w.id)).size,b.length);assert.equal(new Set(b.map(w=>w.tekst)).size,b.length)
  for(const w of b){assert.ok(w.tekst.length<=140,w.id);assert.doesNotMatch(w.tekst,/\d|[/×]/,w.id);assert.match(w.id,/^[a-z-]+\.[a-z-]+\.\d\d$/)}
})
test('bank da się rozszerzać do tysiąca bez zmiany identyfikatorów: numeracja ma miejsce w każdej grupie',()=>{
  const grupy={}
  for(const w of b)grupy[w.kat+'.'+w.typ]=(grupy[w.kat+'.'+w.typ]??0)+1
  for(const [g,n] of Object.entries(grupy))assert.ok(n<99,g)
})
test('teksty o zbyt wolnym tempie nie każą przyspieszać, a teksty bezpieczeństwa nie żartują i nie diagnozują',()=>{
  for(const w of b.filter(x=>x.kat==='tempo-za-wolno'))assert.doesNotMatch(w.tekst,/\b(?:przyspiesz|dociśnij|goń|podkręć|biegnij szybciej|mocniej)/i,w.id)
  for(const w of b.filter(x=>x.kat==='bezpieczenstwo')){assert.equal(w.humor,false,w.id);assert.doesNotMatch(w.tekst,/\bmasz (?:zawał|kontuzj|zapaleni)|to na pewno/i,w.id)}
})
test('manifest zgadza się z bankiem i nie zawiera żadnego nagrania',()=>{
  const m=manifest(),plik=JSON.parse(readFileSync(new URL('../voicepack/manifest.json',import.meta.url),'utf8'))
  assert.deepEqual(plik,JSON.parse(JSON.stringify(m)),'manifest.json jest nieaktualny: node wieslaw-lab/voicepack/manifest.mjs')
  assert.equal(m.wpisy.length,b.length);assert.equal(m.wersja,WERSJA_BANKU)
  for(const w of m.wpisy){assert.equal(w.stan,'brak-nagrania');if(w.mowa)assert.doesNotMatch(w.mowa,/\d/)}
})
test('priorytety: bezpieczeństwo przerywa, komunikat stanu czeka, tempo i motywacja przepadają',()=>{
  const d=dyrygent({ziarno:1})
  const a=d.zdarzenie({rodzaj:'kilometr',t:100000,dane:{nr:3,czasKm:330}},{})
  assert.ok(a.mow)
  assert.equal(d.zdarzenie({rodzaj:'powyzej-celu',t:100500,dane:{tempo:290}},{}).cisza,'trwa inna wypowiedź')
  assert.equal(d.zdarzenie({rodzaj:'motywacja',t:100600},{}).cisza!==undefined,true)
  const g=d.zdarzenie({rodzaj:'utrata-gps',t:100700},{gpsPewny:false})
  assert.ok(g.mow&&g.mow.poKolejce&&!g.mow.przerwij)
  const s=d.zdarzenie({rodzaj:'bezpieczenstwo',t:100800,dane:{typ:'zdrowie-stop'}},{})
  assert.ok(s.mow.przerwij);assert.equal(s.mow.priorytet,0)
})
test('cisza: tryb cichy przepuszcza tylko bezpieczeństwo i stan, brak zatwierdzonego celu wycisza tempo',()=>{
  const d=dyrygent({ziarno:2,cisza:true})
  assert.ok(d.zdarzenie({rodzaj:'kilometr',t:1e5,dane:{nr:1,czasKm:300}},{}).cisza)
  assert.ok(d.zdarzenie({rodzaj:'motywacja',t:2e5},{}).cisza)
  assert.ok(d.zdarzenie({rodzaj:'bezpieczenstwo',t:3e5,dane:{typ:'zdrowie-stop'}},{}).mow)
  assert.ok(d.zdarzenie({rodzaj:'pauza',t:4e5},{}).mow)
  const e=dyrygent({ziarno:2})
  assert.equal(e.zdarzenie({rodzaj:'powyzej-celu',t:1e5,dane:{tempo:280}},{celZatwierdzony:false}).cisza,'brak zatwierdzonego celu')
  assert.equal(e.zdarzenie({rodzaj:'nieznane',t:1e5},{}).cisza,'nieznane zdarzenie')
})
test('uwaga o tempie powtarzana bez skutku pada coraz rzadziej',()=>{
  const d=dyrygent({ziarno:4}),czasy=[]
  for(let t=0;t<=1200;t+=10)if(d.zdarzenie({rodzaj:'powyzej-celu',t:t*1000,dane:{tempo:280}},{}).mow)czasy.push(t)
  const odstepy=czasy.slice(1).map((x,i)=>x-czasy[i])
  assert.ok(odstepy.length>=3);assert.ok(odstepy.at(-1)>odstepy[0],String(odstepy))
})
test('humor tylko na życzenie: przy osobowości rzeczowej i ciepłej warianty żartobliwe nie padają',()=>{
  for(const osobowosc of [0,1]){
    const d=dyrygent({ziarno:9,osobowosc}),humor=new Set(b.filter(w=>w.humor).map(w=>w.id))
    for(let i=0;i<400;i++){const o=d.zdarzenie({rodzaj:['kilometr','motywacja','start','koniec'][i%4],t:i*400000,dane:{nr:i%40+1,czasKm:330,metryRazem:5000,czas:1800}},{});if(o.mow)assert.ok(!humor.has(o.mow.id),o.mow.id)}
  }
})
test('dyrygent zna zdarzenia kontraktu Native Run',()=>{
  for(const z of ['start','kilometr','przygotuj-zmiane','poczatek-odcinka','poczatek-interwalu','koniec-interwalu','powyzej-celu','ponizej-celu','w-celu','utrata-gps','powrot-gps','koniec-planu','pauza','wznowienie','przerwa','koniec'])assert.ok(ZDARZENIA_DYRYGENTA.includes(z),z)
})
test('odtwarzanie: nagranie z paczki, potem pamięć urządzenia, potem lokalna synteza, na końcu sam tekst. Nigdy chmura',async()=>{
  const d=dyrygent({ziarno:1}),w=d.zdarzenie({rodzaj:'start',t:0},{}).mow,pamiec=pamiecPodreczna(),silnik=atrapaSilnika()
  assert.equal(KONTRAKT_TTS,1);assert.deepEqual(sprawdzSilnik(silnik),[])
  assert.equal((await odtwarzacz({paczka:new Set([w.plik])}).powiedz(w)).zrodlo,'nagranie')
  const o=odtwarzacz({silnik,pamiec})
  assert.equal((await o.powiedz(w)).zrodlo,'synteza');assert.equal((await o.powiedz(w)).zrodlo,'pamiec');assert.equal(silnik.dziennik.length,1)
  assert.equal((await odtwarzacz({}).powiedz(w)).zrodlo,'tekst')
  assert.ok(sprawdzSilnik(atrapaSilnika({glosy:[{id:'x',jezyk:'pl-PL',lokalny:false}]})).length>0)
  assert.equal((await odtwarzacz({silnik:atrapaSilnika({glosy:[{id:'x',jezyk:'pl-PL',lokalny:false}]})}).powiedz(w)).zrodlo,'tekst')
})
