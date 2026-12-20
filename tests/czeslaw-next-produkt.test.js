const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root=path.resolve(__dirname,'..');
const strona=fs.readFileSync(path.join(root,'czeslaw-next.html'),'utf8').replaceAll('\r','');
test('wersja jednoplikowa zawiera oryginał, integralność skryptów i brak zewnętrznych tagów',()=>{
  const svg=fs.readFileSync(path.join(root,'czeslaw-next/studio/index.html'),'utf8')
    .replaceAll('\r','').match(/<section id="scena"[\s\S]+?<\/section>/)[0];
  assert.ok(strona.includes(svg));
  for (const [,s] of strona.matchAll(/<(?:script|style)>([\s\S]*?)<\/(?:script|style)>/g)) {
    assert.ok(strona.includes(crypto.createHash('sha256').update(s).digest('base64')));
  }
  assert.doesNotMatch(strona,/<script[^>]+src=|<link |localStorage|innerHTML|MediaRecorder|toDataURL|toBlob|supabase|\bwim\b|\bhof\b|unsafe-inline|unsafe-eval/i);
});
test('serwer wystawia tylko stronę i wątek, bez zgody na mikrofon',async t=>{
  const {serwer}=require('../czeslaw-next/produkt/serwer.cjs');
  const s=serwer();
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  t.after(()=>s.close());
  const url='http://127.0.0.1:'+s.address().port;
  for (const p of ['/czeslaw-next.html','/czeslaw-next/profil/szybki.js','/.git/config','/czeslaw-demo.html','/wagi/model.json']) {
    const r=await fetch(url+p);
    assert.equal(r.status,p.startsWith('/czeslaw-next')?200:404);
    if(r.ok) assert.match(r.headers.get('permissions-policy'),/microphone=\(\)/);
    await r.text();
  }
});
test('przerwanie mowy nie przywraca spóźnionej kwestii, brak zdalnego TTS',async()=>{
  const { kanal,polskie,funkcje }=await import('../czeslaw-next/produkt/system.mjs');
  let aktywna,ile=0;
  const w={document:{},navigator:{},performance,matchMedia:()=>({matches:false}),
    location:{protocol:'file:'},SpeechSynthesisUtterance:class {},clearTimeout,setTimeout,
    speechSynthesis:{getVoices:()=>[{lang:'pl',localService:false},{lang:'pl-PL',localService:true}],
      speak(u){aktywna=u;},cancel(){ile++;}}};
  assert.equal(funkcje(w).kamera,false);
  assert.equal(polskie(w).length,1);
  const k=kanal(w,{mowa:true,glos:0},()=>{},()=>{});
  assert.equal(k.powiedz('zdalne polecenie'),false);
  k.powiedz('witaj');
  const stare=aktywna;
  k.powiedz('cel');
  stare.onend();
  assert.ok(k.zajety());
  k.przerwij();
  assert.equal(ile,2);
  assert.equal(k.zajety(),false);
});
