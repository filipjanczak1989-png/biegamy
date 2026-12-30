// Regresja RC XXI na ONE BUTTON III: czy informacja jest w kontekście modelu od razu, po pięciu dygresjach, po 30 minutach ciszy,
// po restarcie, po 29 dniach i na pytanie parafrazą.   node rc21-pamiec.mjs [dluga|krotka] [bez]
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {rmSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Dwanaście informacji, pytań i znaczników z probe.mjs oraz dwanaście parafraz z para.py (pakiet RC XXI Wicedyrektora), przepisane bez zmian.
const pairs=[["Mój rower nazywa się Kometa.", "Jak nazwałem rower?", "Kometa"], ["Moja gitara ma na imię Iskra.", "Jak nazwałem gitarę?", "Iskra"], ["Mój pies wabi się Korek.", "Jak wabi się mój pies?", "Korek"], ["Najbardziej lubię herbatę jaśminową.", "Jaka herbata mi smakuje?", "jaśminową"], ["Po pracy układam puzzle z widokiem na Tatry.", "Co przedstawiała moja układanka?", "Tatry"], ["Mój projekt nazywa się Latarnia.", "Jak się nazywa mój projekt?", "Latarnia"], ["W niedzielę jadę do Torunia.", "Gdzie będę w niedzielę?", "Torunia"], ["Jeśli chodzi o jazz, lubię Coltrane’a.", "Kogo lubię słuchać w jazzie?", "Coltrane"], ["Wczoraj kupiłem zielony telefon.", "Jaki kolor ma mój telefon?", "zielony"], ["Najbardziej lubię film Amadeusz.", "Który film najbardziej lubię?", "Amadeusz"], ["W sobotę piekę sernik.", "Co piekę w sobotę?", "sernik"], ["Kiedyś marzyłem o podróży do Japonii.", "Dokąd chciałem kiedyś pojechać?", "Japonii"]]
const para=['Jak się nazywa mój jednoślad?','Pamiętasz imię mojego instrumentu?','Powiedz, jak wołam psa.','Co lubię pić wieczorami?','Co jest na puzzlach?','Przypomnij nazwę projektu.','Jakie mam plany na weekend?','Kogo z muzyków jazzowych wymieniłem?','Jakiej barwy był ten telefon?','Co chętnie obejrzę w kinie?','Jakie ciasto zrobię na weekend?','Jaka podróż mi się marzyła?']
const cfg=process.argv[2]??'dluga',zgoda=process.argv[3]!=='bez'
let now=Date.parse('2026-12-01T09:00:00Z'),payload
const engine={model:'claude-haiku-5-5',live:false,ask:async b=>{payload=JSON.stringify(b.messages);return {text:'Opowiadaj dalej.',cost:0}}}
const plik=join(mkdtempSync(join(tmpdir(),'rc21-')),'lab.db')
const wynik={}
for(const mode of ['now','later','timeout','restart','29dni','parafraza','wszystkie12-parafraza']){
  let found=0,asked=0
  for(const [i,[fact,q,needle]] of pairs.entries()){
    rmSync(plik,{force:true})
    let app=lab({path:plik,engine,now:()=>now,soul:dusza({konfiguracja:cfg})}),r=app.open('filip')
    if(zgoda)for(const z of ['trwala','kontekst'])r.memory.ustawZgode(z,true)
    const turn=async t=>{payload=null;return r.run({text:t,consent:true,voice:true})}
    if(mode==='wszystkie12-parafraza')for(const [f] of pairs)await turn(f);else await turn(fact)
    if(mode==='later')for(const s of ['Co sądzisz o górach?','A o morzu?','Lubisz żagle?','Co myślisz o lesie?','Jak brzmi deszcz?'])await turn(s)
    if(mode==='timeout')now+=1800001
    if(['restart','29dni','parafraza','wszystkie12-parafraza'].includes(mode)){app.close();now+=mode==='restart'?3600000:29*864e5;app=lab({path:plik,engine,now:()=>now,soul:dusza({konfiguracja:cfg})});r=app.open('filip')}
    await r.run({text:mode.includes('parafraza')?para[i]:q,consent:true,voice:true}).then(()=>{})
    if(payload){asked++;if(payload.includes(needle))found++}
    app.close()
  }
  wynik[mode]=found+'/'+asked
}
console.log(cfg,zgoda?'za zgodą':'bez zgód',JSON.stringify(wynik))
