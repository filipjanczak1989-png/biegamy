// Odsłuch tylko publicznych próbek po kliknięciu. Normalizator pochodzi z One.
import {execFileSync} from 'node:child_process'
import {freemem, tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdtempSync,writeFileSync,statfsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {info,repo} from './rejestr.mjs'

const git=(...args)=>execFileSync('git',args,{cwd:repo,windowsHide:true,stdio:'pipe',timeout:8000})
const wzorce=['8,2 km','7,31 km','5,05 km','21,0975 km','42,195 km','4:35 min/km','5:00 min/km','152 bpm','10 × 400 m','01:03:12','18:30','0,25 km','1 km','2 km','5 km','10 km','12,03 km','19,99 km','20 km','100 m','200 m','500 m','1 × 1000 m','6 × 800 m','3:25 min/km','4:05 min/km','130 bpm','185 W','87 RPM','06:15','5,5 km','10,05 km']
export async function stanowisko(){
 const wynik={dane:null,probki:[],dysk:null}
 if(!info)return wynik
 wynik.centrum=git('rev-parse','HEAD').toString().trim()
 const plik=f=>git('show',info.rev+':one/'+f)
 try{
   const kontrakt=plik('koordynacja/dopuszczenie.mjs')
   if(createHash('sha256').update(kontrakt).digest('hex')!=='568be9d5c81095b19df2b595d6d30f3771bbeeee970e55e8a65b7ba6a912b731')throw Error()
   const katalog=mkdtempSync(join(tmpdir(),'pa3-gate-'))
   for(const f of ['wydanie.mjs','dopuszczenie.mjs'])writeFileSync(join(katalog,f),plik('koordynacja/'+f),{flag:'wx'})
   const {dopuszczenie}=await import(pathToFileURL(join(katalog,'dopuszczenie.mjs')))
   wynik.dane=dopuszczenie(JSON.parse(plik('koordynacja/REJESTR-WYDAN.json')),info.sha)
 }catch{ /* Nieznany kontrakt nie uprawnia do użycia danych. */ }
 try{
   const m=JSON.parse(plik('alpha/mobile/wydanie.json'))
   wynik.rozwoj={wersja:m.version,sekwencja:m.sequence,sha:info.rev,zmiany:m.changes}
   const dysk=statfsSync(repo)
   wynik.dysk=Math.floor(dysk.bavail*dysk.bsize/1048576)
   // Tożsamość przejrzanego modułu, nie numer wydania produktu.
   if(!['1c522890469a5914a2e4689329b2f004bb9d5894','41adfcb3379f4930c40d7e1b0f3e032c063f0ff4'].includes(git('rev-parse',info.rev+':one/wymowa.mjs').toString().trim()))return wynik
   const {wymowa}=await import('data:text/javascript;base64,'+plik('wymowa.mjs').toString('base64'))
   wynik.probki=wzorce.map((v,i)=>{
     const tekst=i===0?'Przebiegłeś '+v+'.':i===10||i===29?'Start o '+v+'.':i===9?'Czas biegu '+v+'.':v
     return {tekst,mowa:wymowa(tekst)}
   })
 }catch{ /* Nie zastępuj nieznanej wymowy własną. */ }
 return wynik
}
export const pamiec=()=>Math.floor(freemem()/1048576)
