const test=require('node:test');
const assert=require('node:assert/strict');
let api;
test.before(async()=>{api=await import('../czeslaw-next/produkt/urzadzenie.mjs');});
function sylwetka() {
  return {score:.8,keypoints:Array.from({length:17},(_,i)=>({x:320,y:100+18*i,score:.8}))};
}
test('kadr wymaga ciągłych punktów, nie przyjmuje starych ani niepełnych próbek',()=>{
  const k=api.kadr();
  const a=sylwetka();
  const daj=(t,wiek=200)=>k.probka([a],640,480,t,wiek);
  for(const t of [0,250,500,750,899]) assert.equal(daj(t),'ustawianie');
  assert.equal(daj(900,250),'widoczna');
  assert.ok(k.aktualny(1150));
  assert.equal(k.aktualny(1151),false);
  assert.equal(daj(1151),'ustawianie');
  assert.equal(daj(1151),'brak');
  assert.equal(daj(1200,251),'brak');
  assert.equal(k.probka([a,a],640,480,1300,1),'brak');
  const zle=sylwetka();
  zle.keypoints.forEach(p=>{p.y=100;});
  assert.equal(k.probka([zle],640,480,1350,1),'brak');
  a.keypoints[16].x=0;
  assert.equal(daj(1400),'brak');
  a.keypoints[16].x=320;
  a.keypoints[0].score=NaN;
  assert.equal(daj(1500),'brak');
  assert.equal(k.aktualny(1500),false);
});
test('diagnostyka rozróżnia Chromium na ChromeOS i brak WebGL bez pytania o kamerę',()=>{
  const w={document:{createElement:()=>({getContext:()=>null})},location:{protocol:'file:'},
    navigator:{userAgent:'Test CrOS x86_64',maxTouchPoints:2,gpu:{}},WebAssembly};
  const d=api.mozliwosci(w);
  assert.equal(d.system,'ChromeOS');
  assert.equal(d.wasm,true);
  assert.equal(d.gl,false);
  assert.equal(d.gpu,true);
  assert.equal(d.watek,false);
  assert.equal(d.dotyk,true);
  assert.ok(!JSON.stringify(d).includes('x86_64'));
  let n=0;
  w.document.createElement=()=>({getContext:()=>({getExtension:()=>({loseContext:()=>n++})})});
  assert.equal(api.mozliwosci(w).gl,true);
  assert.equal(n,1);
});
test('synteza odrzuca spóźnioną granicę słowa po przerwaniu',async()=>{
  const {kanal}=await import('../czeslaw-next/produkt/system.mjs');
  let u,n=0;
  const w={performance,clearTimeout,setTimeout,SpeechSynthesisUtterance:class {},
    speechSynthesis:{speak:x=>{u=x;},cancel(){},getVoices:()=>[{lang:'pl-PL',localService:true}]}};
  const m=kanal(w,{glos:0,mowa:true,tempo:1},()=>{},()=>{},()=>{n++;});
  m.powiedz('witaj');
  u.onstart();
  u.onboundary({name:'word'});
  m.przerwij();
  u.onboundary({name:'word'});
  assert.equal(n,1);
});
