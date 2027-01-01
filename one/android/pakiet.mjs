import {existsSync,readdirSync,lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=new URL('../',import.meta.url)
export const katalog=fileURLToPath(new URL('./.cache/pakiet-v11/',import.meta.url))
const czytaj=f=>readFileSync(new URL(f,root))
export function przygotuj(cel){
  const pliki=new Map()
  const sumy=JSON.parse(czytaj('wersje.json'))
  const dodaj=(n,f)=>{
    const bajty=czytaj(f)
    const dane=/\.(png|ttf|webp)$/.test(f)?bajty:bajty.toString().replaceAll('\r','')
    const hash=sumy[f==='../logo_transparent.png'?'logo_transparent.png':f]
    if((f.startsWith('next-lokalny/')||f.endsWith('.png'))&&
      createHash('sha256').update(dane).digest('hex')!==hash)throw Error('Sprawdź '+f)
    pliki.set(n,dane)
  }
  for(const n of ['polski.mjs','ochrona-urzadzenia.mjs','polskie-pola.mjs','pytanie.mjs','wymowa.mjs','panel.mjs','signature.mjs','szkic-pol.mjs','lista-tygodnia.mjs','dane.mjs','cele.mjs','styl.css','postep.mjs','prowadzenie.mjs','lokalnie.mjs','telefon.mjs','asysta.mjs','posilki.mjs','mikro.mjs','tygodnie.mjs','jadlo.mjs','odczucia.mjs'])dodaj(n,n)
  dodaj('js/tekst.mjs','../js/tekst.mjs')
  dodaj('js/przepisy-szukaj.mjs','../js/przepisy-szukaj.mjs')
  dodaj('js/jedzenie-paliwo.mjs','../js/jedzenie-paliwo.mjs')
  dodaj('alive.js','next-lokalny/czeslaw-next/alive/alive.js')
  function fragment(f,a,b){
    dodaj('fragment',f)
    const s=pliki.get('fragment')
    pliki.delete('fragment')
    const i=s.indexOf(a), j=b?s.indexOf(b,i+1):s.length
    if(i<0||j<=i)throw Error('Niezgodna postać')
    return s.slice(i,j)
  }
  const baza='next-lokalny/css/czeslaw-demo.css'
  const scena=fragment('next-lokalny/czeslaw-next/alive/index.html','<section id="scena"','<section class="panel"')
  pliki.set('styl.css',[pliki.get('styl.css'),fragment(baza,':root {','html, body'),
    fragment(baza,'/* postać */','/* „Zła odpowiedź”'),
    fragment('next-lokalny/czeslaw-next/alive/alive.css','/* Ruch głowy'),
    czytaj('telefon.css').toString()].join('\n'))
  dodaj('signature.css','signature.css')
  dodaj('miasto/one.css','miasto/one.css')
  dodaj('fonty/bebas-neue.ttf','../assets/fonty/BebasNeue-Regular.ttf')
  dodaj('znak.png','../logo_transparent.png')
  // Wygląd Design System 3.0: ten sam index.html, więc te same arkusze, krój i obrazy leżą w pakiecie.
  for(const n of ['one.css','pierwsze.css','signature4.css','sport.css','obszary.css','wejscie.css','motyw.mjs','share.mjs'])dodaj('design3/'+n,'design3/'+n)
  for(const n of ['stride.ttf',...['tor','ruch','day','stol','world'].map(n=>n+'.webp')])dodaj('design3/media/'+n,'design3/media/'+n)
  for(const n of ['czeslaw-next/body/sesja.mjs','czeslaw-next/body/biblioteka.mjs',
    'czeslaw-next/body/oddech641.js','js/cwiczenia-nazwy.mjs','js/czeslaw-trening.mjs',
    'czeslaw-next/vision/js/czeslaw-kamera.mjs','czeslaw-next/vision/poza.js']){
    dodaj('silnik/'+n,'next-lokalny/'+n)
  }
  const html=czytaj('index.html').toString().replace('<html lang="pl">','<html lang="pl" data-lokalnie data-wersja="0.11-local">')
  if(!html.includes('data-lokalnie'))throw Error('Sprawdź wejście One.')
  pliki.set('index.html',html.replace('<main>',()=>'<template id="oryginal">'+scena+'</template><main><p role="status">Otwieram dziennik offline. Jeśli ten ekran pozostaje widoczny, sprawdź dostępność systemowego WebView i uruchom aplikację ponownie.</p>'))
  function sprawdz(dir,prefix=''){
    if(lstatSync(dir).isSymbolicLink())throw Error('Dowiązanie w pakiecie')
    for(const f of readdirSync(dir,{withFileTypes:true})){
      if(f.isDirectory())sprawdz(join(dir,f.name),prefix+f.name+'/')
      else if(!f.isFile()||!pliki.has(prefix+f.name))throw Error('Obcy zasób w pakiecie')
    }
  }
  if(existsSync(cel))sprawdz(cel)
  for(const [n,dane] of pliki){
    const sciezka=join(cel,n)
    mkdirSync(dirname(sciezka),{recursive:true})
    writeFileSync(sciezka,dane)
  }
  return [...pliki.keys()]
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log('Pliki lokalne',przygotuj(katalog).length)
