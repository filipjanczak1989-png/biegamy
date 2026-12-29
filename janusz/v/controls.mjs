import test from 'node:test'
import {resolve} from 'node:path'
import {appendFileSync} from 'node:fs'
const root=process.argv[2],lib=n=>import(resolve(root,'one',n+'.mjs'))
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
const run=(id,fn)=>test(id,async t=>{
 let row={id,root,result:'INCOMPLETE'}
 try{let [want,got]=await fn(t);Object.assign(row,{want,got,result:JSON.stringify(want)==JSON.stringify(got)?'PASS':'BLOCK'})}
 finally{appendFileSync(process.argv[3],JSON.stringify(row)+'\n')}
})
run('tempo',async()=>[312,(await lib('lapy')).miary([0,318000,312000,100000,null,null,null,0,0]).tempo])
run('form',async()=>{
 const {sejf,nowyKod}=await lib('alpha/mobile/szkic'),key=nowyKod(),fields=['2026-12-19','07:54','7.314','43','11','Tempo']
 await (await sejf(key,'ania',storage)).zapisz(fields)
 return [fields,await (await sejf(key,'ania',storage)).czytaj()]
})
run('view',async()=>['Wykonano · 5 km · 30:00',(await lib('widok-kalendarza-zespolu')).opisJednostki({stan:'wykonany',metry:8000,wykonano:{metry:5000,sekundy:1800}})[1]])
run('update',async()=>{
 const {kolejnosc}=await lib('alpha/mobile/kontrakt')
 for(const sequence of [10,12])kolejnosc({sequence,sha:'a'.repeat(40),build:String(sequence)},storage)
 return [12,JSON.parse(store.get('one-alpha-kolejnosc')||'{}').sequence]
})
run('save',async t=>{
 const x=await (await lib('convergence/swiat-fit')).swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-21T17:43Z'),metry:7461,czas:2584,wersja:0,potwierdzam:true},await x.wejdz('ania'))
 await x.restart()
 return [[7461],(await x.s.ok('treningi',{},await x.wejdz('ania'))).wpisy.map(x=>x.metry)]
})
