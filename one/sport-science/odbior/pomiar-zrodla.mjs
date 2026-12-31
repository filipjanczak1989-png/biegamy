// Pomiar reguły zrodlo-liczby.mjs. Dla zbioru zamrożonego tylko sumy. node odbior/pomiar-zrodla.mjs <plik.jsonl> [--wynik=plik]
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {zrodloLiczby} from '../zrodlo-liczby.mjs'
export function zmierzZrodlo(p){const l=readFileSync(p,'utf8').trim().split('\n').map(x=>JSON.parse(x)).map(o=>({...o,jest:zrodloLiczby(o.t).zrodlo})),K=['pytanie','dziennik','niejasne'],m=Object.fromEntries(K.map(a=>[a,Object.fromEntries(K.map(b=>[b,l.filter(o=>o.zrodlo===a&&o.jest===b).length]))]))
  return {suma:{pytan:l.length,trafnych:l.filter(o=>o.jest===o.zrodlo).length,dziennikBezProsby:l.filter(o=>o.zrodlo!=='dziennik'&&o.jest==='dziennik').length,dziennikOdmowiony:l.filter(o=>o.zrodlo==='dziennik'&&o.jest!=='dziennik').length},macierz:m,zle:l.filter(o=>o.jest!==o.zrodlo)}}
if(import.meta.url===pathToFileURL(process.argv[1]).href){const {zle,...r}=zmierzZrodlo(process.argv[2]);console.log(JSON.stringify(r));if(!/zamrozony/.test(process.argv[2]))for(const o of zle)console.log(o.zrodlo,'≠',o.jest,o.t);const w=process.argv.find(x=>x.startsWith('--wynik='));if(w)writeFileSync(w.slice(8),JSON.stringify(r,null,1)+'\n')}
