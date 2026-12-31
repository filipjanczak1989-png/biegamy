// Z którego One złożono tę paczkę. Zapis powstaje przy scaleniu zamrożonego One, a budowa odmawia, gdy pliki mostu są z innego wydania.
//   node native-run/zgodnosc/one.mjs zapisz <pełny SHA zamrożonego One>
//   node native-run/zgodnosc/one.mjs
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const korzen=new URL('../../',import.meta.url),ZAPIS=new URL('./one.json',import.meta.url)
export const PLIKI=['one/telefon.mjs','one/genesis/przebieg.mjs','one/genesis/most-one.mjs','one/przebieg.mjs','one/ten-sam-bieg.mjs','one/bramka-fit.mjs','one/wybor-pomiaru.mjs','one/convergence/bieg-z-telefonu.mjs','one/convergence/centrum.mjs','one/alpha/mobile/wydanie.json']
// Windows zapisuje pliki z CRLF, a to nadal ten sam plik.
const skrot=b=>createHash('sha256').update(b.toString('utf8').replace(/\r\n/g,'\n')).digest('hex'),z=p=>readFileSync(new URL(p,korzen))
export const skroty=(czytaj=z)=>Object.fromEntries(PLIKI.map(p=>[p,skrot(czytaj(p))]))
export function sprawdz(zapis=JSON.parse(readFileSync(ZAPIS,'utf8')),jest=skroty()){
  if(!/^[0-9a-f]{40}$/.test(zapis.sha)||!/^\d+\.\d+\.\d+$/.test(zapis.wersja))throw Error('Zapis one.json bez pełnego numeru One.')
  const inne=PLIKI.filter(p=>zapis.pliki?.[p]!==jest[p])
  if(inne.length)throw Error('Pliki One nie są z '+zapis.sha.slice(0,8)+': '+inne.join(', '))
  return {sha:zapis.sha,wersja:zapis.wersja}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [co,sha]=process.argv.slice(2)
  if(co==='zapisz'){
    const git=(...a)=>execFileSync('git',['-C',fileURLToPath(korzen),...a],{maxBuffer:1<<26}),wGit=skroty(p=>git('show',sha+':'+p))
    const zapis={sha,wersja:JSON.parse(z('one/alpha/mobile/wydanie.json')).version,pliki:wGit}
    sprawdz(zapis);writeFileSync(ZAPIS,JSON.stringify(zapis,null,1)+'\n')
  }
  const w=sprawdz();console.log('One '+w.wersja+' '+w.sha)
}
