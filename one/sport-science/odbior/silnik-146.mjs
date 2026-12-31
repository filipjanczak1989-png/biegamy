// Odbiór silnika One 1.4.6 na niezmienionej nominacji. Moduły czytane z KOPIA, żaden nie jest podmieniony ani zapisany.
//   KOPIA=/sciezka/do/nominacji node odbior/silnik-146.mjs [WYNIK=plik.json]
// Oczekiwania: wzorzec-146-silnik.py (Python, ułamki dokładne). Kadencja: pliki FIT z generatora wydania, oczekiwanie z rozpisu biegu.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const K=process.env.KOPIA,z=p=>import(K+'/one/'+p),W=JSON.parse(execFileSync('python3',['-I',new URL('./wzorzec-146-silnik.py',import.meta.url).pathname],{maxBuffer:2**28}))
const [{wykonanie,procent},{czesciowo,...ro},{INNA},{maloZroznicowany,forma,rodzajWagi},rek,{rozpisz},{granice},{swiatPrzebiegu,doFit},{czytajPrzebieg,przebieg,miary},{kadencjaNiewiarygodna}]=await Promise.all(['wykonanie.mjs','rodzaje.mjs','zespol-trenera.mjs','forma.mjs','rekordy.mjs','odcinki.mjs','okres.mjs','swiat-przebieg.mjs','przebieg.mjs','lapy.mjs'].map(z))
const g={},spr=(grupa,ok,opis)=>{const x=g[grupa]??={sprawdzen:0,rozbieznosci:[]};x.sprawdzen++;if(!ok)x.rozbieznosci.push(opis())},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
// Progi: cała droga plan + dziennik → wykonanie → znacznik „częściowo” i sygnał trenera (ta sama reguła co innaDlugosc w zespol-trenera.mjs, z jego progów INNA).
const jedn=(cel,w)=>wykonanie({plan:[{id:1,wersja:1,data:'2026-12-21',typ:'Spokojny bieg',...cel}],wpisy:[{dostawca:'reczny',id:'a',dzien:'2026-12-21',grupa:'bieg',rodzaj:null,...w}],reczne:[{jednostka:1,wersja:1,stan:'wykonany',dostawca:'reczny',wpis:'a'}],dzis:'2026-12-23'}).jednostki[0]
for(const p of W.progi){
  const j=jedn({metry:p.mialo},{metry:p.jest,czas:1800}),v=j.wykonanie?.procent?.metry
  spr('progi 70/130, dystans',j.stan==='wykonany'&&eq([70,100,130].map(n=>Math.sign(v-n)),p.znaki)&&Math.abs(v-p.p)<=.0501&&czesciowo(j)===(p.klasa==='częściowo')&&(v>=INNA[1])===(p.klasa==='ponad plan'),()=>({...p,jest:p.jest,procent:v,stan:j.stan}))
}
for(const p of W.progiCzas){
  if(p.mialo%60)continue
  const j=jedn({metry:null,minuty:p.mialo/60},{metry:null,czas:p.jest}),v=j.wykonanie?.procent?.sekundy
  spr('progi 70/130, czas',eq([70,100,130].map(n=>Math.sign(v-n)),p.znaki)&&czesciowo(j)===(p.klasa==='częściowo'),()=>({...p,procent:v}))
}
for(const m of W.monotonia)spr('monotonia, próg 2',maloZroznicowany?.(m.dni)===m.ponad,()=>m)
for(const t of W.tempo){
  t.biegi.forEach((b,i)=>spr('tempo jednego biegu',Math.abs(ro.tempoZPomiaru(b)-t.pojedyncze[i])<1e-9,()=>({b,jest:ro.tempoZPomiaru(b),ma:t.pojedyncze[i]})))
  const p=ro.pomiarTempa(t.biegi),s=ro.tempoSpokojnych(t.biegi)
  spr('tempo zbioru',p.calkowite.tempo===t.calkowite&&p.wRuchu.tempo===t.wRuchu&&p.calkowite.metry===t.metry,()=>({ma:[t.calkowite,t.wRuchu],jest:[p.calkowite.tempo,p.wRuchu.tempo]}))
  spr('tempo biegów spokojnych',t.spokojne===null?s===null:s?.podstawa===t.spokojne.podstawa&&s.tempo===t.spokojne.tempo,()=>({ma:t.spokojne,jest:s}))
}
for(const d of W.dystanse)spr('dystanse nominalne',rek.naDystansie(d.metry,d.nominalny)===d.jest,()=>d)
const NAZ={'5 km':5000,'10 km':10000,'półmaraton':21097.5,'maraton':42195}
for(const r of W.rekordy){
  const jest={}
  for(const x of rek.zestaw(r.wyniki,r.dzis)){const n=Object.keys(NAZ).find(k=>NAZ[k]===x.metry);if(n)jest[n]=Object.fromEntries(Object.entries(x.klasy).map(([k,v])=>{const s=y=>y?[y.setne,y.dzien]:null;return [k,{zyciowy:s(v.zyciowy),rok:s(v.rok),sezon:s(v.sezon),ile:v.ile}]}))}
  for(const n of Object.keys(NAZ))for(const k of rek.KLASY)spr('rekordy: życiowy, rok, sezon',eq(jest[n]?.[k]??null,r.ocz[n]?.[k]??null),()=>({n,k,ma:r.ocz[n]?.[k],jest:jest[n]?.[k]}))
}
for(const o of W.odcinki){const r=rozpisz(o.odcinki);spr('odcinki: suma dystansu i czasu',r.metry===o.metry&&r.sekundy===o.sekundy,()=>({ma:[o.metry,o.sekundy],jest:[r.metry,r.sekundy]}))}
for(const o of W.okresy){for(const k of ['tydzien','miesiac','rok'])spr('okresy kalendarzowe',eq(granice(o.d,k),o[k]),()=>({d:o.d,k,jest:granice(o.d,k)}));spr('okresy kalendarzowe',rek.sezon(o.d)===o.sezon,()=>({d:o.d,sezon:rek.sezon(o.d)}))}
// Kadencja: FIT zapisuje jedną nogę. Średnia z pliku wobec kadencji rozpisu; zły pomiar (ponad 260) nie wchodzi do średniej, a dystans i czas zostają.
for(const v of [2.2,2.5,2.8,3.1,3.4,3.8,4.2,4.8]){
  const s=swiatPrzebiegu([{s:900,v}],{ziarno:5,szum:0}),ma=Math.round((148+v*8)/2)*2,p=przebieg(czytajPrzebieg(doFit(s),'a.fit')),k=miary(p).kadencja?.srednia
  spr('kadencja z FIT',Math.abs(k-ma)<=1,()=>({v,ma,jest:k}))
  const zly={...s,probki:s.probki.map(x=>({...x,kad:x.kad*2}))},q=przebieg(czytajPrzebieg(doFit(zly),'b.fit'))
  spr('kadencja niemożliwa',!miary(q).kadencja?.srednia&&q.uwagi.some(u=>u.includes('Kadencja'))&&miary(p).metry>0&&miary(q).metry===miary(p).metry&&q.czas===p.czas,()=>({v,jest:miary(q).kadencja,uwagi:q.uwagi,d:[miary(q).metry,miary(p).metry]}))
}
for(const [k,ma] of [[180,null],[259,null],[260,null],[261,261],[340,340]])spr('kadencja, granica 260',kadencjaNiewiarygodna?.(Array(20).fill(k))===ma,()=>({k,jest:kadencjaNiewiarygodna?.(Array(20).fill(k))}))
spr('kadencja, granica 260',kadencjaNiewiarygodna?.([0,0,...Array(20).fill(170)])===null,()=>'zera')
const razem=Object.values(g).reduce((n,x)=>[n[0]+x.sprawdzen,n[1]+x.rozbieznosci.length],[0,0])
for(const [n,x] of Object.entries(g))console.log((x.rozbieznosci.length?'FAIL ':'PASS ')+n+': '+x.sprawdzen+' sprawdzeń, rozbieżności '+x.rozbieznosci.length+(x.rozbieznosci.length?' '+JSON.stringify(x.rozbieznosci.slice(0,3)):''))
console.log('RAZEM '+razem[0]+' sprawdzeń, rozbieżności '+razem[1])
if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(Object.fromEntries(Object.entries(g).map(([n,x])=>[n,{sprawdzen:x.sprawdzen,rozbieznosci:x.rozbieznosci.length,przyklady:x.rozbieznosci.slice(0,10)}])),null,1))
process.exitCode=razem[1]?1:0
