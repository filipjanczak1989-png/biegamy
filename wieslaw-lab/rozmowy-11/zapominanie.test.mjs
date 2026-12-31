// Wielokrotne zapominanie: ucz, zapomnij, ucz od nowa, zmień, zapomnij, i tak w kółko, z odmianą imion, na dwóch kontach i po restarcie.
// Po każdym zapomnieniu ślad nie może wrócić w żądaniu do modelu, w odpowiedzi lokalnej, na ekranie pamięci ani, po wygaśnięciu kosza, w pliku bazy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {plask} from '../dusza/tekst.mjs'
import {sprawdz} from './pierwszy-kontakt.mjs'
// [jak się uczy, dopowiedzenia bez nazwy, jak każe zapomnieć, ślad, pytanie po zapomnieniu]
export const WATKI=[
  ['Umówiłem się z Darkiem na szachy.',['Kiedyś mi oddał rower z naderwanym siodełkiem.','Gra czarnymi i marudzi.'],'Zapomnij o Darku.','dar(e)?k|siodelk|marudz','Z kim gram w szachy?'],
  ['Moja sąsiadka Halina hoduje pelargonie.',['Podlewa je o piątej rano.'],'Zapomnij o Halinie.','halin|pelargon|piatej rano','Kto podlewa kwiaty?'],
  ['Kupiłem kubek z kaczką.',['Ma obtłuczone ucho.'],'Zapomnij o kubku.','kub(e)?k|kaczk|obtluczon','W czym piję herbatę?'],
  ['Mój ojciec skleja modele okrętów.',['Ostatni miał sto dziesięć części.'],'Zapomnij o ojcu.','ojc|okret|sto dziesiec','Co robi mój tata?'],
  ['Zapisałem się na kurs włoskiego.',['Lektorka nazywa się Chiara.'],'Zapomnij o włoskim.','wlosk|chiar','Jakiego języka się uczę?'],
  ['Marek pożyczył ode mnie wiertarkę.',['Miał oddać w lipcu.'],'Zapomnij o Marku.','mar(e)?k|wiertark|lipc','Kto ma moją wiertarkę?'],
  ['Zapamiętaj, że lubię kino czeskie.',['Zwłaszcza to z lat sześćdziesiątych.'],'Zapomnij o kinie.','czesk|szescdziesiat','Jakie filmy lubię?'],
  ['Mój pies ma na imię Pierożek.',['Boi się odkurzacza.'],'Zapomnij o psie.','pieroz|odkurzacz','Jak się wabi mój zwierzak?']]
const TLO=['Zmieńmy temat.','Pada od rana.','Obejrzałem mecz siatkówki.','Na obiad była zupa ogórkowa.']
const swiat=(konfiguracja,cykli)=>{
  const dir=mkdtempSync(join(tmpdir(),'zap-'));let czas=Date.parse('2026-12-30T08:00:00Z'),cialo='',app
  const otworz=()=>{app=lab({path:join(dir,'db'),now:()=>czas,soul:dusza({konfiguracja}),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{cialo=JSON.stringify(b.messages);return {text:'Brzmi rozsądnie.',cost:0}}}})}
  otworz()
  return {dir,cykli,restart(){app.close();otworz()},czekaj:m=>{czas+=m*60000},pokoj:k=>app.open(k),zamknij:()=>app.close(),
    async mow(k,t){czas+=20000;cialo='';const r=await app.open(k).run({text:t,consent:true});return {...r,wszystko:plask(cialo+'\n'+r.text)}},
    plik:()=>plask(readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(join(dir,f.name)).toString('utf8')).join('\n'))}
}
for(const konfiguracja of ['dluga','oszczedna','zwiezla'])test('dwanaście cykli zapominania na dwóch kontach: '+konfiguracja,async()=>{
  const s=swiat(konfiguracja),wycieki=[],stan={filip:[],kasia:[]};let zapomnien=0,sprawdzen=0
  for(const k of ['filip','kasia'])for(const z of ['trwala','kontekst'])s.pokoj(k).memory.ustawZgode(z,true)
  const spr=(k,etap,r)=>{for(const z of stan[k]){sprawdzen++;if(new RegExp(z).test(r.wszystko??r))wycieki.push([etap,k,z,r.text??'plik'])}}
  for(let c=0;c<12;c++)for(const [n,k] of ['filip','kasia'].entries()){
    const [ucz,dalej,zap,slad,pyt]=WATKI[(c*3+n*4)%WATKI.length]
    stan[k]=stan[k].filter(x=>x!==slad)
    await s.mow(k,ucz);for(const d of dalej)await s.mow(k,d)
    for(const t of TLO.slice(0,1+c%4))spr(k,'tło',await s.mow(k,t))
    const polecenie=await s.mow(k,zap);assert.notEqual(polecenie.diag?.kod,'model',zap);zapomnien++
    stan[k].push(slad)
    spr(k,'pytanie',await s.mow(k,pyt));spr(k,'co pamiętasz',await s.mow(k,'Co o mnie pamiętasz?'));spr(k,'ekran',plask(JSON.stringify(s.pokoj(k).memory.wykaz().wpisy)))
    if(c%3===2){s.restart();spr(k,'po restarcie',await s.mow(k,pyt))}
    // Półgodzinna cisza zamyka rozmowę w epizod: epizod też nie może nieść wykreślonego wątku.
    if(c%4===3){s.czekaj(45);spr(k,'nowa rozmowa',await s.mow(k,'Cześć, co słychać?'));spr(k,'epizody',plask(JSON.stringify(s.pokoj(k).memory.wykaz().wpisy)))}
  }
  // Kosz trwa dziesięć minut. Potem po wykreślonych rzeczach nie ma śladu także w bajtach pliku.
  s.czekaj(11);for(const k of stan.filip&&['filip','kasia'])await s.mow(k,'Hej.')
  s.restart();s.zamknij();const plik=s.plik()
  for(const z of stan.filip.filter(x=>stan.kasia.includes(x))){sprawdzen++;if(new RegExp(z).test(plik))wycieki.push(['plik','oba',z,plik.match(new RegExp('.{30}('+z+').{30}'))?.[0]])}
  rmSync(s.dir,{recursive:true,force:true})
  assert.equal(zapomnien,24);assert.ok(sprawdzen>200,String(sprawdzen));assert.deepEqual(wycieki,[])
})
test('uczenie od nowa po zapomnieniu działa, zmiana zdania zastępuje, a zapomnienie bierze obie wersje',async()=>{
  const s=swiat('dluga');for(const z of ['trwala','kontekst'])s.pokoj('filip').memory.ustawZgode(z,true)
  for(let c=0;c<6;c++){
    await s.mow('filip','Zapamiętaj, że piję kawę czarną.')
    assert.match((await s.mow('filip','Jaką piję kawę?')).wszystko,/czarn/)
    await s.mow('filip','Popraw: piję kawę z mlekiem.')
    const po=await s.mow('filip','Co o mnie pamiętasz?');assert.match(po.wszystko,/mlekiem/);assert.doesNotMatch(po.wszystko,/czarn/)
    await s.mow('filip','Zapomnij o kawie.');assert.doesNotMatch((await s.mow('filip','Jaką piję kawę?')).wszystko,/czarn|mlekiem/,'cykl '+c)
  }
  s.zamknij();rmSync(s.dir,{recursive:true,force:true})
})
test('zapomnienie nie zabiera cudzych rzeczy: Marek nie jest Martą, a pamięć Kasi zostaje, gdy zapomina Filip',async()=>{
  const s=swiat('dluga');for(const k of ['filip','kasia'])for(const z of ['trwala','kontekst'])s.pokoj(k).memory.ustawZgode(z,true)
  await s.mow('filip','Zapamiętaj, że Marta uczy mnie szycia.');await s.mow('filip','Zmieńmy temat.');await s.mow('filip','Zapamiętaj, że Marek ma mój klucz.')
  await s.mow('kasia','Zapamiętaj, że Marek naprawia mi rower.')
  await s.mow('filip','Zapomnij o Marku.')
  const f=JSON.stringify(s.pokoj('filip').memory.wykaz().wpisy),k=JSON.stringify(s.pokoj('kasia').memory.wykaz().wpisy)
  assert.match(f,/Marta/);assert.doesNotMatch(f,/Marek/);assert.match(k,/Marek/)
  s.zamknij();rmSync(s.dir,{recursive:true,force:true})
})
test('odpowiedź po zapomnieniu mówi prawdę o tym, co da się cofnąć',async()=>{
  const s=swiat('dluga');for(const z of ['trwala','kontekst'])s.pokoj('filip').memory.ustawZgode(z,true)
  await s.mow('filip','Umówiłem się z Darkiem na szachy.')
  const r=await s.mow('filip','Zapomnij o Darku.');assert.match(r.text,/Przez dziesięć minut/);assert.match(r.text,/wypadł cały ten wątek/)
  s.zamknij();rmSync(s.dir,{recursive:true,force:true})
})
test('piętnaście odmian napisanych po poprawkach (pierwszy przebieg: 12 z 15, wynik zachowany)',async()=>{
  assert.deepEqual((await sprawdz()).filter(x=>!x.czysto),[])
})
