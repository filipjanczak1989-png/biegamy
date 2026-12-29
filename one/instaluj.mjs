import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {wymagajNode} from './srodowisko.mjs'
wymagajNode()
const cwd=new URL('../',import.meta.url)
const git=args=>execFileSync('git',args,{cwd,stdio:'pipe'})
for(const sha of ['08ee2340aea33b1aa0718655a1f67aa6466e0786','1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c']){
  try{git(['cat-file','-e',sha+'^{commit}'])}
  catch{
    console.log('Pobieram przypięty obiekt',sha)
    git(['fetch','--no-tags','--depth=1','https://github.com/filipjanczak1989-png/biegamy.git',sha])
  }
}
// Nie nadpisuj istniejących zależności. Przygotowanie jest powtarzalne.
const paczki=katalog=>{
  if(existsSync(new URL(katalog+'/node_modules',import.meta.url)))return
  const args=['ci','--prefix','one/'+katalog,'--ignore-scripts','--no-audit','--no-fund']
  const win=process.platform==='win32'
  execFileSync(win?'cmd.exe':'npm',win?['/d','/c','npm.cmd',...args]:args,{cwd,stdio:'inherit'})
}
paczki('world')
// Silnik skanera to dodatek (około 75 MB). Gdy nie da się go pobrać, One działa bez skanu zdjęć i samo o tym wie.
try{paczki('skan')}catch{console.log('Bez skanera zdjęć: nie udało się pobrać silnika. Reszta działa. Ponów: node one/instaluj.mjs')}
await import('./przygotuj.mjs')
if(!process.exitCode)console.log('Uruchom node one/start.mjs')
