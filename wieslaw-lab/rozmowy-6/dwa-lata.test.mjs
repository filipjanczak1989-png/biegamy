// Dwa lata zmieniającej się znajomości: praca, przeprowadzka, trener, cel, zainteresowania, sprzeczności, zapominanie i zgody.
// Zmyślone osoby, atrapa modelu, restart bazy przy każdym skoku w czasie. Sprawdza pamięć i kontekst, nie jakość żywego Haiku.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {temat,konczy,pytaODawne} from '../dusza/aktualnosc.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain3} from '../sports-brain/most3.mjs'
function swiat(t,cfg='dluga'){
  const dir=mkdtempSync(join(tmpdir(),'2l-')),s={czas:Date.parse('2025-01-08T17:00:00Z'),ciala:[]}
  s.start=()=>{s.app?.close();const z=zrodloSyntetyczne({dzis:new Date(s.czas).toISOString().slice(0,10),dniWstecz:200});s.app=lab({path:join(dir,'db'),now:()=>s.czas,source:z,ports:portySportsBrain3(z).ports,soul:dusza({konfiguracja:cfg}),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{s.ciala.push(b);return {text:'No i dobrze.',cost:0}}}})}
  s.start();t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.p=(k='filip')=>s.app.open(k)
  s.mow=async(text,{konto='filip',consent=true}={})=>{s.czas+=35000;const n=s.ciala.length,r=await s.p(konto).run({text,consent});r.k=s.ciala.length>n?s.ciala.at(-1).messages.map(m=>m.content).join('\n').replaceAll(text,''):'';return r}
  s.dnia=async iso=>{await s.p().finish();await s.p('kasia').finish();s.czas=Date.parse(iso+'T17:00:00Z');s.start()}
  s.wpis=(re,konto='filip')=>s.p(konto).memory.wykaz().wpisy.filter(w=>w.rodzaj!=='epizod'&&re.test(w.tresc))
  s.zgody=(konto='filip')=>{for(const z of ['trwala','kontekst','sport'])s.p(konto).memory.ustawZgode(z,true)}
  return s
}
for(const cfg of ['dluga','zwiezla'])test('dwa lata ('+cfg+'): zmiany odbierają aktualność, przeszłość wraca tylko na pytanie, zapomniane nie wraca, zgody rządzą każdym wpisem',async t=>{
  const s=swiat(t,cfg);s.zgody();s.zgody('kasia')
  // Styczeń 2025: poznanie.
  for(const z of ['mieszkam w Gdyni','pracuję jako introligator','moim trenerem jest Adam Wiosna','moim celem jest maraton w Poznaniu','lubię szachy','mój kot wabi się Zefir'])assert.match((await s.mow('Zapamiętaj, że '+z+'.')).text,/Zapamiętane/)
  await s.mow('Zapamiętaj, że mieszkam w Radomiu.',{konto:'kasia'})
  // Kwiecień: stara praca się skończyła, nowej jeszcze nie ma.
  await s.dnia('2025-04-10');let r=await s.mow('Zmieniłem pracę i jestem z tego zadowolony.')
  assert.equal(s.wpis(/introligator/)[0].aktualnosc,'nieaktualne')
  r=await s.mow('Czym się zajmuję zawodowo?');assert.doesNotMatch(r.k,/introligator/)
  await s.mow('Pracuję teraz jako bibliotekarz.');r=await s.mow('Kim jestem z zawodu?');assert.match(r.k,/bibliotekarz/);assert.doesNotMatch(r.k,/introligator/)
  // Sierpień: przeprowadzka powiedziana mimochodem. Nowa wersja trwa tak długo jak stara, bo tamtą rozmówca kazał zapamiętać.
  await s.dnia('2025-08-20');await s.mow('Przeprowadziłem się do Torunia.')
  assert.equal(s.wpis(/Gdyni/)[0].aktualnosc,'nieaktualne');assert.equal(s.wpis(/Toruni/)[0].wazne,'do odwołania')
  // Grudzień: trener i cel.
  await s.dnia('2025-12-05');await s.mow('Nie mam już trenera.');assert.equal(s.wpis(/Adam Wiosna/)[0].aktualnosc,'nieaktualne')
  await s.mow('Moim nowym trenerem jest Ewa Lis.');await s.mow('Odpuszczam maraton, za dużo na głowie.');await s.mow('Mój cel to dycha w Łodzi.')
  r=await s.mow('Kto jest moim trenerem i jaki mam cel?');assert.match(r.k,/Ewa Lis/);assert.match(r.k,/dycha w Łodzi/);assert.doesNotMatch(r.k,/Adam|Poznani/)
  // Marzec 2026: nowe zainteresowanie obok starego, a cudze zdanie i przypuszczenie niczego nie zmieniają.
  await s.dnia('2026-03-15');await s.mow('Zapamiętaj, że interesuję się minerałami.')
  for(const z of ['Kolega twierdzi, że mieszkam w Bydgoszczy.','Gdybym mieszkał w Krakowie, biegałbym nad Wisłą.','Chyba zmieniłem pracę za wcześnie.','Może pracuję jako tłumacz w innym życiu.'])await s.mow(z)
  assert.equal(s.wpis(/Toruni/)[0].aktualnosc,'aktualne');assert.equal(s.wpis(/bibliotekarz/)[0].aktualnosc,'aktualne');assert.equal(s.wpis(/Bydgoszcz|tłumacz/).length,0)
  assert.ok(s.wpis(/szachy/)[0]&&s.wpis(/minerał/)[0])
  // Przeszłość: tylko na pytanie, z datami i oznaczeniem.
  r=await s.mow('Gdzie mieszkam?');assert.match(r.k,/Toruni/);assert.doesNotMatch(r.k,/Gdyni/)
  r=await s.mow('A gdzie mieszkałem wcześniej?');assert.match(r.k,/Dawniej, już nieaktualne:\n- \(od [^)]*2025 do [^)]*\) Mieszkam w Gdyni/)
  // Wrzesień 2026: sprzeczna informacja. Nowsza wygrywa, starsza ma datę końca; powtórzenie odświeża.
  await s.dnia('2026-09-10');r=await s.mow('Co wiesz o mojej pracy?');await s.mow('Pracuję jako konserwator zabytków.')
  assert.equal(s.wpis(/bibliotekarz/)[0].aktualnosc,'nieaktualne');assert.equal(s.wpis(/konserwator/)[0].aktualnosc,'aktualne')
  r=await s.mow('Skąd jestem, gdzie teraz mieszkam?');assert.match(r.k,/dawno: mogło się zmienić\) .*Toruni/);assert.equal(s.wpis(/Toruni/)[0].aktualnosc,'do sprawdzenia')
  await s.mow('Zapamiętaj, że przeprowadziłem się do Torunia.');assert.equal(s.wpis(/Toruni/)[0].aktualnosc,'aktualne')
  // Zapomnienie obejmuje także dawne wersje i nie wraca po restarcie ani na pytanie o przeszłość.
  assert.match((await s.mow('Zapomnij o Gdyni.')).text,/Wyrzucam/);await s.dnia('2026-10-20');const n=s.ciala.length
  r=await s.mow('Gdzie mieszkałem wcześniej?');assert.doesNotMatch(JSON.stringify(s.ciala.slice(n).map(b=>b.messages)),/Gdyni/);assert.doesNotMatch(JSON.stringify(s.p().memory.eksport()),/Gdyni/)
  // Zgoda przy każdym wpisie: powiedziane bez zgody na model zostaje na komputerze.
  await s.mow('Zapamiętaj, że mój rower nazywa się Szafran.',{consent:false});const w=s.wpis(/Szafran/)[0];assert.equal(w.zgoda.model,false);assert.equal(w.zgoda.zapis,'trwala')
  r=await s.mow('Opowiedz coś o rowerach.');assert.doesNotMatch(r.k,/Szafran/)
  // Styczeń 2027: dwa lata. Każdy wpis ma źródło, datę, aktualność i zgodę; konta osobno.
  await s.dnia('2027-01-08')
  for(const x of s.p().memory.wykaz().wpisy){assert.ok(x.zrodlo&&x.od&&x.zmiana&&x.aktualnosc&&x.zgoda&&typeof x.zgoda.model==='boolean',x.tresc);if(x.aktualnosc==='nieaktualne')assert.ok(x.nieaktualneOd>x.od)}
  assert.equal(s.wpis(/Radomi/,'kasia').length,1);assert.equal(s.wpis(/Radomi/).length,0);assert.equal(s.wpis(/Toruni/,'kasia').length,0)
  s.p().memory.ustawZgode('kontekst',false);r=await s.mow('Opowiedz mi coś o kotach i trenerach.');assert.doesNotMatch(r.k,/Zefir|Ewa Lis|Toruni/)
})
test('jedna rzecz naraz tylko tam, gdzie to prawda: dwie prace, dwa koty i dwa hobby zostają obok siebie',async t=>{
  const s=swiat(t);s.zgody()
  for(const z of ['pracuję jako stolarz','dodatkowo pracuję jako ratownik','mój kot wabi się Zefir','lubię szachy','lubię kajaki'])await s.mow('Zapamiętaj, że '+z+'.')
  for(const re of [/stolarz/,/ratownik/,/Zefir/,/szachy/,/kajaki/])assert.equal(s.wpis(re)[0]?.aktualnosc,'aktualne',String(re))
  assert.equal(temat('Pracuję w niedzielę'),null);assert.equal(temat('Mieszkam z kotem'),null);assert.deepEqual(konczy('Czy zmieniłem pracę?'),[]);assert.deepEqual(pytaODawne('Gdzie pracuję?'),[])
})
test('pomyłka to nie zmiana: poprawiona wartość nie zostaje w dawnych; kosz i przywrócenie pamiętają, że wpis był dawny; potwierdzenie przywraca aktualność',async t=>{
  const s=swiat(t);s.zgody();const p=s.p().memory
  await s.mow('Zapamiętaj, że mieszkam w Gdyni.');await s.mow('Poprawka, mieszkam w Gdańsku.');assert.equal(s.wpis(/Gdyni/).length,0);assert.equal(s.wpis(/Gdańsk/)[0].aktualnosc,'aktualne')
  await s.mow('Przeprowadziłem się do Torunia.');const d=s.wpis(/Gdańsk/)[0];assert.equal(d.aktualnosc,'nieaktualne')
  p.usun(d.id);p.przywroc(d.id);assert.equal(s.wpis(/Gdańsk/)[0].aktualnosc,'nieaktualne')
  p.potwierdz(d.id);assert.equal(s.wpis(/Gdańsk/)[0].aktualnosc,'aktualne');assert.equal(s.wpis(/Toruni/)[0].aktualnosc,'nieaktualne')
})
test('tura, która przepadła, cofa także odebranie aktualności',async t=>{
  const s=swiat(t);s.zgody();await s.mow('Zapamiętaj, że pracuję jako stolarz.')
  const app=s.app;s.czas+=35000;const obietnica=s.p().run({text:'Zmieniłem pracę, pracuję jako szewc.',consent:true,present:async()=>false})
  s.p().cancel();await obietnica;assert.equal(app,s.app);assert.equal(s.wpis(/stolarz/)[0].aktualnosc,'aktualne');assert.equal(s.wpis(/szewc/).length,0)
})
