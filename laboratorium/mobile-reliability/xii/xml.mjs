import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
import {readFileSync} from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const p=await b.newPage({offline:true})
 await p.route('**/*',r=>{
  const n=r.request().url().split('/').at(-1)
  if(!n)return r.fulfill({body:'<main/>'})
  if(!['lapy.mjs','swiat-przebieg.mjs'].includes(n))return r.abort()
  return r.fulfill({contentType:'text/javascript',body:readFileSync('one/'+n)})
 })
 await p.goto('http://127.0.0.1:8137/')
 console.log(JSON.stringify(await p.evaluate(async()=>{
  const {czytajGpx,czytajTcx}=await import('/lapy.mjs')
  const {swiatPrzebiegu,doGpx,doTcx}=await import('/swiat-przebieg.mjs')
  const t=swiatPrzebiegu([{s:1500,v:3}],{utc:Date.UTC(2026,1,1,6),szum:0})
  return {gpx:{lapy:czytajGpx(doGpx(t)),potwierdzam:true},tcx:{lapy:czytajTcx(doTcx(t)),zrodlo:'tcx',potwierdzam:true}}
 })))
}finally{await b.close()}
