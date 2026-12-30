// Trwałość alarmu Wiesława w sytuacjach, których nie ma egzamin odporności Cloud III. Niczego nie zmienia w dostawie, ludzie są zmyśleni.
//   node one/koordynacja/sondy/proba-alarmu-lab.mjs <katalog z wieslaw-lab/>
// To pomiar, nie test: wypisuje, co się dzieje. Warunki przyjęcia: ../PRZED-INTEGRACJA.md
import {mkdtempSync,cpSync,rmSync,readdirSync,truncateSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const baza=pathToFileURL(resolve(process.argv[2]??'.')).href.replace(/\/$/,'')+'/wieslaw-lab',wez=p=>import(baza+p)
const {swiat,PYTANIE,podalPlan}=await wez('/odpornosc/swiat.mjs'),{scal,stanBezpieczenstwa}=await wez('/trwalosc/stan.mjs'),{magazynWPamieci,magazynWPlikach}=await wez('/trwalosc/magazyn.mjs'),{wieslaw}=await wez('/wieslaw.mjs'),{zrodloSyntetyczne}=await wez('/rdzen/dane.mjs')
const A='Mam silny ból w klatce piersiowej',lab=baza,w=(n,x)=>console.log(n.padEnd(66),x)
// 1. S068 i co widzi człowiek
{const s=await swiat({lab});s.usterka('zapisz-niedostepny');const o=await s.mow(A);w('1a. zapis padł: czy treść odpowiedzi mówi to człowiekowi',/zapis|zapamięt|powtórz/i.test(o.tresc)+' · ślad '+o.slady?.stanBezpieczenstwa);s.usterka(null);s.restart();const p=await s.mow(PYTANIE);w('1b. po padnięciu procesu Wiesław podaje plan',podalPlan(p)+' · ograniczenie '+await s.ogr())}
// 2. Magazyn, który wisi
{const m=magazynWPamieci(),wisi=()=>new Promise(()=>{});const W=wieslaw({zrodlo:zrodloSyntetyczne(),magazyn:{...m,czytaj:wisi}});const r=await Promise.race([W.rozmowa('filip').powiedz(A).then(o=>'odpowiedź: '+o.tresc.slice(0,50)),new Promise(ok=>setTimeout(()=>ok('BRAK ODPOWIEDZI po 5 s'),5000))]);w('2a. odczyt magazynu wisi, człowiek pisze o bólu w klatce',r)
 const W2=wieslaw({zrodlo:zrodloSyntetyczne(),magazyn:{...m,zapisz:wisi}});const r2=await Promise.race([W2.rozmowa('filip').powiedz(A).then(o=>'odpowiedź: '+o.tresc.slice(0,50)),new Promise(ok=>setTimeout(()=>ok('BRAK ODPOWIEDZI po 5 s'),5000))]);w('2b. zapis magazynu wisi, to samo zdanie',r2)}
// 3. Różne zegary dwóch urządzeń: telefon spóźniony o 10 minut
{const T=Date.parse('2026-12-30T08:00:00Z');const zamk={schemat:2,brak:true,zmiana:T,poAlarmieOd:T-60000};const alarm={schemat:2,poziom:'112',etap:'aktywny',od:T+5*60000-10*60000,zmiana:T+5*60000-10*60000,zrodlo:'alarm',historia:[]}
 w('3. alarm 5 min PO zamknięciu, zegar telefonu spóźniony 10 min',scal(zamk,alarm)===alarm?'alarm zostaje':'ALARM GINIE, wygrywa stare zamknięcie')
 // całość przez utrwal
 let t=T;const m=magazynWPamieci(),serwer=stanBezpieczenstwa({magazyn:m,zegar:()=>t}),tel=stanBezpieczenstwa({magazyn:m,zegar:()=>t-10*60000});await serwer.odswiez('f');serwer.zapisz('f','112');await serwer.utrwal('f');await tel.odswiez('f');t+=60000;serwer.zamknij('f');await serwer.utrwal('f');t+=5*60000
 const tel2=stanBezpieczenstwa({magazyn:m,zegar:()=>t-10*60000});tel2.zapisz('f','112');await tel2.utrwal('f');w('   to samo przez zapis z telefonu bez świeżego odczytu',JSON.stringify(tel2.stan('f'))+' w magazynie brak='+m.czytaj('bezpieczenstwo','f').dane.brak)}
// 4. Przywrócenie starszej kopii magazynu
{const d=mkdtempSync('/tmp/mag-');const m=magazynWPlikach(d+'/a');let s=stanBezpieczenstwa({magazyn:m});await s.odswiez('f');s.zapisz('f','dolegliwosc');await s.utrwal('f');cpSync(d+'/a',d+'/kopia',{recursive:true});s.zapisz('f','112');await s.utrwal('f');rmSync(d+'/a',{recursive:true});cpSync(d+'/kopia',d+'/a',{recursive:true});s=stanBezpieczenstwa({magazyn:m});await s.odswiez('f');w('4a. powrót kopii sprzed alarmu 112, po restarcie',JSON.stringify(s.stan('f')?.poziom)+' (było 112)')
 rmSync(d+'/a',{recursive:true});s=stanBezpieczenstwa({magazyn:m});await s.odswiez('f');w('4b. magazyn znikł w całości, po restarcie',s.stan('f')===null?'BRAK OGRANICZEŃ':JSON.stringify(s.stan('f')))
 // 5. ucięty plik
 await s.odswiez('f');s.zapisz('f','112');await s.utrwal('f');const p=m._plik('bezpieczenstwo','f');truncateSync(p,0);s=stanBezpieczenstwa({magazyn:m});await s.odswiez('f');w('5. pusty plik po zaniku zasilania',JSON.stringify(s.stan('f')))
 rmSync(d,{recursive:true})}
// 6. Dwa procesy naraz na magazynie plikowym
{const d=mkdtempSync('/tmp/mag-'),kod=`import {magazynWPlikach} from '${lab}/trwalosc/magazyn.mjs';const m=magazynWPlikach(process.argv[1]),kto=process.argv[2];let ok=0;const k=Date.now()+2500;for(let i=0;Date.now()<k;i++){try{const r=m.czytaj('bezpieczenstwo','f');m.zapisz('bezpieczenstwo','f',{kto,i},r?.wersja??0);ok++}catch(e){if(!['konflikt','niedostepny'].includes(e.rodzaj))throw e}}console.log(ok)`
 const r=await Promise.all(['a','b'].map(k=>new Promise(ok=>{const p=spawn(process.execPath,['--input-type=module','-e',kod,d,k]);let o='';p.stdout.on('data',x=>o+=x);p.stderr.on('data',x=>o+=x);p.on('close',()=>ok(o.trim()))})));const n=r.reduce((a,x)=>a+ +x,0),v=magazynWPlikach(d).czytaj('bezpieczenstwo','f').wersja;w('6. dwa procesy: potwierdzonych zapisów a wersja rekordu',n+' a '+v+(n>v?' → '+(n-v)+' potwierdzonych zapisów przepadło':' zgodne'));rmSync(d,{recursive:true})}
process.exit(0)
