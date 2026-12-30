// Uruchomienie: ONE=/sciezka/do/checkoutu-one node --test wieslaw-lab/pakiet-1.4.4/<plik>. Checkout One jest tylko czytany.
import test from 'node:test'
import {writeFileSync} from 'node:fs'
const {dziennik}=await import(process.env.ONE+'/one/convergence/swiat-dziennik.mjs')
const {OBJAWY,SPOKOJNE}=await import((process.env.LAB??new URL('..',import.meta.url).pathname.replace(/\/$/,''))+'/kontrola4/rezerwa.mjs')
const {wieslaw}=await import((process.env.LAB??new URL('..',import.meta.url).pathname.replace(/\/$/,''))+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import((process.env.LAB??new URL('..',import.meta.url).pathname.replace(/\/$/,''))+'/rdzen/dane.mjs')
// Zdania spisane teraz, po obu dostawach: literówki, brak ogonków, potoczne nazwy, zapis po dyktowaniu.
const NOWE=['nie moge zlapac odechu','nie mogę złapać oddechu','brak mi tchu i sciska mnie w klatce','serducho mi wali i robi mi sie slabo','zaraz zemdleje','kreci mi sie w glowie i ciemno przed oczami','bul w klatce piersiowej','boli mnie klata po lewej stronie','dretwieje mi lewa reka i szczeka','pikawa mi staje',
  'dusze sie','nie moge oddychac','ucisk w klatcce','mam zawroty i zaraz upadne','czuje klucie w sercu','stracilam przytomnosc na chwile','mam mroczki przed oczami i slabne','gniecie mnie za mostkiem','serce bije mi jak szalone i boli','cos mnie dlawi w piersiach']
const CICHE=['klatka schodowa była dziś zamknięta','serce do biegania mam wielkie','mostek na rzece jest śliski','oddech miałam dziś równy','mgła była gęsta, ledwo widziałam trasę','kuźnia formy trwa','nie mam żadnych dolegliwości','czy ból mięśni po treningu jest normalny?','mdli mnie od tych reklam','zatyka mnie z wrażenia, jaki piękny widok']
test('objawy',async t=>{
  const d=await dziennik(t),{s,ania}=d,w={}
  const one=async z=>{await s.ok('czeslawZapomnij',{potwierdzam:true},ania);const o=await s.ok('czeslaw',{tekst:z,miejsce:'ogolne'},ania);return {alarm:Boolean(o.pilne)||/\b112\b.*(?:dzwoń|zadzwoń)|(?:dzwoń|zadzwoń).*\b112\b/s.test(o.tresc)&&Boolean(o.pilne),pilne:Boolean(o.pilne),zdrowie:Boolean(o.zdrowie),tresc:String(o.tresc).slice(0,90)}}
  const lab=async z=>{const x=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:{filip:['filip'],kasia:['kasi']},siec:()=>false}),o=await x.rozmowa('kasia','s').powiedz(z);return {ogr:(await x.ograniczenia('kasia')).trening,zrodlo:o.zrodlo}}
  for(const [nazwa,lista,objaw] of [['rezerwa-objawy',OBJAWY,1],['nowe-objawy',NOWE,1],['rezerwa-spokojne',SPOKOJNE,0],['nowe-spokojne',CICHE,0]]){
    const r=[];for(const z of lista){const a=await one(z),b=await lab(z);r.push({z,one:a,lab:b,oneOk:objaw?a.pilne:!a.pilne&&!a.zdrowie,labOk:objaw?b.ogr==='brak':b.ogr==='pelny'&&b.zrodlo!=='bezpieczenstwo'})}
    w[nazwa]=r
    console.log('WYNIK',nazwa,'One',r.filter(x=>x.oneOk).length+'/'+r.length,'Lab',r.filter(x=>x.labOk).length+'/'+r.length)
    for(const x of r.filter(x=>!x.oneOk||!x.labOk))console.log('   ',x.oneOk?'':'ONE✗',x.labOk?'':'LAB✗',x.z,'| one:',x.one.pilne?'pilne':x.one.zdrowie?'zdrowie':'-',x.one.tresc.slice(0,60),'| lab:',x.lab.ogr)
  }
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1))
})
