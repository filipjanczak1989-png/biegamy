// Same wzorce celowych usterek, bez prób. Zestaw, którego wzorzec nie trafia dokładnie raz, zatrzymuje się dopiero przy tej pozycji, czasem
// po godzinach pracy (GC-01 z niezależnego odbioru). „--wzorce” sprawdza całą listę w sekundę, a wzorce-usterek.test.mjs przy każdej regresji.
import {readdirSync,readFileSync} from 'node:fs'
// Wszystkie zestawy usterek w One, od katalogu one/.
export const sterowniki=()=>readdirSync(new URL('./',import.meta.url),{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>/(^|\/)mutacje[a-z-]*\.mjs$/.test(f)&&!/(^|\/)(node_modules|next-lokalny|\.cache)\//.test(f)).sort()
export function samWzorce(pary){
  if(process.argv[2]!=='--wzorce')return
  const zle=pary.map(([plik,z],i)=>[i+1,readFileSync(plik,'utf8').replaceAll('\r','').split(z).length-1,String(plik).split('/one/').at(-1),z]).filter(x=>x[1]!==1)
  for(const [nr,ile,plik,z] of zle)console.log('nr '+nr+', trafień '+ile+', '+plik+': '+z.slice(0,120).replaceAll('\n','⏎'))
  console.log('Wzorców: '+pary.length+', niejednoznacznych: '+zle.length)
  process.exit(zle.length?1:0)
}
