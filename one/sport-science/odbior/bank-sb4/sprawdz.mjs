// node sprawdz.mjs plik.jsonl — sprawdza zapis i podaje same liczby
import {readFileSync} from 'node:fs'
const N=new Set([...readFileSync(new URL('./PRZEWODNIK.md',import.meta.url),'utf8').matchAll(/^- ((?:kalkulator|rozmowa|sezon|okres|lata)_\w+): /gm)].map(m=>m[1]).concat('(katalog)'))
const K=['parametry','historia','korekta','sezon','lata','poza'],S=['zwykly','potoczny','dyktowanie','bezogonkow','dopowiedzenie','zmiana_tematu','niepelne'],b=[],l=[]
readFileSync(process.argv[2],'utf8').split('\n').forEach((x,i)=>{if(!x.trim())return;let o;try{o=JSON.parse(x)}catch{b.push((i+1)+': zły JSON');return}
  if(typeof o.t!=='string'||!o.t.trim())b.push((i+1)+': brak t');if(!Array.isArray(o.ok)||!o.ok.length||o.ok.length>3||o.ok.some(n=>!N.has(n)))b.push((i+1)+': złe ok '+o.ok)
  if(o.poprz!==null&&!N.has(o.poprz))b.push((i+1)+': złe poprz');if(!K.includes(o.kat))b.push((i+1)+': złe kat '+o.kat);if(!S.includes(o.styl))b.push((i+1)+': zły styl '+o.styl)
  if(['dopowiedzenie','zmiana_tematu'].includes(o.styl)&&!o.poprz)b.push((i+1)+': '+o.styl+' bez poprz');if(typeof o.niepelne!=='boolean')b.push((i+1)+': niepelne');l.push(o)})
const licz=f=>Object.fromEntries(Object.entries(Object.groupBy(l,f)).map(([k,v])=>[k,v.length]).sort((a,b)=>b[1]-a[1]))
console.log('pytań',l.length,'powtórek',l.length-new Set(l.map(o=>o.t.toLowerCase()+'|'+o.poprz)).size,'błędów',b.length);b.slice(0,20).forEach(x=>console.log(x))
console.log('styl',licz(o=>o.styl));console.log('kat',licz(o=>o.kat));const n=licz(o=>o.ok[0]);console.log('narzędzi',Object.keys(n).length,'poniżej 5:',[...N].filter(x=>(n[x]??0)<5).join(' ')||'brak')
