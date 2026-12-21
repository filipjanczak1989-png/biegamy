import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {wykonaj,zOne}=await modul('genesis/migracja')
const {dane}=await modul('dane')
const akcje=[]
const s=srodowisko({after:fn=>akcje.push(fn)})
try{
  await s.start(g=>wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}))
  const a=await s.zaloguj('b2','bm','zawodnik')
  await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['plan'],klucz:'qa-plan'},a)
  console.log(s.adres())
  for await(const _ of process.stdin){}
}finally{for(const fn of akcje.reverse())await fn()}
