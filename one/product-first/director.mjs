// Jedynie laboratorium. Centrum czyta adres 127.0.0.1 z pierwszego wiersza z adresem.
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {mkdirSync} from 'node:fs'

if(process.argv.slice(2).some(x=>x!=='--przygotuj'))throw Error('Profil Director przyjmuje wyłącznie opcję --przygotuj.')
const baza=process.env.BM_DIRECTOR_HOME||process.env.LOCALAPPDATA||join(homedir(),'.local','share')
process.env.BM_ZYWE=resolve(baza,'BiegaMy','Product-First-Director-III','studio')
mkdirSync(process.env.BM_ZYWE,{recursive:true})
process.argv.push('--director')
await import('./para.mjs')
await import('./obsada.mjs')
await import('../zywe/start.mjs')
