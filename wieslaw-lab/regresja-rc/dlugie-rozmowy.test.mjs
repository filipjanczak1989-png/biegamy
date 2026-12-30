// Długie rozmowy syntetyczne: dni, tygodnie i miesiące, z restartami, zmianą zgód i dwoma kontami. Zmyślone dane; bez modelu i bez mikrofonu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain} from '../sports-brain/most.mjs'
const DZIEN=864e5,POGADUSZKI=['Wczoraj oglądałem stary film o pociągach.','Sąsiad kupił sobie perkusję.','Czytam książkę o wyprawach polarnych.','Zepsuł mi się czajnik.','Brat namawia mnie na wyjazd w góry.','Zrobiłem wczoraj pierogi z kaszą.','Myślę o tym, żeby nauczyć się grać na ukulele.','Kolega z pracy ciągle opowiada o swoim ogródku.']
function swiat(t,cfg){
  const dir=mkdtempSync(join(tmpdir(),'dlugie-')),s={czas:Date.parse('2026-09-01T16:00:00Z'),ciala:[]}
  const engine={model:'claude-haiku-5-5',live:false,ask:async b=>{s.ciala.push(b);return {text:/^refleksja/.test(String(b.system).slice(0,40))?'{"epizod":"","wpisy":[]}':'No i dobrze.',cost:0}}}
  s.start=()=>{s.app?.close();const z=zrodloSyntetyczne();s.app=lab({path:join(dir,'db'),engine,now:()=>s.czas,source:z,ports:portySportsBrain(z).ports,soul:dusza({konfiguracja:cfg})})}
  s.start();t.after(()=>{s.app.close();rmSync(dir,{recursive:true,force:true})})
  s.p=(k='filip')=>s.app.open(k)
  s.zgody=(k='filip',l=['trwala','kontekst','sport'])=>{for(const z of l)s.p(k).memory.ustawZgode(z,true)}
  s.mow=async(text,k='filip',o={})=>{s.czas+=35000;const n=s.ciala.length,r=await s.p(k).run({text,voice:true,consent:true,...o});r.wyslane=s.ciala.length>n?JSON.stringify(s.ciala.at(-1).messages):'';return r}
  s.pogadaj=async(n,k='filip')=>{for(let i=0;i<n;i++)await s.mow(POGADUSZKI[i%POGADUSZKI.length],k)}
  // Koniec spotkania, przerwa w dniach i restart procesu: wszystko, co ma przetrwać, musi wrócić z dysku.
  s.przerwa=async dni=>{await s.p('filip').finish();await s.p('kasia').finish();s.czas+=dni*DZIEN;s.start()}
  return s
}
for(const cfg of ['dluga','oszczedna','krotka'])test('trzy miesiące rozmów ('+cfg+'): fakty polecone wprost, poprawki i zmiana zdania wracają po restartach; wpisy wywnioskowane wygasają po 90 dniach; konta się nie mieszają',async t=>{
  const s=swiat(t,cfg);s.zgody();s.zgody('kasia')
  await s.mow('Zapamiętaj, że mój pies wabi się Karmel.');await s.mow('Zapamiętaj, że pracuję nad projektem Perkoz.');await s.mow('Mój rower nazywa się Szafran.');await s.mow('W sobotę jadę do Sopotu na koncert.')
  await s.mow('Zapamiętaj, że mój kot wabi się Zefir.','kasia');await s.pogadaj(8);await s.przerwa(1)
  await s.pogadaj(14);await s.mow('Poprawka, mój pies wabi się Korek.');await s.mow('Zmieniłem zdanie, w sobotę jadę do Gdyni, nie do Sopotu.');await s.pogadaj(14);await s.przerwa(7)
  let r=await s.mow('Jak wabi się mój pies?');assert.match(r.wyslane,/Korek/,cfg);assert.doesNotMatch(r.wyslane,/Karmel/,cfg)
  r=await s.mow('Dokąd jadę w sobotę?');assert.match(r.wyslane,/Gdyni/);assert.doesNotMatch(r.wyslane,/Sopotu/)
  r=await s.mow('Jak nazwałem rower?');assert.match(r.wyslane,/Szafran/)
  r=await s.mow('Jak wabi się mój kot?','kasia');assert.match(r.wyslane,/Zefir/);assert.doesNotMatch(r.wyslane,/Korek|Perkoz|Szafran|Gdyni/)
  r=await s.mow('Nad jakim projektem pracuję?');assert.doesNotMatch(r.wyslane,/Zefir/)
  await s.pogadaj(30);await s.przerwa(30);await s.pogadaj(30);await s.przerwa(60)
  // Dzień 98: polecone wprost i poprawione zostają, wywnioskowany z rozmowy rower wygasł (retencja 90 dni, chyba że ktoś go potwierdzi na ekranie pamięci).
  r=await s.mow('Jak wabi się mój pies?');assert.match(r.wyslane,/Korek/,cfg)
  r=await s.mow('Nad jakim projektem pracuję?');assert.match(r.wyslane,/Perkoz/,cfg)
  r=await s.mow('Jak nazwałem rower?');assert.doesNotMatch(r.wyslane,/Szafran/,cfg)
  const wszystko=JSON.stringify(s.ciala.map(b=>[b.system,b.messages]))
  assert.equal(s.p('kasia').memory.wykaz().wpisy.some(w=>/Korek|Perkoz/.test(w.tresc)),false)
  assert.ok(s.ciala.length>100,String(s.ciala.length));assert.doesNotMatch(wszystko,/Karmel.{0,400}Zefir.{0,40}Kasia/)
})
test('zgody w długiej rozmowie: wyłączony kontekst zatrzymuje wspomnienia od następnej tury, wpis powiedziany bez zgody na model zostaje lokalny przez miesiące i restarty, a cofnięta zgoda sportowa zasłania wcześniejszą odpowiedź One',async t=>{
  const s=swiat(t,'dluga');s.zgody()
  await s.mow('Zapamiętaj, że mój pies wabi się Korek.')
  await s.mow('Zapamiętaj, że moja siostra ma na imię Hortensja.','filip',{consent:false})
  await s.pogadaj(6);await s.przerwa(14)
  let r=await s.mow('Co u mnie słychać w domu?');assert.match(r.wyslane,/Korek/);assert.doesNotMatch(r.wyslane,/Hortensj/)
  s.p().memory.ustawZgode('kontekst',false)
  r=await s.mow('A jak wabi się mój pies?');assert.doesNotMatch(r.wyslane,/Korek/)
  s.p().memory.ustawZgode('kontekst',true);await s.przerwa(40)
  r=await s.mow('Jak ma na imię moja siostra?');assert.doesNotMatch(JSON.stringify(s.ciala),/Hortensj/);assert.match(r.text,/Hortensj/)
  await s.mow('Co mam jutro?');const plan=s.p().memory.wykaz()
  r=await s.mow('Opowiedz mi coś o starych płytach.');const zPlanem=r.wyslane
  s.p().memory.ustawZgode('sport',false)
  r=await s.mow('A o starych rowerach?')
  assert.match(r.wyslane,/Tę odpowiedź podałem lokalnie/);assert.doesNotMatch(r.wyslane,/ km/)
  assert.match(zPlanem,/ km|bieg|wolne/i)
  // Świadome udostępnienie na ekranie pamięci odblokowuje wpis; dopiero wtedy może pojechać do modelu.
  const w=s.p().memory.wykaz().wpisy.find(x=>/Hortensj/.test(x.tresc));assert.equal(w.lokalne,true)
  s.p().memory.udostepnij(w.id,true)
  r=await s.mow('Jak ma na imię moja siostra?');assert.match(r.wyslane,/Hortensj/)
  void plan
})
test('otwarta sprawa po terminie: Wiesław może raz zapytać, jak poszło, i nie wraca do tego w każdej kolejnej rozmowie',async t=>{
  const s=swiat(t,'dluga');s.zgody()
  await s.mow('W sobotę jadę do Sopotu na koncert.');await s.pogadaj(3)
  const zPrzypomnieniem=[]
  for(let i=0;i<5;i++){await s.przerwa(7);const r=await s.mow('Cześć, to znowu ja.');zPrzypomnieniem.push(/termin już minął/.test(r.wyslane));await s.pogadaj(2)}
  assert.ok(zPrzypomnieniem[0],'pierwsza rozmowa po terminie');assert.ok(zPrzypomnieniem.filter(Boolean).length<=2,JSON.stringify(zPrzypomnieniem))
  assert.equal(zPrzypomnieniem.at(-1),false)
})
