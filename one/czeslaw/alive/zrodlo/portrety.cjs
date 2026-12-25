// Portrety i warstwy Lite prosto z modelu: node portrety.cjs <adres warsztatu> <katalog alive> <katalog roboczy>
const {chromium}=require('playwright'),fs=require('fs'),{execFileSync:run}=require('child_process'),[,,adres,cel,rob]=process.argv
const P={spoczynek:{stan:'spoczynek',t:1},powitanie:{stan:'powitanie',t:1.25},sluchanie:{stan:'sluchanie',t:1.4},namysl:{stan:'namysl',t:1.4},mowienie:{stan:'mowienie',t:1.3},wyjasnianie:{stan:'wyjasnianie',t:2.2},motywowanie:{stan:'motywowanie',t:1.22},radosc:{stan:'radosc',t:1.3},gratulacje:{stan:'gratulacje',t:4.15},troska:{stan:'troska',t:1.4},ostrzezenie:{stan:'ostrzezenie',t:1.35},pozegnanie:{stan:'pozegnanie',t:1.05},niedowierzanie:{gest:'opieprz',t:1.5},duma:{emocja:'duma',t:1.3}}
const tylko=process.env.TYLKO?.split(',')
;(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});fs.mkdirSync(rob,{recursive:true})
const p=await b.newPage({viewport:{width:640,height:800},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(adres+'?kadr=popiersie&j=wysoki');await p.waitForFunction('window.gotowe',null,{timeout:60000})
for(const n in P){if(tylko&&!tylko.includes(n))continue;await p.evaluate(o=>zrob(o),P[n]);const strzal=async f=>p.screenshot({path:rob+'/'+f+'.png',omitBackground:true});if(!['niedowierzanie','duma'].includes(n)){for(const u of[0,1,2,3,4]){await p.evaluate(u=>{w.reczne.zycie.klatka({usta:u});w.reczne.rysuj()},u);await strzal(n+'-u'+u)}await p.evaluate(()=>{w.reczne.zycie.klatka({powieki:1});w.reczne.rysuj()});await strzal(n+'-m')}
await p.evaluate(()=>{w.reczne.zycie.krok(.0001);w.reczne.rysuj()});await strzal(n)}
await b.close()})()
