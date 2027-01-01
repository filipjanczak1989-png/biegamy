import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './one/convergence/swiat-zegarka.mjs'
import * as display from './one/wybor-pomiaru.mjs'
for(const wybor of ['duplikat','osobny'])test(wybor,async t=>{
 const x=await swiat(t),{s,icu}=x,u=await x.wejdz('ola'),base=Date.now()-3*86400000
 icu.dodaj('i7',base,5000,1530)
 icu.dodaj('i7',base+3720000,5000,1530)
 await x.polacz(u,'i7')
 const st=await x.zeg(u,{typ:'stan'}),w=st.czekaja[0]
 if(!w){console.log('no prompt',st.liczby.wDzienniku);assert.equal(st.liczby.wDzienniku,2);return}
 const options=display.odpowiedzi(w,w.podpowiedz),hint=display.roznicaZegara(w.kolizje[0])
 const q={typ:'rozstrzygnij',id:w.id,wybor,dziennik:st.dziennik}
 const calls=[]
 for(let i=0;i<3;i++)calls.push((await s.post('zegarek',q,u)).s)
 await x.restart()
 const v=await x.wejdz('ola'),end=await x.pobierz(v)
 console.log('CHOICE',JSON.stringify({wybor,hint,options,calls,before:st.liczby.wDzienniku,after:end.liczby.wDzienniku,pending:end.czekaja.length}))
 assert.equal(end.liczby.wDzienniku,wybor==='duplikat'?1:2)
 assert.equal(end.czekaja.length,0)
})
