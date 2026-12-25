import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
const {pomiar}=await import(resolve('one/convergence/pomiar-panelu.mjs'))
const direct=global.fetch
// Osobna próba diagnostyczna. Wymuś nowe połączenie, żeby nie korzystać z gniazda sprzed generowania 150 000 rekordów.
global.fetch=async (url,options)=>{
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const r=await direct(url,{...options,headers:{...options.headers,connection:'close'}})
 const req=JSON.parse(options.body)
 console.log(req.typ,r.status)
 return r
}
const x=await pomiar(+process.argv[2])
console.log(JSON.stringify(x))
assert.equal(x.liczba,+process.argv[2])
