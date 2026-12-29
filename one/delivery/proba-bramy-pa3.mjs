// PA3-04. Wyłącznie lokalny test na oddzielnym, syntetycznym studio.
// Nie uruchamiaj na katalogu użytkowników. Nie wypisuj ciał odpowiedzi, cookie ani błędów zawierających token.
import {request} from 'node:https'
import {resolve,basename,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {hostDom,katalogDom,sprawdzDom} from './dom.mjs'

const dir=process.env.BM_ZYWE,sha=process.env.BM_PARA_SHA
let etap='kopie',br
function wymagaj(ok){if(!ok)throw Error('Odmowa')}
async function test(){
 wymagaj(dir&&basename(dir)==='proba-bramy'&&resolve(dir)===join(process.env.LOCALAPPDATA,'BiegaMy-Delivery','PersonalII-'+sha.slice(0,8),'proba-bramy')&&(!existsSync(join(dir,'telefony.json'))||readFileSync(join(dir,'telefony.json'),'utf8').trim()==='[]')&&!process.env.BM_ONE_LAN)
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:'pipe',windowsHide:true}).trim()
 wymagaj(/^[a-f0-9]{40}$/.test(sha)&&git('rev-parse','HEAD')===sha&&!git('status','--porcelain'))
 wymagaj(JSON.parse(readFileSync(process.env.BM_ONE_ALPHA,'utf8')).sha===sha)
 const tlsDir=katalogDom(process.env.LOCALAPPDATA)
 sprawdzDom(tlsDir)
 const konta=JSON.parse(readFileSync(join(dir,'konta.json'),'utf8'))
 const prywatne=konta.flatMap(x=>[x.email,x.haslo,x.sekret,x.totp]).filter(x=>typeof x==='string'&&x.length>4)
 wymagaj(prywatne.length>0)
 const modul=async n=>import(pathToFileURL(resolve('one/zywe/'+n+'.mjs')))
 const {brama}=await modul('brama')
 const {parowanie,URZADZENIE_MS}=await modul('parowanie')
 etap='czas'
 let ms=0
 const p=parowanie({teraz:()=>ms})
 function odmowa(fn){try{fn()}catch{return}throw Error()}
 const kod=p.zapros('filip')
 ms+=120000
 odmowa(()=>p.potwierdz(kod))
 const z=p.potwierdz(p.zapros('kasia'))
 wymagaj(p.wniosek(z,()=>true)&&URZADZENIE_MS===2592000000)
 ms+=URZADZENIE_MS
 odmowa(()=>p.wniosek(z,()=>true))
 etap='start'
 const start=()=>brama({dom:hostDom,dir,tlsDir,nasluch:{adres:'127.0.0.1',port:0}})
 br=await start()
 const req=(cookie,path,status,body,origin=br.origin)=>new Promise((ok,fail)=>{
  const q=request({...br.opcje,path,method:body?'POST':'GET',headers:{...br.opcje.headers,cookie,origin,'content-type':'application/json'}},r=>{
   let s=''
   r.on('data',d=>s+=d).on('error',fail).on('end',()=>{
    if(r.statusCode!==status||prywatne.some(x=>s.includes(x))||/"(osobyProbne|haslo|password|sekret|totp|refresh_token|kod)"\s*:/i.test(s))return fail(Error())
    try{ok({data:s?JSON.parse(s):{},token:r.headers['set-cookie']?.[0]})}catch{fail(Error())}
   })
  })
  q.setTimeout(15000,()=>q.destroy(Error())).on('error',fail).end(body&&JSON.stringify(body))
 })
 const v1=async(c,q,status=200)=>(await req(c,'/v1',status,{typ:'wejscie',q})).data
 async function login(c,id){
  const w=await v1(c,{typ:'dostawcy'})
  wymagaj(w.dostawcy?.length===1&&w.dostawcy[0].nazwa==='telefon'&&w.dostawcy[0].publiczne?.parowanie===true)
  const {dowod}=(await req(c,'/para/dowod',200,{})).data
  wymagaj(dowod)
  const q={typ:'zaloguj',dostawca:'telefon',dowod}
  const a=await v1(c,q)
  wymagaj(a.konto===id&&a.zeton)
  await v1(c,q,401)
  wymagaj((await v1(c,{typ:'ja',zeton:a.zeton})).nazwa.toLowerCase()===id)
 }
 async function polacz(id){
  etap='zaproszenie '+id
  const body={kod:br.zapros(id)}
  await req('','/para',403,body,'https://example.invalid')
  const {data,token}=await req('','/para',200,body)
  wymagaj(data.nazwa.toLowerCase()===id&&/^__Host-OneLab=[\w-]{43}; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict; Path=\/$/.test(token))
  await req('','/para',403,body)
  const c=token.split(';')[0]
  etap='wersja '+id
  wymagaj((await req(c,'/alpha/release',200)).data.sha===sha)
  etap='konto '+id
  await login(c,id)
  return c
 }
 const f=await polacz('filip'),k=await polacz('kasia')
 etap='odwołanie'
 wymagaj(f!==k&&br.odwolaj(br.telefony().find(x=>x.id==='filip').nr))
 await req(f,'/para/dowod',403,{})
 etap='restart'
 await br.zamknij()
 br=await start()
 await req(f,'/para/dowod',403,{})
 await login(k,'kasia')
 await polacz('filip')
 etap='wylogowanie'
 br.wyloguj('kasia')
 br.wyloguj('filip')
 await req(k,'/para/dowod',403,{})
 wymagaj(!br.telefony().length)
}
try{await test();console.log('HTTPS OK',sha)}
catch{console.log('BLOCK',etap);process.exitCode=1}
finally{await br?.zamknij()}
