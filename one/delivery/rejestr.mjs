import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'

export const ref='refs/remotes/origin/codex/claudius-master-integration'
export const repo=fileURLToPath(new URL('../../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd:repo,windowsHide:true,timeout:8000,stdio:['ignore','pipe','ignore']})
const plik=(rev,nazwa)=>git('show',rev+':one/koordynacja/'+nazwa)
const rewizja=()=>git('rev-parse','--verify',ref+'^{commit}').toString().trim()
const skrot=b=>createHash('sha256').update(b).digest('hex')
// Weryfikator przejrzany na ea8fa7f4. Zmiana kodu wymaga przeglądu, zmiana danych nie.
const kontrola='d28738807c18e084d4c9938ecb866b521043da889c9ab3228ddd4b641c252395'
let kontrakt
export function wybierz(r){
 if(!kontrakt||kontrakt.sprawdzRejestr(r).length)throw Error('Sprawdź rejestr wydań')
 const w=r.wydania.find(x=>x.sha===r.biezace)
 const wyjatek=w.stan==='odrzucone'&&typeof r.wyjatek==='string'&&r.wyjatek.trim()
 if(typeof w.sha!=='string'||w.stan!=='dopuszczone'&&!wyjatek)throw Error('Brak wydania do uruchomienia')
 return w
}
export function potwierdz(r,m,kandydat=false){
 const obecne=wybierz(r)
 const w=kandydat?r.wydania.find(x=>x.sha===r.kandydat):obecne
 if(!w||kandydat&&w.sha===obecne.sha)throw Error('Brak odrębnego kandydata')
 if(m?.sha!==w.sha||!kontrakt.porownaj(r,m).zgodne)throw Error('One nie odpowiada wybranemu wydaniu')
 return true
}
function snapshot(){
 const rev=rewizja()
 if(skrot(plik(rev,'wydanie.mjs'))!==kontrola)throw Error('Nowy kontrakt wymaga przeglądu')
 const r=JSON.parse(plik(rev,'REJESTR-WYDAN.json'))
 const w=wybierz(r)
 return {r,w,rev}
}
let start
try{
 const kod=plik(rewizja(),'wydanie.mjs')
 if(skrot(kod)!==kontrola)throw Error()
 kontrakt=await import('data:text/javascript;base64,'+kod.toString('base64'))
 start=snapshot()
}catch{ /* Bez zweryfikowanego rejestru pozostaje tylko jawne archiwum. */ }
export const info=start?{sha:start.w.sha,wersja:start.w.wersja,stan:start.w.stan,wyjatek:start.w.stan==='odrzucone'?start.r.wyjatek:'',kandydat:start.r.kandydat,lista:start.r.wydania.map(({sha,wersja,stan,odbior})=>({sha,wersja,stan,wynik:odbior?.wynik})),rev:start.rev}:null
export function sprawdzBiezace(m,kandydat=false){
 const {r}=snapshot()
 if(!start||JSON.stringify(start.r)!==JSON.stringify(r))throw Object.assign(Error('Rejestr wydań zmienił się. Po zakończeniu pracy uruchom Centrum ponownie.'),{code:'REJESTR'})
 return potwierdz(start.r,m,kandydat)&&potwierdz(r,m,kandydat)
}
export const stanKanalu=()=>{
 const {r}=snapshot()
 return JSON.stringify(start?.r)===JSON.stringify(r)?r.biezace:'zmiana'
}

if(process.argv[2]==='--sha'&&fileURLToPath(import.meta.url)===process.argv[1]){
 if(info?.kandydat)console.log(info.kandydat)
 else process.exitCode=1
}
