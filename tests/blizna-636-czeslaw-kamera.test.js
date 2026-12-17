const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gotowe = import('../js/czeslaw-kamera.mjs');
const punkt=(x,y)=>({x,y,score:1});
function sylwetka(typ) {
  const p=Array.from({length:17},()=>punkt(0,0));
  const uklady={gora:[[0,0],[0,40],[0,80],[0,120]],dol:[[0,0],[0,80],[40,80],[40,120]],plytko:[[0,0],[0,40],[30,70],[0,110]],deska:[[0,40],[50,40],[80,40],[100,40]],nisko:[[0,40],[50,55],[80,40],[100,40]],wysoko:[[0,40],[50,25],[80,40],[100,40]]};
  for(const [j,i] of [5,11,13,15].entries()) p[i]=punkt(...uklady[typ][j]);
  for(const i of [6,12,14,16]) p[i].score=0;
  return p;
}
async function proba(cwiczenie) {
  await gotowe;const m=globalThis.BM_CZESLAW_KAMERA;const a=m.utworz(cwiczenie);let t=0;
  return {m,seria(typ,n=20){let w;for(let i=0;i<n;i++)w=a.krok(typeof typ==='string'?sylwetka(typ):typ,t+=70);return w;}};
}
test('kąty',async()=>{const {m}=await proba();assert.equal(m.kat(punkt(0,1),punkt(0,0),punkt(1,0)),90);assert.equal(m.kat(punkt(-1,0),punkt(0,0),punkt(1,0)),180);});
test('pełny przysiad',async()=>{const a=await proba();a.seria('gora');a.seria('dol');assert.equal(a.seria('gora').licznik,1);});
test('płytki przysiad',async()=>{const a=await proba();a.seria('gora');a.seria('plytko');assert.equal(a.seria('gora').licznik,0);});
test('drgania bez powrotu',async()=>{const a=await proba();a.seria('gora');a.seria('dol');for(let i=0;i<5;i++){a.seria('plytko');assert.equal(a.seria('dol').licznik,0);}});
test('utrata punktów kasuje rozpoczęte powtórzenie',async()=>{const a=await proba();a.seria('gora');a.seria('dol');const w=a.seria([],1);assert.equal(w.licznik,0);assert.equal(w.wskazowka,'Nie widzę cię całego. Odsuń się trochę.');assert.equal(a.seria([],1).mowa.length,0);assert.equal(a.seria('gora').licznik,0);});
test('deska poprawna',async()=>{const a=await proba('deska');assert.ok(a.seria('deska').czas>0);});
test('zamknięta lista kwestii',async()=>{const a=await proba();const lista=a.m.kwestie();assert.equal(new Set(lista).size,lista.length);for(const typ of ['gora','dol','plytko'])for(const x of a.seria(typ).mowa)assert.ok(lista.includes(x));assert.ok(lista.every(x=>!/[—–]/.test(x)));});
test('prywatność źródeł',()=>{for(const plik of ['js/czeslaw-kamera.mjs','czeslaw-kamera.html','css/czeslaw-kamera.css']){const kod=fs.readFileSync(path.join(__dirname,'..',plik),'utf8');assert.doesNotMatch(kod,/toDataURL|toBlob|MediaRecorder|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|innerHTML|[—–]/);}});
