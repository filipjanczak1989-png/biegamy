// Prywatne One z rozmową na zmyślonych danych, do prób i do obejrzenia. Dwie osoby: Marek i Julia, hasło „proba-biegamy-1”.
// node proba-serwer.mjs <kopia One z adaptera> <pusty katalog> [port portLogowania]. Tylko 127.0.0.1. Wypisuje JSON i czeka na polecenia {co} wierszami.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline'
const [kopia,kat,p1='0',p2='0']=process.argv.slice(2);if(!kopia||!kat){console.error('node proba-serwer.mjs <kopia One> <katalog> [port portLogowania]');process.exit(2)}
const z=p=>import(pathToFileURL(join(resolve(kopia),'one',p)).href)
const [{uruchom},{osoba},{swiatPrzebiegu,doFit,interwaly}]=await Promise.all([z('prywatne/start.mjs'),z('prywatne/swiat-domu.mjs'),z('swiat-przebieg.mjs')])
const dom=join(resolve(kat),'dom'),pliki=join(resolve(kat),'pliki'),D=864e5,H=36e5;for(const d of [dom,pliki])mkdirSync(d,{recursive:true})
const s=await uruchom(dom,{port:+p1,portLogowania:+p2,commit:'proba-przy-biegu'}),swiat={adres:s.adres,adresLogowania:s.adresLogowania,zegar:Date.now},HASLO='proba-biegamy-1',ludzie={}
const t0=Math.floor(Date.now()/1000)*1000
for(const [n,przes] of [['Marek',0],['Julia',25]]){
  const o=ludzie[n]=await osoba(swiat,s.wydawca).zaloz(n,HASLO)
  // Spokojne biegi z pięciu tygodni. Kilka ma dystans podobny do pliku, także około miesiąca temu.
  for(const [dni,m,tempo] of [[44,6000,372],[38,5100,370],[31,5300,366],[29,5400,365],[24,8000,372],[17,5200,362],[12,5600,364],[6,5100,360]])
    await o.ok('zapiszReczny',{utc:t0-dni*D-3*H,metry:m+przes*4,czas:Math.round(m/1000*(tempo+przes)),wersja:(await o.ok('porownaj')).wersja,potwierdzam:true,rodzaj:'Spokojny'})
}
const plik=(n,kroki,h,o={})=>writeFileSync(join(pliki,n),doFit(swiatPrzebiegu(kroki,{utc:t0-h*H,...o})))
plik('spokojny.fit',[{s:1100,v:2.85},{s:330,v:2.5},{s:500,v:2.85}],5)
plik('krotki.fit',[{s:900,v:2.7}],3)
plik('interwaly.fit',interwaly({ile:5}),29)
plik('bez-tetna.fit',[{s:1500,v:2.9}],53,{tetno:false})
console.log(JSON.stringify({adres:s.adres,pliki,haslo:HASLO}))
const robi={async alarm({kto}){const o=ludzie[kto];await o.wejdz();return o.ok('ochronaZglos',{poziom:'112'})},async popraw({kto,z,metry}){const o=ludzie[kto];await o.wejdz();const w=(await o.ok('treningi')).wpisy.find(x=>x.dostawca!=='reczny'&&Math.abs(x.metry-z)<60);return o.ok('koryguj',{operacja:'dystans',dostawca:w.dostawca,id:w.id,metry,wersja:(await o.ok('porownaj')).wersja})},czas:()=>({teraz:Date.now()})}
const koniec=async()=>{await s.stop();process.exit(0)};for(const x of ['SIGINT','SIGTERM'])process.once(x,koniec)
for await(const l of createInterface({input:process.stdin})){const q=JSON.parse(l);try{console.log(JSON.stringify({ok:await robi[q.co](q)??null}))}catch(e){console.log(JSON.stringify({blad:e.message}))}}
