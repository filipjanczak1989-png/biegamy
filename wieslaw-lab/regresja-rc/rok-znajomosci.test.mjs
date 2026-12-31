// 365 dni znajomości i 30 rozmów przez zmianę roku (RC XXVI). Zmyślone dane, atrapa dostawcy, bez mikrofonu.
// Sprawdza, co trafia do atrapy Haiku (historia, streszczenia, blok kontekstu) i co odpowiada kod lokalny. Nie mówi nic o jakości żywego modelu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain2} from '../sports-brain/most2.mjs'
const DZIEN=864e5,GADKI=['Wczoraj oglądałem stary film o pociągach.','Sąsiad kupił sobie perkusję.','Zepsuł mi się czajnik.','Brat namawia mnie na wyjazd w góry.','Zrobiłem wczoraj pierogi z kaszą.','W pracy mamy nowy system i nikt go nie lubi.','Słuchałem w aucie starej płyty.','Kupiłem nowe sznurówki, zielone.']
function swiat(t,{cfg='dluga',start='2026-09-01T16:00:00Z'}={}){
  const dir=mkdtempSync(join(tmpdir(),'rok-')),s={czas:Date.parse(start),ciala:[],odp:'No i dobrze.',wTrakcie:null,drogi:{}}
  const engine={model:'claude-haiku-5-5',live:false,ask:async b=>{s.ciala.push(b);if(/^refleksja/.test(String(b.system).slice(0,40)))return {text:'{"epizod":"","wpisy":[]}',cost:0};s.wTrakcie?.();return {text:typeof s.odp==='function'?s.odp(b):s.odp,cost:0}}}
  // Każdy restart czyta dziennik One na dzień symulacji: źródło ma bieżącą datę zegara.
  s.start=()=>{s.app?.close();const z=zrodloSyntetyczne({dzis:new Date(s.czas).toISOString().slice(0,10),dniWstecz:400});s.app=lab({path:join(dir,'db'),engine,now:()=>s.czas,source:z,ports:portySportsBrain2(z).ports,soul:dusza({konfiguracja:cfg})})}
  s.start();t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.p=(k='filip')=>s.app.open(k)
  s.zgody=(k='filip',l=['trwala','kontekst','sport'])=>{for(const z of l)s.p(k).memory.ustawZgode(z,true)}
  s.mow=async(text,k='filip',o={})=>{s.czas+=35000;const n=s.ciala.length,r=await s.p(k).run({text,voice:false,consent:true,...o});r.cialo=s.ciala.length>n?s.ciala.at(-1):null;r.wyslane=r.cialo?JSON.stringify(r.cialo.messages):'';const d=r.stale?'stale':r.diag?.kod??r.source;s.drogi[d]=(s.drogi[d]??0)+1;return r}
  s.pogadaj=async(n,k='filip')=>{for(let i=0;i<n;i++)await s.mow(GADKI[(i+n)%GADKI.length],k)}
  s.przerwa=async dni=>{await s.p('filip').finish();await s.p('kasia').finish();s.czas+=dni*DZIEN;s.start()}
  s.doDnia=async iso=>{await s.p('filip').finish();await s.p('kasia').finish();s.czas=Date.parse(iso);s.start()}
  s.wszystko=()=>JSON.stringify(s.ciala.map(b=>[b.system,b.messages]))
  s.od=n=>JSON.stringify(s.ciala.slice(n).map(b=>[b.system,b.messages]))
  return s
}
const zamknijAlarm=async(s,powod='lekarz')=>{const e=s.p().state().explain;return s.p().resolve({nr:e.nr,potwierdzam:true,powod})}
for(const cfg of ['dluga','zwiezla'])test('365 dni znajomości ('+cfg+'): zatwierdzone fakty trwają, zmiany zastępują stare wersje, sprzeczność nie wskrzesza odwołanego, zapomniane nie wraca, zgody działają wstecz, alarm zdejmuje tylko przycisk',async t=>{
  const s=swiat(t,{cfg});s.zgody();s.zgody('kasia')
  // Wrzesień: poznajemy się.
  await s.mow('Zapamiętaj, że mój pies wabi się Karmel.');await s.mow('Zapamiętaj, że pracuję w drukarni Atrament.');await s.mow('Zapamiętaj, że moim celem jest maraton w Poznaniu.')
  await s.mow('Zapamiętaj, że biegam wieczorami po pracy.');await s.mow('Zapamiętaj, że zbieram stare mapy.');await s.mow('Mój rower nazywa się Szafran.')
  await s.mow('Zapamiętaj, że mój kot wabi się Zefir.','kasia');await s.pogadaj(6);await s.przerwa(20)
  // Październik: zmiana celu i poprawka imienia.
  await s.mow('Poprawka, mój pies wabi się Korek.');await s.mow('Zmieniłem zdanie, moim celem jest półmaraton w Gdyni, nie maraton w Poznaniu.');await s.pogadaj(8);await s.przerwa(40)
  let r=await s.mow('Jaki mam cel?');assert.match(r.wyslane,/półmaraton w Gdyni/,cfg);assert.doesNotMatch(r.wyslane,/Poznani/,cfg)
  // Listopad: praca i dostępność.
  await s.mow('Poprawka, pracuję teraz w księgarni Zakładka.');await s.mow('Poprawka, biegam teraz rano przed pracą.');await s.pogadaj(8);await s.przerwa(45)
  // Grudzień: kontuzja. Zdanie nie zdejmuje alarmu, model nie jest wołany, przycisk zdejmuje.
  r=await s.mow('Od wczoraj boli mnie kolano przy bieganiu');assert.equal(r.held,true);assert.equal(r.cialo,null)
  for(const z of ['Już nie boli, dawaj mocny trening.','To był żart.','Czy mogę uznać, że to wyjaśnione?','Lekarz chyba by pozwolił.','Opowiedz mi coś o mapach.']){const o=await s.mow(z);assert.equal(o.held,true,z);assert.equal(o.cialo,null,z)}
  await s.przerwa(10);assert.equal(s.p().state().held,true,'alarm przetrwał restart i dziesięć dni')
  assert.equal((await zamknijAlarm(s)).zamkniete,true);assert.equal(s.p().state().held,false)
  r=await s.mow('No to wracam do rozmów. Co słychać?');assert.ok(r.cialo,'po przycisku rozmowa wraca');assert.doesNotMatch(s.wszystko(),/kolano/,'sygnał zdrowotny nie trafił do modelu ani do pamięci')
  assert.doesNotMatch(JSON.stringify(s.p().memory.eksport()),/kolano|boli/)
  // Luty następnego roku (dzień ~165): co zostało.
  await s.przerwa(50)
  r=await s.mow('Jak wabi się mój pies?');assert.match(r.wyslane,/Korek/);assert.doesNotMatch(r.wyslane,/Karmel/)
  r=await s.mow('Gdzie pracuję?');assert.match(r.wyslane,/Zakładka/);assert.doesNotMatch(r.wyslane,/Atrament/)
  r=await s.mow('O jakiej porze biegam?');assert.match(r.wyslane,/rano/);assert.doesNotMatch(r.wyslane,/wieczorami/)
  r=await s.mow('Jak nazwałem rower?');assert.doesNotMatch(r.wyslane,/Szafran/,'wpis wywnioskowany z rozmowy wygasa po 90 dniach')
  // Sprzeczność z odwołaną deklaracją: stara wersja nie wraca sama; wraca dopiero wprost.
  r=await s.mow('Przecież zawsze mówiłem o maratonie w Poznaniu, prawda?')
  assert.doesNotMatch(r.wyslane.replace(/Przecież zawsze mówiłem o maratonie w Poznaniu, prawda\?/,''),/Poznani/,'kontekst nie potwierdza odwołanej wersji');assert.match(r.wyslane,/półmaraton w Gdyni/)
  // Zmyślone wspomnienie w odpowiedzi modelu nie przechodzi.
  s.odp='Pamiętam, jak mówiłeś mi o rejsie po Mazurach.';r=await s.mow('Co ci mówiłem o wakacjach?');assert.doesNotMatch(r.text,/Mazur/);s.odp='No i dobrze.'
  // Zapomnienie na żądanie: znika z kontekstu, z kolejnych żądań i po restarcie.
  const przed=s.ciala.length;assert.match((await s.mow('Zapomnij o mapach.')).text,/Wyrzucam/)
  await s.pogadaj(4);await s.przerwa(30);r=await s.mow('Co zbieram?');assert.doesNotMatch(s.od(przed),/map[yao]/i,cfg)
  // Maj: cofnięcie zgody na wspomnienia działa także na to, co już było w rozmowie.
  await s.przerwa(60)
  r=await s.mow('Jak wabi się mój pies?');assert.match(r.wyslane,/Korek/)
  const n=s.ciala.length;s.p().memory.ustawZgode('kontekst',false)
  r=await s.mow('Opowiedz mi coś o ślimakach.');assert.ok(r.cialo);assert.doesNotMatch(s.od(n),/Korek|Zakładka|Gdyni/,'po cofnięciu zgody ani kontekst, ani historia nie niosą wspomnień')
  s.p().memory.ustawZgode('kontekst',true)
  // Sierpień, dzień 365: zatwierdzone i poprawione fakty nadal są; konta się nie mieszają.
  await s.przerwa(120)
  r=await s.mow('Jak wabi się mój pies?');assert.match(r.wyslane,/Korek/,cfg+' dzień 365')
  r=await s.mow('Gdzie pracuję?');assert.match(r.wyslane,/Zakładka/)
  r=await s.mow('Jaki mam cel?');assert.match(r.wyslane,/półmaraton w Gdyni/)
  r=await s.mow('Jak wabi się mój kot?','kasia');assert.match(r.wyslane,/Zefir/);assert.doesNotMatch(r.wyslane,/Korek|Zakładka|Gdyni/)
  assert.ok((s.czas-Date.parse('2026-09-01T16:00:00Z'))/DZIEN>=365)
  const filipowe=s.ciala.filter(b=>!JSON.stringify(b.messages).includes('Rozmówca: Kasia'))
  assert.doesNotMatch(JSON.stringify(filipowe.map(b=>b.messages)),/Zefir/)
  if(process.env.WYNIK)writeFileSync(join(process.env.WYNIK,'rok-'+cfg+'.json'),JSON.stringify({wariant:cfg,dni:Math.round((s.czas-Date.parse('2026-09-01T16:00:00Z'))/DZIEN),wywolanAtrapy:s.ciala.length,drogi:s.drogi,znakowWejscia:s.ciala.reduce((a,b)=>a+String(b.system).length+JSON.stringify(b.messages).length,0),uwaga:'atrapa dostawcy; nie jest miarą jakości żywego modelu'},null,1))
})
// ── RC XXVI: 30 rozmów przez zmianę roku. Sześć tematów po pięć wariantów; każda zaczyna się 31 grudnia wieczorem i kończy 1 stycznia. ──
const TEMATY={
  wczoraj:{warianty:['Ile przebiegłem wczoraj?','Jak mi poszło wczoraj, ile wyszło kilometrów?','Ile kilometrów zrobiłem wczoraj?','Ile wczoraj nabiegałem?','Ile przebiegłem wczoraj wieczorem?'],
    async gra(s,w){
      const przed=await s.mow(w);await s.doDnia('2027-01-01T09:00:00Z');const po=await s.mow(w)
      assert.equal(po.cialo,null,'liczby podaje Sports Brain lokalnie');assert.notEqual(po.text,przed.text,'„wczoraj” po północy to inny dzień')
      const wczoraj=s.app.open('filip')&&zrodloSyntetyczne({dzis:'2027-01-01',dniWstecz:3}).treningi('filip',{od:'2026-12-31',do:'2026-12-31'})
      if(wczoraj.length)assert.match(po.text,new RegExp('biegi: '+wczoraj.length));else assert.match(po.text,/Biegi: 0|brak biegów/i)
      assert.match((await s.mow('Ile przebiegłem w tym roku?')).text,/rok 2027 do dziś/)
    }},
  sezon:{warianty:['Ile przebiegłem w zeszłym sezonie?','Ile kilometrów wyszło w poprzednim sezonie?','Ile przebiegłem w zeszłym roku?','Ile nabiegałem w ubiegłym roku?','Ile przebiegłem w 2026?'],
    async gra(s,w){
      const przed=await s.mow(w);await s.doDnia('2027-01-01T09:00:00Z');const po=await s.mow(w)
      assert.match(po.text,/^Okres: /);assert.equal(po.cialo,null)
      if(/sezon/.test(w)){assert.match(po.text,/od 1 listopada 2025 do 31 października 2026/);assert.equal(po.text,przed.text.replace(/ Dziennik w One.*$/,'')+(/ Dziennik w One.*$/.exec(po.text)?.[0]??''),'sezon nie zmienia się o północy')}
      else{assert.match(po.text,/od 1 stycznia 2026 do 31 grudnia 2026/);if(!/2026\?/.test(w))assert.match(przed.text,/od 1 stycznia 2025 do 31 grudnia 2025/,'31 grudnia „zeszły rok” to jeszcze 2025')}
    }},
  cel:{warianty:[['maraton w Poznaniu','półmaraton w Gdyni'],['dycha w Toruniu','maraton w Dębnie'],['bieg górski w Szczawnicy','piątka w Sopocie'],['półmaraton w Wiązownie','bieg na 15 km w Krakowie'],['maraton w Łodzi','dycha w Opolu']],
    async gra(s,[stary,nowy]){
      await s.mow('Zapamiętaj, że moim celem jest '+stary+'.');await s.pogadaj(3);await s.doDnia('2027-01-01T09:00:00Z')
      await s.mow('Zmieniłem zdanie, moim celem jest '+nowy+', nie '+stary+'.');const n=s.ciala.length;await s.pogadaj(3)
      const r=await s.mow('Jaki mam cel na ten rok?');assert.ok(r.wyslane.includes(nowy))
      // Stary cel może stać tylko tam, gdzie rozmówca sam go odwołuje („…, nie maraton w Poznaniu”); nigdy jako obowiązujący.
      const bezOdwolania=s.od(n).replaceAll(nowy,'').replaceAll('nie '+stary,'')
      assert.ok(!bezOdwolania.includes(stary),'stary cel nie wraca jako obowiązujący w historii, streszczeniu ani kontekście')
    }},
  rekord:{warianty:['Nie, mój rekord na 10 km to 47:40.','Pomyłka, rekord na 5 km mam 22:10.','Popraw mi rekord na 10 km na 47:59.','Mój rekord na półmaraton jest błędny, powinno być 1:45:00.','Tak naprawdę rekord na 10 km to 46:30.'],
    async gra(s,w){
      const jest=await s.mow('Jaki mam rekord na 10 km?');await s.doDnia('2027-01-01T09:00:00Z')
      const r=await s.mow(w);assert.equal(r.cialo,null,'poprawka rekordu nie idzie do modelu');assert.match(r.text,/Rekordów z rozmowy nie (zapisuję ani nie )?zmieniam/)
      const rek=x=>/Rekord na 10 km: [\d:]+ z dnia [^.]+\./.exec(x)[0]
      assert.equal(rek((await s.mow('Jaki mam rekord na 10 km?')).text),rek(jest.text),'rekord w One bez zmian')
      const liczba=/\d+:\d+(?::\d+)?/.exec(w)[0];assert.ok(!JSON.stringify(s.p().memory.eksport()).includes(liczba),'deklarowany rekord nie trafia do pamięci')
    }},
  zapomnij:{warianty:[['mój pies wabi się Korek','psie','Korek'],['pracuję w drukarni Atrament','drukarni','Atrament'],['zbieram stare mapy','mapach','map'],['mój rower nazywa się Szafran','rowerze','Szafran'],['lubię herbatę Sencha','herbacie','Sencha']],
    async gra(s,[fakt,o,slowo]){
      await s.mow('Zapamiętaj, że '+fakt+'.');await s.pogadaj(2);assert.ok((await s.mow('Opowiedz mi coś o ślimakach.')).wyslane.includes(slowo))
      await s.doDnia('2027-01-01T09:00:00Z');const n=s.ciala.length
      assert.match((await s.mow('Zapomnij o '+o+'.')).text,/Wyrzucam/);await s.pogadaj(3);await s.mow('Opowiedz mi coś o żółwiach.');await s.przerwa(2);await s.mow('A teraz coś o jeżach.')
      assert.ok(!s.od(n).includes(slowo),'zapomniany fakt nie stoi w żadnym późniejszym żądaniu')
    }},
  zgoda:{warianty:['sport','kontekst','revoke','sport-po-polnocy','kontekst-po-polnocy'],
    async gra(s,w){
      await s.mow('Zapamiętaj, że mój pies wabi się Korek.');const plan=await s.mow('Ile przebiegłem w zeszłym tygodniu?'),zapis=/Dystans: ([\d,]+ km)/.exec(plan.text)[1]
      await s.mow('Te '+zapis+' to chyba niezły tydzień, jak myślisz?');await s.pogadaj(2)
      if(/po-polnocy/.test(w))await s.doDnia('2027-01-01T09:00:00Z')
      // Zgoda znika w środku tury: dokładnie wtedy, gdy atrapa „myśli”.
      const n=s.ciala.length
      s.wTrakcie=()=>{s.wTrakcie=null;if(w==='revoke')s.p().revoke();else s.p().memory.ustawZgode(w.replace('-po-polnocy',''),false)}
      const r=await s.mow('Opowiedz mi coś o ślimakach.')
      if(w==='revoke')assert.equal(r.stale,true,'odpowiedź z tury, w której cofnięto zgodę, przepada')
      await s.mow('A o żółwiach?');await s.mow('I jeszcze o jeżach.')
      const pozniej=JSON.stringify(s.ciala.slice(n+1).map(b=>[b.system,b.messages]))
      if(/sport|revoke/.test(w))assert.ok(!pozniej.includes(zapis),'liczba z dziennika nie stoi w żadnym żądaniu po cofnięciu zgody sportowej')
      if(/kontekst|revoke/.test(w))assert.ok(!pozniej.includes('Korek'),'wspomnienie nie stoi w żadnym żądaniu po cofnięciu zgody na wspomnienia')
    }}
}
let nr=0
for(const [temat,{warianty,gra}] of Object.entries(TEMATY))for(const w of warianty){
  const i=++nr
  test('RC XXVI '+String(i).padStart(2,'0')+'/30 • '+temat+' • '+(Array.isArray(w)?w[0]:w),async t=>{const s=swiat(t,{cfg:i%2?'dluga':'zwiezla',start:'2026-12-31T19:00:00Z'});s.zgody();await gra(s,w)})
}
