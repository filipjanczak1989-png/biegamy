import {definicje} from '../heritage/reguly.mjs'
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const baza='ffaa4a8f127fcf67caa9add7e4b688ebece015dc'
const git=(...args)=>execFileSync('git',args,{cwd:new URL('../',import.meta.url),encoding:'utf8',maxBuffer:16e6})
const zapisz=(n,rows)=>writeFileSync(new URL(n+'.tsv',import.meta.url),rows.map(a=>a.map(x=>String(x??'').replace(/[\r\n\t]+/g,' ')).join('\t')).join('\n')+'\n')
zapisz('KATALOG',[['ID','Kategoria','Nazwa','Warunek katalogu','Reguła','Wiersz źródła','Poziom One','Ukryta','Zasób wcześniej','Stan grafiki'],...definicje.map(b=>[b.id,b.cat,b.name,b.desc,b.regula,b.linia,b.poziom,!!b.hidden,b.plik,b.lokalna?'lokalna':b.plik?'miniatura':'brak'])])
const grupy={'Miasto i ulice':/miasto dobra|miasta dobra|dzielnic|udzialulica|ulicaone|scenaulicy|historiaakcji|licznikakcji/i,'Medale':/odznak|badge|medal|trofe|osiągnię/i,'Doświadczenie':/\bxp\b|poziom|misj/i,'Rekordy':/rekord|życiów|personalbest/i,'Wyzwania i sezony':/wyzwan|sezon|puchar|ranking/i,'Eksport':/\bshare\(|\.toblob\(/i}
const rows=[['Obszar','Warstwa','Plik','Linie','Pierwsze wystąpienie']]
const map=new Map()
for(const x of git('grep','-nI','-E','[[:alpha:]]',baza,'--','*.mjs','*.js','*.html','*.css').split('\n')){
 const [,f,n,tekst]=x.match(/^\w+:([^:]+):(\d+):(.*)/)??[]
 if(!f||/\.test\.|mutacje|^next-lokalny|^odbior-|\/qa\/|test.mjs|^proba|\.min\./.test(f))continue
 for(const [k,r] of Object.entries(grupy)){
  const i=tekst.search(r)
  if(i<0)continue
  const klucz=k+f
  if(!map.has(klucz))map.set(klucz,[k,/widok|ekran|galeria|panel|wspolny|signature|scena|\.css|\.html/.test(f)?'Prezentacja':'Dane, reguły lub narzędzia',f,[],tekst.slice(Math.max(0,i-24),i+95).trim()])
  map.get(klucz)[3].push(n)
 }
}
zapisz('MACIERZ',[...rows,...map.values()])
