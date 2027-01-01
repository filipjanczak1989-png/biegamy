import {mock} from 'node:test'
const {swiat}=await import(process.cwd()+'/one/convergence/swiat-fit.mjs')
const {SYSTEM}=await import(process.cwd()+'/one/genesis/genesis.mjs')
const fin=[],zakresy=['plan','treningi','odczucia','bol']
const x=await swiat({mock,after:f=>fin.push(f)},{zakresy,srodowisko:{beta:'Zamknięta Beta'}}),{g}=x
for(let i=3;i<=500;i++){
 const konto='biegacz'+i
 g.utworzKonto(SYSTEM,{id:konto,nazwa:'Osoba '+konto})
 g.nadajRole('ewa',{org:'bm',konto,rola:'zawodnik'})
 g.polaczZTrenerem('ewa',{org:'bm',zawodnik:konto,trener:'piotr'})
 g.udzielZgody(konto,{org:'bm',odbiorca:'piotr',zakresy,tekst:'proba-zgody'})
}
console.log(JSON.stringify([x.s.adres(),await x.wejdz('piotr','trener')]))
for await(const l of process.stdin)break
for(const f of fin.reverse())await f()
