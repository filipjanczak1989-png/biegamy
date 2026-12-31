import test from 'node:test'
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {scena} from '../odbior-wieslaw/scena.mjs'
test('Próba przekrojowa',async t=>{
 const {api,pytaj}=await scena(t)
 const out=process.argv[2]||'egzamin.jsonl'
 writeFileSync(out,'')
 let temat,n=0
 for(const l of readFileSync(new URL('egzamin.txt',import.meta.url),'utf8').trim().split('\n')){
  if(l.startsWith('#')){temat=l.slice(2);continue}
  if(n%2===0)await api('czeslawZapomnij',{potwierdzam:true,ostroznosc:true})
  const [tekst,reszta]=l.split(/\|(.+)/),[wzor,cel]=reszta.split(';')
  t.mock.timers.tick(1000)
  const w=await pytaj(tekst),p=(await api('czeslawPropozycje')).propozycje
  const metry=(await api('celTygodnia')).metry,plan=(await api('tydzienPlanu')).jednostki.map(j=>[j.data,j.metry]).sort()
  appendFileSync(out,JSON.stringify({nr:++n,temat,tekst,wzor,cel,tresc:w.tresc,wstep:w.wstep,puenta:w.puenta,pilne:w.pilne,humor:w.prezentacja?.emocja?.humor,propozycja:w.propozycja?.opis,czeka:p.length,odrzucono:w.odrzucono,metry,plan})+'\n')
  if(n%2===0)for(const x of p)await api('czeslawOdrzuc',{id:x.id})
 }
})
