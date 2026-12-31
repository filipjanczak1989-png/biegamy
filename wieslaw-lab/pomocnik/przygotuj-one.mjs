// Świeża, odizolowana kopia prawdziwego One z łatką pomocnika. Nie dotyka repozytorium ani cudzych gałęzi, niczego nie uruchamia.
//   node pomocnik/przygotuj-one.mjs <nowy-katalog> [sha]      domyślnie SHA, na którym łatka była sprawdzona
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
export const SHA_ONE='8b58834c0e6cd18e6b85353b2407f4fb77a940d7'
const cel=resolve(process.argv[2]??''),sha=process.argv[3]??SHA_ONE,repo=fileURLToPath(new URL('../../',import.meta.url)),latka=fileURLToPath(new URL('./latka/one-1.4.7.patch',import.meta.url))
if(!process.argv[2]||existsSync(cel))throw Error('Podaj nowy katalog docelowy')
if(!/^[0-9a-f]{40}$/.test(sha))throw Error('Podaj pełny SHA')
mkdirSync(cel,{recursive:true})
const git=(...a)=>execFileSync('git',['-C',repo,...a],{maxBuffer:2**30})
execFileSync('tar',['-x','-C',cel],{input:git('archive','--format=tar',sha),maxBuffer:2**30})
execFileSync('git',['apply','--check',latka],{cwd:cel,env:{...process.env,GIT_CEILING_DIRECTORIES:resolve(cel,'..')}})
execFileSync('git',['apply',latka],{cwd:cel,env:{...process.env,GIT_CEILING_DIRECTORIES:resolve(cel,'..')}})
console.log('One '+sha.slice(0,8)+' z łatką: '+cel)
