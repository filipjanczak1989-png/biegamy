// Składa jeden plik HTML: node egzamin/demonstrator.mjs <katalog one z nałożoną łatką> [plik wynikowy]
// W środku jest niezmieniony kod One (ekran analizy pliku, wykresy, mapa Astry I) i Sports Brain. Zastąpione są tylko: serwer (zmyślony dziennik i plan w pamięci) oraz pięć drobnych pomocników dat z widok-planu.mjs.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join,dirname,resolve,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
const TU=resolve(dirname(fileURLToPath(import.meta.url)),'..'),ONE=resolve(process.argv[2]??'.'),WYNIK=process.argv[3]??join(TU,'DEMONSTRATOR.html')
const ZAMIAST={'widok-planu.mjs':'demo/pomocnicy.mjs','widok-okresu.mjs':'demo/pomocnicy.mjs'}
const czytaj=s=>s.startsWith('demo/')?readFileSync(join(TU,'egzamin',s),'utf8'):readFileSync(existsSync(join(TU,relative('sport-science',s)))&&s.startsWith('sport-science/')?join(TU,relative('sport-science',s)):join(ONE,s),'utf8')
const WZOR=/(\bfrom\s*|\bimport\s*\(\s*|^import\s+)(['"])(\.{1,2}\/[^'"]+)\2/gm,mod=new Map(),kolejnosc=[]
function dodaj(s,droga=[]){
  if(droga.includes(s))throw Error('cykl: '+[...droga,s].join(' → '))
  if(mod.has(s))return
  const zal={},kod=czytaj(s);mod.set(s,null)
  for(const m of kod.matchAll(WZOR)){let c=join(dirname(s),m[3]);if(s.startsWith('demo/'))c=m[3].replace(/^\.\.\/\.\.\/\.\.\//,'').replace(/^\.\.\/\.\.\//,'sport-science/');c=ZAMIAST[c]??c;zal[m[3]]=c;dodaj(c,[...droga,s])}
  mod.set(s,{kod,zal});kolejnosc.push(s)
}
dodaj('demo/start.mjs')
const styl=['styl.css','signature.css','design3/one.css','mapy/mapa.css'].map(f=>readFileSync(join(ONE,f),'utf8').replace(/url\((?!["']?data:)[^)]*\)/g,'none').replace(/@import[^;]+;/g,'')).join('\n')
const dane=JSON.stringify({kolejnosc,moduly:Object.fromEntries(mod)}).replace(/</g,'\\u003c')
writeFileSync(WYNIK,`<!DOCTYPE html>
<html lang="pl" data-beta><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sports Brain · demonstrator analizy treningu</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'">
<style>${styl}
${readFileSync(join(TU,'egzamin/demo/demo.css'),'utf8')}</style><link rel="alternate" href="/mapy/mapa.css"></head><body><main id="demo"><p>Wczytuję…</p></main>
<script type="application/json" id="moduly">${dane}</script>
<script>
const {kolejnosc,moduly}=JSON.parse(document.getElementById('moduly').textContent),adres={}
for(const n of kolejnosc){const {kod,zal}=moduly[n];adres[n]=URL.createObjectURL(new Blob([kod.replace(${WZOR},(c,a,q,s)=>zal[s]?a+q+adres[zal[s]]+q:c)],{type:'text/javascript'}))}
import(adres['demo/start.mjs']).catch(e=>{document.getElementById('demo').textContent='Demonstrator się nie uruchomił: '+e.message})
</script></body></html>
`)
console.log(WYNIK,Math.round(readFileSync(WYNIK).length/1024)+' KB',kolejnosc.length+' modułów')
