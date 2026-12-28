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
export function potwierdz(r,m){
 const w=wybierz(r)
 if(m?.sha!==w.sha||!kontrakt.porownaj(r,m).zgodne)throw Error('One nie odpowiada bieżącemu wydaniu')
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
export const info=start?{sha:start.w.sha,wersja:start.w.wersja,stan:start.w.stan,wyjatek:start.w.stan==='odrzucone'?start.r.wyjatek:'',kandydat:start.r.kandydat,rev:start.rev}:null
export function sprawdzBiezace(m){
 const {r}=snapshot()
 if(!start||start.r.biezace!==r.biezace)throw Error('Uruchom Centrum ponownie po zmianie wydania')
 return potwierdz(start.r,m)&&potwierdz(r,m)
}
export const stanKanalu=()=>snapshot().w.sha

if(process.argv[2]==='--sha'&&fileURLToPath(import.meta.url)===process.argv[1]){
 if(info)console.log(info.sha)
 else process.exitCode=1
}
