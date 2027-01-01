// Pomiar rozpoznawania pytań o jeden bieg na zestawie, którego autor nie widział reguł. Zestaw zamrożono commitem przed pierwszym pomiarem.
import {readFileSync} from 'node:fs'
import {rozpoznajPytanie} from '../pytania-biegu.mjs'
export function pomiar(plik='pytania-biegu-zamrozone.json'){
  const l=JSON.parse(readFileSync(new URL(plik,import.meta.url))),w={razem:l.length,dobrze:0,zle:0,nieznane:0,obce:0,wgTrudnosci:{},bledy:[]}
  for(const x of l){const o=rozpoznajPytanie(x.q,x.dop?{ostatni:{temat:'ogolne'}}:null)?.temat??null,t=w.wgTrudnosci[x.trudnosc]??={razem:0,dobrze:0};t.razem++;if(o===x.temat){w.dobrze++;t.dobrze++}else{w.bledy.push([x.q,x.temat,o]);if(o===null)w.nieznane++;else if(x.temat===null)w.obce++;else w.zle++}}
  return w
}
if(process.argv[1]?.endsWith('pomiar-pytan-biegu.mjs')){const w=pomiar(process.argv[2]);console.log(JSON.stringify({...w,bledy:undefined}));for(const b of w.bledy)console.log(b.join('  |  '))}
