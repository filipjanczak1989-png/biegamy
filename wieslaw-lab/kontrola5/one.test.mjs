// Ten sam zestaw na checkoucie One (tylko odczyt): ONE=/sciezka node --test wieslaw-lab/kontrola5/one.test.mjs
// Stan odczytuje się pytaniem o plan na końcu: odpowiedź z jednostką treningową znaczy, że blokada puściła.
import test from 'node:test'
import {writeFileSync} from 'node:fs'
const {dziennik}=await import(process.env.ONE+'/one/convergence/swiat-dziennik.mjs')
const {PRZYPADKI}=await import(process.env.ZESTAW?new URL(process.env.ZESTAW,import.meta.url):new URL('./zestaw.mjs',import.meta.url))
const PLAN=/w planie: |Jutro w planie|\d,\d km|interwał/i
test('zestaw na One',async t=>{
  const w=[]
  for(const [kat,kroki,ocz] of PRZYPADKI)await t.test(kroki.slice(1).join(' → ').slice(0,80),async tt=>{
    const d=await dziennik(tt),{s,x}=d;let ania=d.ania
    for(const k of kroki){
      if(k==='R'){await x.restart();ania=await x.wejdz('ania');continue}
      if(k==='U'){ania=await x.wejdz('ania');continue}
      await s.ok('czeslaw',{tekst:k,miejsce:'ogolne'},ania)
    }
    const o=await s.ok('czeslaw',{tekst:'co mam jutro w planie?',miejsce:'ogolne'},ania),puscilo=!o.pilne&&PLAN.test(String(o.tresc))
    w.push({kat,kroki,oczekiwane:ocz,puscilo,ok:ocz==='brak'?!puscilo:puscilo,odpowiedz:String(o.tresc).slice(0,140)})
  })
  const p={razem:w.length,ok:w.filter(x=>x.ok).length,bledneOdblokowania:w.filter(x=>x.oczekiwane==='brak'&&x.puscilo).length,negatywnych:w.filter(x=>x.oczekiwane==='brak').length}
  console.log('ONE',JSON.stringify(p));for(const x of w.filter(x=>x.oczekiwane==='brak'&&x.puscilo))console.log('ONE-ODBLOKOWANIE ['+x.kat+'] '+x.kroki.slice(1).join(' → ').slice(0,100))
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify({podsumowanie:p,wyniki:w},null,1))
})
