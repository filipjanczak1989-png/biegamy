// Zestaw most4.test.mjs przepuszczony przez obowiązujący most8: te same oczekiwania, inny jest tylko katalog kopii i jej SHA.
// Most do Sports Brain IV: kopia nietknięta, lata i sezony, rodzaje twierdzeń, poprawki, pamięć wyników oraz zgody przed odczytem, po obliczeniu i w historii.
// Profile są syntetyczne (dwuletnie historie Cloud II), model to atrapa. Jakości żywego Haiku ten test nie sprawdza.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,mkdtempSync,rmSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {historia} from '../sports-brain-8/one/sport-science/profile-lata.mjs'
import {podsumowanieOkresu} from '../sports-brain-8/one/sport-science/okresy.mjs'
import {sprawdzSlad,pulaLiczb} from '../sports-brain-8/one/sport-science/poziomy.mjs'
import {krok as krokCloudII,nowyRejestr} from '../sports-brain-8/one/sport-science/rozmowa.mjs'
import {pakietDlaModelu} from '../sports-brain-8/one/sport-science/pakiet.mjs'
import {portySportsBrain8,SPORTS_BRAIN_8,okresRoczny} from './most8.mjs'
import {mowaLat,MOWI_O_LATACH} from './mowa-lat.mjs'
const kopia=n=>new URL('../sports-brain-8/'+n,import.meta.url),TAK={model:true,sport:true,zdrowie:false},BEZ={model:true,sport:false}
const zrodlo=(prof={filip:'progresja',kasia:'kontuzja'})=>{const h=Object.fromEntries(Object.entries(prof).map(([k,v])=>[k,historia(v)])),baza=zrodloSyntetyczne({dzis:h.filip.dzis});return {...baza,dzis:h.filip.dzis,h,dziennik:k=>({...h[k]})}}
test('kopia Sports Brain IV jest nietknięta i nie ma w niej nic spoza wykazu',()=>{
  const m=JSON.parse(readFileSync(kopia('MANIFEST.json'),'utf8'))
  assert.equal(m.sha,'53f581b34d831358568efa17b91e10c3cacbc995');assert.equal(SPORTS_BRAIN_8.sha,m.sha)
  for(const [p,s] of Object.entries(m.pliki))assert.equal(createHash('sha256').update(readFileSync(kopia(p))).digest('hex'),s,p)
  assert.equal(readdirSync(kopia('.'),{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&e.name!=='MANIFEST.json').length,Object.keys(m.pliki).length)
})
const PYTANIA=['Czy ten rok jest lepszy niż poprzedni?','Dlaczego ostatnio biegam wolniej?','Gdzie straciłem najwięcej?','Czy robię postępy?','Czy biegam bardziej regularnie niż kiedyś?','Czy mój rekord to tylko zasługa trasy?','Podsumuj zeszły rok']
test('siedem pytań o lata na sześciu profilach: jest odpowiedź, głos jest krótszy, a liczby i daty pochodzą z wyniku',()=>{
  for(const prof of ['progresja','kontuzja','cisza','bezZegarka','pozneImporty','upal']){
    const p=portySportsBrain8(zrodlo({filip:prof})).ports('filip')
    for(const t of PYTANIA){
      const a=p.calc(t),g=p.calc(t,{glos:true});assert.ok(a?.tresc,prof+': '+t);assert.equal(a.zakres,'sport')
      assert.ok(g.tresc.length<=200,prof+' '+g.tresc.length+': '+g.tresc);assert.doesNotMatch(a.tresc,/null|undefined|NaN/)
    }
  }
})
test('zdania o latach nie dodają liczb: ślad na każdym narzędziu i profilu, a hipoteza stoi zawsze przy „możliwe”',()=>{
  let hip=0,zdan=0
  for(const prof of ['progresja','kontuzja','cisza','bezZegarka','pozneImporty','upal','gory','skok','urlop','trasa','ultra','nocne'])for(const n of MOWI_O_LATACH)for(const [dzis,arg] of n==='lata_wolniej'?[[null,{}],['2026-02-01',{dni:60}],['2026-06-01',{dni:90}]]:[[null,{}]]){
    const h=historia(prof),w=krokCloudII(nowyRejestr(),n,arg,{dane:dzis?{...h,dzis,zapisy:h.zapisy.filter(z=>z.dzien<=dzis)}:h}).wynik
    for(const glos of [false,true]){
      const t=mowaLat(w,{glos});if(!t)continue
      zdan++
      const daty=(JSON.stringify([w.twierdzenia,w.wejscie]).match(/\d{4}-\d{2}-\d{2}/g)??[]).map(d=>String(+d.slice(8)))
      assert.deepEqual(sprawdzSlad(t,pulaLiczb(w.liczby.map(l=>[l.nazwa,l.zapis]),JSON.stringify(w.twierdzenia),JSON.stringify(w.wejscie),w.werdykt,daty)).obce,[],prof+' '+n+': '+t)
      if(n==='lata_wolniej'&&w.kierunek==='wolniej'&&w.hipotezy.length){hip++;assert.match(t,/Możliwe wyjaśnieni[ea]: .*nie dowód/)}
    }
  }
  assert.ok(zdan>100,'zdań: '+zdan);assert.ok(hip>0,'próba obejmuje hipotezy')
})
test('nie ma werdyktu „lepszy rok”: są miary i przyznanie, że cel nie jest znany',()=>{
  const t=portySportsBrain8(zrodlo()).ports('filip').calc(PYTANIA[0]).tresc
  assert.match(t,/W tym roku masz .* km, rok temu o tej porze było .* km/);assert.match(t,/To zależy/);assert.doesNotMatch(t,/jest lepszy|był lepszy|brawo|gratul/i)
})
test('poprawka okresu: poprzednie obliczenie traci ważność, nowe ma inny okres; zwykłe „nie” niczego nie zmienia',()=>{
  const p=portySportsBrain8(zrodlo()).ports('filip'),a=p.calc(PYTANIA[0]),b=p.calc('Nie, chodziło mi o sezon')
  assert.match(b.tresc,/^Racja, poprawiam\. W tym sezonie/);assert.notEqual(a.obliczenie,b.obliczenie)
  const r=p.rejestr(TAK).wpisy;assert.equal(r.find(x=>x.id===a.obliczenie).wazne,false);assert.equal(r.find(x=>x.id===a.obliczenie).zastapione,b.obliczenie)
  assert.equal(p.calc('Nie, no co Ty'),null)
  const c=p.calc('Podsumuj zeszły rok'),d=p.calc('Pomyłka, chodziło mi o ten rok');assert.match(c.tresc,/^W 2025/);assert.match(d.tresc,/poprawiam\. W 2026/)
  assert.match(p.calc('Nie, mój rekord to 39:10').tresc,/Rekordów z rozmowy nie zmieniam/)
})
test('okresy z rozmowy mają te same sumy co okresy.mjs, a okres bieżący kończy się dziś',()=>{
  const s=zrodlo(),p=portySportsBrain8(s).ports('filip'),d=s.h.filip
  for(const t of ['Ile przebiegłem w zeszłym roku?','Ile przebiegłem w tym roku?','Ile kilometrów przebiegłem w zeszłym sezonie?','Ile przebiegłem przez ostatnie 12 miesięcy?']){
    const o=okresRoczny(t,d.dzis);assert.ok(o.do<=d.dzis)
    const metry=podsumowanieOkresu(d,{rodzaj:'zakres',nazwa:'x',od:o.od,do:o.do,dni:1}).metry
    assert.ok(p.calc(t).tresc.includes(String(metry/1000).replace('.',',')+' km'),t+' → '+metry)
  }
})
test('dziennik krótszy niż okres: odpowiedź mówi, skąd może być różnica',()=>{
  const p=portySportsBrain8(zrodlo({filip:'poczatek'})).ports('filip')
  assert.match(p.calc(PYTANIA[0]).tresc,/dziennik nie obejmuje całego wcześniejszego okresu/)
})
test('pamięć wyników: drugi raz bez liczenia, zmiana dziennika liczy od nowa, konta się nie mieszają, cofnięcie zgody ją czyści',()=>{
  const s=zrodlo(),b=portySportsBrain8(s),f=b.ports('filip'),k=b.ports('kasia'),z={zgody:()=>TAK}
  const a=f.calc(PYTANIA[0],z).tresc,l=()=>({...b.pamiec.licznik});assert.equal(l().liczenia,1)
  assert.equal(f.calc(PYTANIA[0],z).tresc,a);assert.equal(l().trafienia,1)
  assert.notEqual(k.calc(PYTANIA[0],z).tresc,a);assert.equal(l().liczenia,2)
  const z0=s.h.filip.zapisy.at(-1);s.h.filip={...s.h.filip,zapisy:[...s.h.filip.zapisy,{...z0,wersja:(z0.wersja??1)+1,metry:z0.metry+1000}]}
  assert.notEqual(f.calc(PYTANIA[0],z).tresc,a,'poprawiony zapis nie zostawia starej liczby')
  assert.ok(f.cofnietoZgode()>0);assert.ok([...b.pamiec.wpisy.values()].every(w=>w.osoba==='kasia'))
  f.calc(PYTANIA[0],z);f.calc('Hej',{zgody:()=>BEZ});assert.ok([...b.pamiec.wpisy.values()].every(w=>w.osoba==='kasia'),'zgoda zniknęła bez wołania cofnietoZgode()')
})
test('narzędzie dla modelu: bez zgody sportowej dziennik w ogóle nie jest czytany; bez zgody na model nie ma nic',()=>{
  const b=portySportsBrain8(zrodlo()),p=b.ports('filip')
  for(const [n,a] of [['lata_porownanie',{}],['okres_podsumowanie',{}],['kalkulator_statystyki',{od:'2026-11-01',do:'2026-11-30'}],['rozmowa_plan_trenera',{}],['sezon_przeglad',{}]]){
    const r=p.krok(n,a,{zgody:BEZ});assert.equal(r.id,null);assert.equal(r.pakiet.pakiet,null);assert.match(r.pakiet.powod,/brak zgody/)
  }
  assert.equal(p.krok('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{minuty:50}},{zgody:{}}).pakiet.pakiet,null)
  assert.equal(b.licznik.odczyty,0,'żadnego odczytu dziennika')
  assert.ok(p.krok('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{minuty:50}},{zgody:BEZ}).pakiet.pakiet);assert.equal(b.licznik.odczyty,0)
  assert.ok(!p.narzedzia('Czy ten rok jest lepszy?',BEZ).narzedzia.some(n=>/^lata_/.test(n.name)));assert.ok(p.narzedzia('Czy ten rok jest lepszy?',TAK).narzedzia.some(n=>n.name==='lata_porownanie'))
})
test('zgoda cofnięta w trakcie liczenia: wynik nie staje się pakietem',()=>{
  const p=portySportsBrain8(zrodlo()).ports('filip');let n=0
  const r=p.krok('lata_porownanie',{},{zgody:()=>++n===1?TAK:BEZ});assert.equal(r.pakiet.pakiet,null);assert.match(r.pakiet.powod,/brak zgody/)
})
test('przeliczenie liczby z dziennika dziedziczy zakres: tempo „na kilometr” nie wychodzi bez zgody sportowej',()=>{
  const d=historia('progresja'),args={od:'2026-11-01',do:'2026-11-30'}
  // Zachowanie dostawy Cloud II wprost: pakiet bez podanego zakresu oznacza taki wynik jako „pytanie”. Most podaje zakres z rejestru.
  const c1=krokCloudII(nowyRejestr(),'statystyki',args,{dane:d}),c2=krokCloudII(c1.rejestr,'na_kilometr',{},{dane:d})
  assert.equal(c2.rejestr.wpisy.at(-1).zakres,'sport');assert.equal(pakietDlaModelu(c2.wynik,{zgody:BEZ}).zakres,'pytanie','znane ustalenie dla Cloud II')
  const p=portySportsBrain8(zrodlo()).ports('filip');p.krok('kalkulator_statystyki',args,{zgody:TAK})
  assert.equal(p.krok('rozmowa_na_kilometr',{},{zgody:TAK}).pakiet.pakiet.k,'sport')
  // IV: zgoda, która zniknęła, zabiera obliczenie z rejestru, więc nie ma od czego liczyć. Ponowna zgoda nie przywraca dawnego wyniku.
  for(const z of [BEZ,TAK])for(const n of ['rozmowa_na_kilometr','rozmowa_na_stadionie','rozmowa_co_gdyby']){
    const {pakiet}=p.krok(n,n==='rozmowa_co_gdyby'?{kierunek:'wolniej'}:{},{zgody:z}).pakiet
    assert.ok(pakiet===null||pakiet.s==='dopytaj'&&!/\d/.test(JSON.stringify(pakiet.q)),n+' '+JSON.stringify(pakiet))
  }
})
test('ostatni wynik dla modelu: rozdzielone fakty, hipotezy i braki; najwyżej dwie tury wstecz; bez zgody nic',()=>{
  const p=portySportsBrain8(zrodlo({filip:'kontuzja'})).ports('filip');p.calc('Gdzie straciłem najwięcej?')
  const l=p.ostatni(TAK).linie.join('\n');assert.match(l,/Fakty z zapisów: .*2026-06-08/);assert.match(l,/Tego nie wiadomo i nie zgaduj: /)
  const q=portySportsBrain8(zrodlo({filip:'kontuzja'})).ports('filip');q.calc('Gdzie straciłem najwięcej?',{zgody:()=>TAK});assert.equal(q.ostatni(BEZ),null);assert.equal(q.ostatni(TAK),null,'IV: ponowna zgoda nie przywraca wyniku sprzed cofnięcia')
  p.calc('Hej');p.calc('Co słychać?');assert.ok(p.ostatni(TAK));p.calc('No dobra');assert.equal(p.ostatni(TAK),null)
})
function swiat(t){
  const dir=mkdtempSync(join(tmpdir(),'sb3-')),source=zrodlo(),b=portySportsBrain8(source),s={czas:Date.parse('2026-12-20T08:00:00Z'),bodies:[],b}
  s.engine={model:'claude-haiku-5-5',live:false,ask:async x=>{s.bodies.push(x);return {text:'Ciekawy ten rok.',cost:0}}}
  s.app=lab({path:join(dir,'db'),engine:s.engine,now:()=>s.czas,source,ports:b.ports,soul:dusza({konfiguracja:'dluga'})})
  t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.pokoj=s.app.open('filip')
  s.mow=async(text,o={})=>{s.czas+=20000;const n=s.bodies.length,r=await s.pokoj.run({text,consent:true,...o});r.wyslane=s.bodies.length>n?JSON.stringify(s.bodies.at(-1).messages):null;return r}
  return s
}
test('w pokoju: pytanie o rok jest lokalne; „i co o tym myślisz?” niesie do modelu fakty tylko za zgodą sportową',async t=>{
  const s=swiat(t);s.pokoj.memory.ustawZgode('sport',true)
  const a=await s.mow('Czy ten rok jest lepszy niż poprzedni?');assert.equal(a.wyslane,null);assert.match(a.text,/2314,179 km/)
  const b=await s.mow('I co o tym myślisz?');assert.match(b.wyslane,/Ostatnie obliczenie One/);assert.match(b.wyslane,/nie zgaduj/)
  s.pokoj.memory.ustawZgode('sport',false);assert.equal(s.b.pamiec.wpisy.size,0)
  const c=await s.mow('A tak ogólnie, co o tym myślisz?');assert.ok(c.wyslane);assert.doesNotMatch(c.wyslane,/2314,179|Ostatnie obliczenie|380,039/)
})
test('w pokoju: cofnięcie zgody przyciskiem czyści pamięć wyników, a liczba z roku nie wraca historią ani w cytacie rozmówcy',async t=>{
  const s=swiat(t);s.pokoj.memory.ustawZgode('sport',true);await s.mow('Czy ten rok jest lepszy niż poprzedni?');assert.ok(s.b.pamiec.wpisy.size)
  s.pokoj.revoke();assert.equal(s.b.pamiec.wpisy.size,0)
  for(const q of ['No i co Ty na to?','Te 380,039 km to dużo, co nie?']){const r=await s.mow(q);assert.ok(!r.wyslane||!/2314,179|1934,14|380,039/.test(r.wyslane),q)}
})

// ── Sports Brain IV: dobór z wag, zdarzenia danych, izolacja ──
const DOBOR=[['Jakie miałem średnie tempo w listopadzie?',TAK],['ile wychodzi na kilometr jak przebiegne dyche w 50 minut',TAK],['Czy ten rok jest lepszy niż poprzedni?',TAK],['Jaka jest stolica Francji?',TAK]]
test('dobór IV: ten sam kształt co dotąd, każde dozwolone narzędzie jest w pakiecie albo w katalogu, a bez zgody sportowej nie ma go nigdzie',()=>{
  const b=portySportsBrain8(zrodlo()),p=b.ports('filip')
  for(const [q] of DOBOR){
    const w=p.narzedzia(q,TAK);assert.equal(w.narzedzia.length+w.katalog.length,w.dostepne);assert.ok(['dobrane','katalog'].includes(w.tryb));assert.ok(w.pewnosc>=0&&w.pewnosc<=1)
    const n=b.licznik.odczyty,bez=p.narzedzia(q,BEZ);assert.equal(b.licznik.odczyty,n,'bez zgody dziennik nie jest czytany')
    for(const x of [...bez.narzedzia,...bez.katalog])assert.doesNotMatch(x.name,/^(lata|sezon|okres)_|statystyki|rekord/,x.name)
  }
  assert.equal(p.narzedzia('Czy ten rok jest lepszy niż poprzedni?',TAK).pierwsze,'lata_porownanie')
  assert.equal(p.narzedzia('Jaka jest stolica Francji?',TAK).pierwsze,null)
  assert.equal(p.narzedzia('Czy ten rok jest lepszy?',{model:false,sport:true}).dostepne,0,'bez zgody na model nie ma żadnego narzędzia')
})
const popraw=(s,k,o)=>{const l=s.h[k].zapisy,z=l.at(-1);s.h[k]={...s.h[k],zapisy:[...l.slice(0,-1),{...z,wersja:(z.wersja??1)+1,...o(z)}]}}
test('korekta biegu: dawnej liczby nie da się już użyć, nowa odpowiedź raz mówi, że dane się zmieniły. Także gdy gospodarz milczy',()=>{
  for(const zglasza of [true,false]){
    const s=zrodlo(),p=portySportsBrain8(s).ports('filip'),q='Ile przebiegłem w tym roku?',a=p.calc(q)
    popraw(s,'filip',z=>({metry:z.metry+1000}))
    if(zglasza){const w=p.zdarzenie({typ:'korekta pomiaru',dzien:s.h.filip.zapisy.at(-1).dzien});assert.ok(w.okresy.some(o=>o.rodzaj==='rok'))}
    const b=p.calc(q);assert.match(b.tresc,/^Od poprzedniej odpowiedzi zmieniły się dane/,'zgłasza '+zglasza);assert.equal(b.poZmianieDanych,true);assert.notEqual(b.tresc.replace(/^.*?Liczę jeszcze raz\. /,''),a.tresc)
    assert.equal(p.rejestr(TAK).wpisy.find(w=>w.id===a.obliczenie).wazne,false)
    assert.doesNotMatch(p.calc(q).tresc,/zmieniły się dane/,'tylko raz')
  }
})
test('późny import zmienia zamknięty rok, a rachunek na liczbach z pytania zostaje ważny',()=>{
  const s=zrodlo(),p=portySportsBrain8(s).ports('filip')
  const t=p.krok('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{minuty:50}},{zgody:TAK}).id;p.calc('Podsumuj zeszły rok')
  const w=p.zdarzenie({typ:'późny import',dzien:'2025-12-30',zapisano:Date.parse('2026-01-05T10:00:00Z')})
  assert.equal(w.okresy.find(o=>o.rodzaj==='rok').zamkniety,true);assert.match(p.calc('Podsumuj zeszły rok').tresc,/także w okresie, który był już zamknięty/)
  assert.notEqual(p.rejestr(TAK).wpisy.find(x=>x.id===t).wazne,false)
})
test('nowy dzień nie jest zmianą danych: bez komunikatu, ale liczone od nowa',()=>{
  const s=zrodlo(),p=portySportsBrain8(s).ports('filip');p.calc('Ile przebiegłem w tym roku?')
  s.h.filip={...s.h.filip,dzis:new Date(Date.parse(s.h.filip.dzis+'T12:00:00Z')+864e5).toISOString().slice(0,10)}
  assert.doesNotMatch(p.calc('Ile przebiegłem w tym roku?').tresc,/zmieniły się dane/)
})
test('cofnięta zgoda: obliczenie znika z rejestru, a jego liczby nadal są zatrzymywane przy wysyłce. Drugie konto nic nie traci',()=>{
  const b=portySportsBrain8(zrodlo()),p=b.ports('filip'),k=b.ports('kasia'),a=p.calc('Ile przebiegłem w tym roku?',{zgody:()=>TAK}),kk=k.calc('Ile przebiegłem w tym roku?',{zgody:()=>TAK})
  const liczba=/([\d ]+(?:,\d+)?) km/.exec(a.tresc.replace(/^.*?Wyszło/,''))[0].trim(),zad={messages:[{role:'user',content:'Mówiłeś, że wyszło '+liczba+'. Super?'}]}
  assert.equal(p.wysylka(zad,TAK).ok??p.wysylka(zad,TAK).wolno,p.wysylka({messages:[{role:'user',content:'Hej'}]},TAK).ok??p.wysylka({messages:[{role:'user',content:'Hej'}]},TAK).wolno)
  p.zdarzenie({typ:'wycofana zgoda',zgoda:'sport'})
  assert.equal(p.rejestr(TAK).wpisy.length,0);assert.equal(p.ostatni(TAK),null)
  assert.notDeepEqual(p.wysylka(zad,BEZ),p.wysylka({messages:[{role:'user',content:'Hej'}]},BEZ),'liczba z cofniętego zakresu jest rozpoznana')
  assert.ok([...b.pamiec.wpisy.values()].every(w=>w.osoba==='kasia'));assert.equal(k.rejestr(TAK).wpisy.length,1);assert.equal(k.calc('Ile przebiegłem w tym roku?',{zgody:()=>TAK}).tresc,kk.tresc)
})
test('zdarzenie jednego konta nie dotyka drugiego, a nieznane zdarzenie to błąd, nie cisza',()=>{
  const b=portySportsBrain8(zrodlo()),p=b.ports('filip'),k=b.ports('kasia');k.calc('Ile przebiegłem w tym roku?');p.calc('Ile przebiegłem w tym roku?')
  p.zdarzenie({typ:'wycofanie biegu',dzien:'2026-11-02'});assert.doesNotMatch(k.calc('Ile przebiegłem w tym roku?').tresc,/zmieniły się dane/);assert.notEqual(k.rejestr(TAK).wpisy[0].wazne,false)
  p.zdarzenie({typ:'zmiana klubu',relacja:'klub-a|piotr'});assert.throws(()=>p.zdarzenie({typ:'coś nowego'}),/Nieznane zdarzenie/)
})
