import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export const sha=process.argv[2]
export function verify(){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
 assert.match(sha,/^[a-f0-9]{40}$/)
 assert.equal(git('rev-parse','HEAD'),sha)
 assert.equal(git('status','--porcelain'),'')
}
verify()
export const load=name=>import(pathToFileURL(resolve('one',name+'.mjs')))
const {klub}=await load('klub'),{platforma}=await load('platforma'),{dane,laboratoriumFit}=await load('dane')
export function open(file){
 const k=klub(file,laboratoriumFit)
 const p=platforma(dane,Date.now,null,null,k.korekty,k.wyniki,k.importy.odczyt)
 const session=()=>p.otworz('b2','bm','zawodnik')
 const a=session(),b=session()
 return {k,p,a,b,read:(s=a)=>p.wykonaj(s,'porownaj',{}),send:(w,s=a,host=p)=>k.importy.telefon(host,s,w),close:()=>k.zamknij()}
}
// Drugi odczyt kontekstu to kontrola po INSERT, przed COMMIT.
export function interrupt(p,callback){
 let n=0
 return {...p,kontekst(s){
  if(++n===2)callback()
  return p.kontekst(s)
 }}
}
export const run=i=>({id:'nr02_'+i,utc:Date.UTC(2023,0,1+i,9),strefa:'Europe/Warsaw',metry:4000+i,czas:1500+i,ruch:1470+i})
