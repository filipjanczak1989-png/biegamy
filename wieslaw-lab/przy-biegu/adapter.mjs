// Dokłada rozmowę do KOPII One. Oryginału nie dotyka. Każda zmiana ma dokładnie jedno miejsce w pliku: gdy się nie zgadza, nic nie powstaje.
// node adapter.mjs <One> <nowy katalog> albo --latka, żeby dostać zmiany jako tekst dla Klaudiusza I. Wyłączenie: zwykłe One bez tego kroku.
import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const TU=dirname(fileURLToPath(import.meta.url))
const WSPOLNE=['okresy','jezyk','lokalne','tempo','rozpoznanie']
// domPrzelacznik: wszystko zależy od data-dom, czyli prywatnego One. Publiczna strona zostaje bez zmian.
export const ZMIANY=[
  ['one/pierwsze.mjs',"const nazwy=[DOM,'Trening',...(trasy.includes(CHAT)?[CHAT]:[]),LUDZIE,'Ja']",`const wl=k.rola==='zawodnik'&&document.documentElement.hasAttribute('data-dom')&&!trasy.includes(CHAT)
 // Wiesław jest dodatkiem: gdy moduł się nie wczyta, reszta One działa dalej.
 const otworzWiecha=async wybrany=>{
   try{const mod=await import('/wiechu/wiechu.mjs');if(!signal.aborted)mod.rozmowa({api,k,signal,wybrany})}
   catch{if(!signal.aborted)alert('Wiesław jest chwilowo niedostępny. Dziennik działa dalej.')}
 }
 if(wl)document.addEventListener('one-wiechu',e=>{if(!e.detail?.sam)void otworzWiecha(e.detail)},{signal})
 const nazwy=[DOM,'Trening',...(wl||trasy.includes(CHAT)?[CHAT]:[]),LUDZIE,'Ja']`],
  ['one/pierwsze.mjs',"const b=btn(nav,'',()=>idz(n==='Trening'?PLAN:n))","const b=btn(nav,'',()=>wl&&n===CHAT?otworzWiecha():idz(n==='Trening'?PLAN:n))"],
  ['one/sport-science/panel-biegu.mjs',"  const gotowe=otwarty?zapytaj(PYTANIE):null",`  // Opcjonalny Wiesław. Bez api (sam plik) moduł wczytuje się od razu, więc rozmowa działa potem bez internetu.
  if(!zakres.cel&&w.grupa==='bieg'&&globalThis.document?.documentElement.hasAttribute('data-dom')){
    const detail={wpis,pokaz,odtworz,plik:async()=>typeof przebieg==='function'?await przebieg():przebieg??(api?await trzymanyPrzebieg(api,wpis):null)},sam=!api||!zDziennika,modul=sam?import('/wiechu/wiechu.mjs').catch(()=>null):null
    przycisk(naglowek,'Zapytaj Wiesława o ten bieg',async()=>{
      if(!sam)return void document.dispatchEvent(new CustomEvent('one-wiechu',{detail}))
      const m=await modul??await import('/wiechu/wiechu.mjs').catch(()=>null)
      if(!m){miejsce.replaceChildren();return void el(miejsce,'p','Wiesław jest chwilowo niedostępny. Analiza biegu działa dalej.','uwaga')}
      if(!b.isConnected)return
      const stop=new AbortController,widok=new MutationObserver(()=>{if(!b.isConnected){widok.disconnect();stop.abort()}})
      widok.observe(document.body,{childList:true,subtree:true})
      m.rozmowa({api:null,signal:stop.signal,wybrany:detail})
    })
  }
  const gotowe=otwarty?zapytaj(PYTANIE):null`],
  // Tylko potrzebne przy serwerze One bez bramki Wicedyrektora: adresy /wiechu/ z katalogu one/wiechu i pięciu wspólnych plików.
  ['one/serwer.mjs',"podstawowe.set('/pierwsze.mjs','pierwsze.mjs')",`podstawowe.set('/pierwsze.mjs','pierwsze.mjs')
// Opcjonalny Wiesław przy biegu. Brak tych plików nie zatrzymuje serwera.
for(const n of ['wiechu.mjs','wiechu.css'])podstawowe.set('/wiechu/'+n,'wiechu/'+n)
for(const n of [${WSPOLNE.map(x=>"'"+x+"'").join(',')}])podstawowe.set('/wiechu/'+n+'.mjs','czeslaw/'+n+'.mjs')`]]
export function dopasuj(one){
  const pliki=new Map
  for(const [p,stare,nowe] of ZMIANY){const t=pliki.get(p)??readFileSync(join(one,p),'utf8');if(t.split(stare).length!==2)throw Error('Niezgodne wejście: '+p);pliki.set(p,t.replace(stare,()=>nowe))}
  return pliki
}
export function zaloz(one,cel){
  one=resolve(one);cel=resolve(cel)
  if(existsSync(cel))throw Error('Katalog docelowy już istnieje.')
  if(cel.startsWith(one))throw Error('Kopia musi leżeć poza One.')
  const pliki=dopasuj(one);mkdirSync(cel,{recursive:true});cpSync(one,cel,{recursive:true,filter:p=>!/[\\/](?:\.git|node_modules)$/.test(p)})
  for(const [p,t] of pliki)writeFileSync(join(cel,p),t)
  mkdirSync(join(cel,'one/wiechu'),{recursive:true})
  for(const n of ['wiechu.mjs','wiechu.css'])writeFileSync(join(cel,'one/wiechu',n),readFileSync(join(TU,'gotowe',n)))
  return {cel,zmienione:[...pliki.keys()],dodane:['one/wiechu/wiechu.mjs','one/wiechu/wiechu.css']}
}
export function latka(one){
  const d=mkdtempSync(join(tmpdir(),'latka-'))
  try{for(const [p,t] of dopasuj(one))for(const [s,x] of [['a',readFileSync(join(one,p),'utf8')],['b',t]]){mkdirSync(dirname(join(d,s,p)),{recursive:true});writeFileSync(join(d,s,p),x)}
    return spawnSync('git',['diff','--no-index','--no-prefix','a','b'],{cwd:d,encoding:'utf8'}).stdout}finally{rmSync(d,{recursive:true,force:true})}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [one,cel]=process.argv.slice(2);if(!one||!cel){console.error('node adapter.mjs <One> <nowy katalog> albo node adapter.mjs <One> --latka');process.exit(2)}
  try{cel==='--latka'?process.stdout.write(latka(one)):console.log(JSON.stringify(zaloz(one,cel)))}catch(e){console.error(e.message);process.exit(1)}
}
