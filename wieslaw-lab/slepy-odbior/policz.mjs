// Odsłania wynik po ocenie: node slepy-odbior/policz.mjs <katalog>. Nie wybiera wariantu; decyzja należy do Dyrektora.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
export function policz(csv,klucz){
  const w={dluga:0,zwiezla:0,'bez różnicy':0,'nie ocenione':0},szczegoly=[]
  for(const l of csv.trim().split(/\r?\n/).slice(1)){
    const [punkt,wybor='',uwaga='']=l.split(';').map(x=>x.trim()),r=Object.keys(klucz).find(k=>k.startsWith(punkt.split('.')[0])),x=wybor.toUpperCase()
    const kto=x==='='?'bez różnicy':['L','P'].includes(x)?klucz[r][x]:'nie ocenione';w[kto]++;szczegoly.push({punkt,kto,uwaga})
  }
  return {suma:w,szczegoly}
}
if(import.meta.main){const d=process.argv[2],k=JSON.parse(readFileSync(join(d,'klucz.json'),'utf8'));if(!k.live)console.log('NA SUCHO: ten wynik nie mówi nic o jakości.');console.log(JSON.stringify(policz(readFileSync(join(d,'oceny.csv'),'utf8'),k.klucz),null,1))}
