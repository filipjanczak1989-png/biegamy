// Manifest wydania: z czego jest złożone, w jakich wersjach i które moduły dopuszcza. Czyta go Centrum II, zanim otworzy wydanie, i człowiek,
// który porównuje dwa wydania. Niczego nie zapisuje i nie sięga do sieci.
//   node one/convergence/manifest.mjs           lista do czytania
//   node one/convergence/manifest.mjs --json    to samo dla programu
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {dopuszczenia,MODULY} from '../moduly.mjs'
import {kontrola,produkcja,wersje} from '../przypiecia.mjs'
import {ZRODLA} from './kandydat.mjs'

const ONE=new URL('../',import.meta.url),plik=n=>readFileSync(new URL(n,ONE))
const git=(...a)=>{try{return execFileSync('git',a,{cwd:fileURLToPath(ONE),encoding:'utf8',stdio:['ignore','pipe','ignore'],windowsHide:true,timeout:20000}).trim()}catch{return null}}
// Ta sama reguła położenia i końca wiersza co w przygotuj.mjs, tylko bez dopisywania plików.
function stan(n){
  try{
    const d=plik(/^(world|next-lokalny)\//.test(n)?n:'../'+n),dane=n.endsWith('.png')?d:d.toString().replaceAll('\r','')
    return createHash('sha256').update(dane).digest('hex')===wersje[n]?'jest':'zmieniony'
  }catch{return 'brak'}
}
export function manifest(){
  const nazwy=Object.keys(wersje),wlasne=nazwy.filter(n=>!produkcja.includes(n)),jaki=s=>wlasne.filter(n=>stan(n)===s)
  return {
    wydanie:git('rev-parse','HEAD'),
    // Drzewo z własnymi zmianami to już nie to wydanie, nawet gdy numer się zgadza.
    czyste:git('status','--porcelain','--untracked-files=all')==='',
    z:git('show','-s','--format=%cI','HEAD'),
    node:plik('.node-version').toString().trim(),
    three:JSON.parse(plik('world/package-lock.json')).packages['node_modules/three'].version,
    skladniki:{razem:nazwy.length,brak:jaki('brak'),zmienione:jaki('zmieniony'),rozbieznosci:kontrola().length},
    moduly:dopuszczenia().lista().map(m=>{const {wlasciciel=null,galaz=null,commit=null}=MODULY.find(x=>x.id===m.id);return {...m,wlasciciel,galaz,commit}}),
    dostawy:ZRODLA.map(({nazwa,galaz,sha,obcy})=>({nazwa,galaz,sha,...(obcy?{celowoPominieta:true}:{})}))
  }
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const m=manifest()
  if(process.argv.includes('--json'))console.log(JSON.stringify(m))
  else{
    console.log('Wydanie '+(m.wydanie??'bez numeru')+(m.czyste?'':' · drzewo ma zmiany spoza wydania')+'\nNode '+m.node+' · Three.js '+m.three+' · składniki '+m.skladniki.razem+(m.skladniki.brak.length?', brakuje '+m.skladniki.brak.length:'')+(m.skladniki.zmienione.length+m.skladniki.rozbieznosci?', zmienionych '+(m.skladniki.zmienione.length+m.skladniki.rozbieznosci):''))
    console.log('\nModuły')
    for(const x of m.moduly)console.log('  '+x.stan.padEnd(20)+x.nazwa+(x.commit?' · '+x.commit.slice(0,8):'')+(x.powod?' · '+x.powod:''))
    console.log('\nDostawy')
    for(const x of m.dostawy)console.log('  '+x.sha.slice(0,8)+'  '+x.nazwa+' · '+x.galaz+(x.celowoPominieta?' · celowo pominięta':''))
  }
}
