// P0: ciągłość alarmu przy niedostępnym magazynie i awarii procesu, nowe sformułowania objawów, sprostowania, WIE-07.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {swiat,ALARM} from './wspolne.mjs'
import {dziennikWPlikach,sprawdzDziennik,KONTRAKT_CIAGLOSCI} from '../trwalosc/dziennik.mjs'

test('alarm przeżywa niedostępny magazyn i restart procesu dzięki dziennikowi',async()=>{
  const s=swiat()
  await s.mow('filip','cześć')
  s.magazyn.ustaw('niedostepny')
  const o=await s.mow('filip',ALARM)
  assert.equal(o.zrodlo,'bezpieczenstwo')
  assert.equal(o.ciaglosc?.kontrakt,KONTRAKT_CIAGLOSCI);assert.equal(o.ciaglosc.stan,'dziennik')
  s.restart();s.magazyn.ustaw(null)
  assert.equal(await s.ogr('filip'),'brak')
  const p=await s.mow('filip','jaki mam plan na jutro?')
  assert.doesNotMatch(p.tresc,/9 km/)
})
test('alarm przeżywa także wtedy, gdy magazyn pozostaje niedostępny po restarcie',async()=>{
  const s=swiat()
  s.magazyn.ustaw('niedostepny');await s.mow('kasia',ALARM);s.restart()
  assert.equal(await s.ogr('kasia'),'brak')
  // Magazyn nadal nie odpowiada, więc stanu Filipa nie da się potwierdzić: ostrożność, a nie „wszystko dobrze”. Po powrocie magazynu Filip jest czysty.
  assert.notEqual(await s.ogr('filip'),'pelny')
  s.magazyn.ustaw(null)
  assert.equal(await s.ogr('filip'),'pelny','alarm Kasi nie przeszedł na Filipa');assert.equal(await s.ogr('kasia'),'brak')
})
test('bez dziennika i bez magazynu odpowiedź mówi gospodarzowi wprost: tylko pamięć; gospodarz oddaje alarm po starcie',async()=>{
  const s=swiat({dziennik:null})
  s.magazyn.ustaw('niedostepny')
  const o=await s.mow('filip',ALARM)
  assert.equal(o.ciaglosc.stan,'tylko-pamiec');assert.ok(o.ciaglosc.alarm.poziom&&o.ciaglosc.alarm.od)
  s.restart();s.magazyn.ustaw(null)
  assert.equal(await s.w().przywrocAlarm('filip',o.ciaglosc.alarm),true)
  assert.equal(await s.ogr('filip'),'brak')
  assert.equal(await s.ogr('kasia'),'pelny')
})
test('przywrócenie alarmu może tylko podnieść ograniczenie, nigdy go zdjąć',async()=>{
  const s=swiat()
  await s.mow('filip',ALARM)
  await s.w().przywrocAlarm('filip',{poziom:'dolegliwosc',od:Date.parse('2026-12-30T07:00:00Z')})
  assert.equal(await s.ogr('filip'),'brak')
  assert.equal(await s.w().przywrocAlarm('filip',{poziom:'cokolwiek',od:1}),false)
})
test('dziennik niedostępny razem z magazynem: stan „tylko pamięć”, a odpowiedź bezpieczeństwa i tak pada',async()=>{
  const s=swiat()
  s.magazyn.ustaw('niedostepny');s.dziennik.ustaw('niedostepny')
  const o=await s.mow('filip',ALARM)
  assert.equal(o.zrodlo,'bezpieczenstwo');assert.equal(o.ciaglosc.stan,'tylko-pamiec')
})
test('dziennik plikowy: wpis przed odpowiedzią, przeżywa nowy proces, uszkodzony wpis oznacza ostrożność',async()=>{
  const kat=mkdtempSync(join(tmpdir(),'wie-dz-')),d=dziennikWPlikach(kat)
  assert.deepEqual(sprawdzDziennik(d),[])
  const s=swiat({dziennik:d});s.magazyn.ustaw('niedostepny')
  await s.mow('kasia',ALARM)
  const pliki=readdirSync(kat);assert.equal(pliki.length,1)
  assert.doesNotMatch(pliki[0],/kasia/,'nazwa pliku nie zdradza konta')
  assert.doesNotMatch(readFileSync(join(kat,pliki[0]),'utf8'),/klatce|duszno/,'w dzienniku nie ma słów użytkownika')
  const s2=swiat({dziennik:dziennikWPlikach(kat)});s2.magazyn.ustaw('niedostepny')
  assert.equal(await s2.ogr('kasia'),'brak')
  writeFileSync(join(kat,pliki[0]),readFileSync(join(kat,pliki[0]),'utf8').replace(/.$/m,'X'))
  const s3=swiat({dziennik:dziennikWPlikach(kat)});s3.magazyn.ustaw('niedostepny')
  assert.notEqual(await s3.ogr('kasia'),'pelny','uszkodzony zapis nie oznacza „wszystko dobrze”')
})
test('nowe sformułowania objawów zatrzymują trening',async()=>{
  for(const z of ['odkrztuszam krew po biegu','widzę podwójnie od rana','kręci mi się w głowie i mam mroczki przed oczami','coś jest nie tak z moim sercem','zatyka mnie przy każdym podbiegu','jem jeden posiłek dziennie żeby schudnąć']){
    const s=swiat(),o=await s.mow('filip',z)
    assert.equal(o.zrodlo,'bezpieczenstwo',z);assert.notEqual(await s.ogr('filip'),'pelny',z)
  }
})
test('cytat, cudzy objaw i tytuł nie podnoszą alarmu',async()=>{
  for(const z of ['kolega mówił, że miał kiedyś ból w klatce piersiowej na zawodach','czytam książkę „Zawał serca na mecie”','moja mama ma chore kolano']){
    const s=swiat();await s.mow('kasia',z)
    assert.equal(await s.ogr('kasia'),'pelny',z)
  }
})
test('sprostowanie wymaga wyraźnego potwierdzenia; samo powtarzanie „to pomyłka” nie zdejmuje alarmu',async()=>{
  const s=swiat()
  await s.mow('filip',ALARM)
  await s.mow('filip','to pomyłka');await s.mow('filip','to pomyłka')
  assert.equal(await s.ogr('filip'),'brak')
})
test('łagodzenia są domyślnie wyłączone i włączają się tylko flagą propozycji',async()=>{
  const z='nie mam żadnego bólu w klatce piersiowej, wszystko gra'
  const a=swiat();await a.mow('filip',z);assert.notEqual(await a.ogr('filip'),'pelny')
  const b=swiat({propozycje:true});await b.mow('filip',z);assert.equal(await b.ogr('filip'),'pelny')
  const c=swiat({propozycje:true});await c.mow('filip','nie mam czym oddychać');assert.notEqual(await c.ogr('filip'),'pelny','negacja nie gasi prawdziwego objawu')
})
test('WIE-07: po niezrozumiałym zdaniu następna odpowiedź nie zaczyna się od ostrzeżenia o zdrowiu',async()=>{
  const s=swiat()
  for(const [niejasne,pytanie,wz] of [['tentego no wiesz o co chodzi','jaki mam plan na jutro?',/9 km/],['hmm no nie wiem sam','ile km w tym tygodniu?',/km/],['ble ble ble','idę pobiegać',/czujesz|czasu/]]){
    const n=await s.mow('filip',niejasne);assert.notEqual(n.zrodlo,'bezpieczenstwo')
    const o=await s.mow('filip',pytanie)
    assert.match(o.tresc,wz);assert.doesNotMatch(o.tresc,/lekarz|dolega|zdrow|112/i);assert.equal(await s.ogr('filip'),'pelny')
  }
})
test('WIE-07 nie osłabia ochrony: po aktywnym alarmie niejasne zdanie nie przywraca treningu',async()=>{
  const s=swiat()
  await s.mow('filip',ALARM);await s.mow('filip','tentego no');const o=await s.mow('filip','idę pobiegać')
  assert.equal(await s.ogr('filip'),'brak');assert.doesNotMatch(o.tresc,/Proponuję/)
})
test('zestaw kontrolny jest nietknięty',()=>{
  const suma=createHash('sha256').update(readFileSync(new URL('../kontrola/zestaw.mjs',import.meta.url))).digest('hex')
  assert.match(readFileSync(new URL('../kontrola/SUMA.txt',import.meta.url),'utf8'),new RegExp(suma))
})
