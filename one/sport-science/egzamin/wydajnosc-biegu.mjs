// Pomiary czasu, pamięci i wielkości pakietu. Wszystko na tej maszynie, bez sieci i bez modelu. Uruchomienie: node --expose-gc egzamin/wydajnosc-biegu.mjs
import {performance} from 'node:perf_hooks'
import {doFit} from '../../swiat-przebieg.mjs'
import {czytajPrzebieg,przebieg} from '../../przebieg.mjs'
import {PRZYKLADY,zbuduj,zbudujPrzyklad,dziennikProbny} from '../przyklady-biegu.mjs'
import {calaAnaliza} from '../calosc-biegu.mjs'
import {odpowiedzBiegu} from '../odpowiedzi-biegu.mjs'
import {pakietBiegu} from '../pakiet-biegu.mjs'
import {nowyKontekst,pamiecAnaliz,skrotAnalizy} from '../kontekst-biegu.mjs'
import {sprawdzOdpowiedz} from '../walidator-biegu.mjs'
const ms=(f,n=5)=>{const l=[];let w;for(let i=0;i<n;i++){const t=performance.now();w=f();l.push(performance.now()-t)}l.sort((a,b)=>a-b);return [l[n>>1],w,l.at(-1)]},z1=x=>Math.round(x*10)/10,w={}
const zrob=(km,co=1)=>{const s=zbuduj([{m:km*1000,tempo:360}]);if(co>1)s.probki=s.probki.filter((_,i)=>i%co===0);return doFit(s)},wpis=p=>({dostawca:'fit',id:'p',wersja:1,utc:Date.UTC(2026,9,3,7),dzien:'2026-10-03',grupa:'bieg',metry:Math.round(p.metry),czas:Math.round(p.czas),ruch:Math.round(p.czas),rodzaj:null})
const dz=dziennikProbny()
w.dlugosc=[5,10,21.1,42.2,83.3].map(km=>{const b=zrob(km),[tc,p]=ms(()=>przebieg(czytajPrzebieg(b,'a.fit'),0)),[ta,a,maks]=ms(()=>calaAnaliza({wpis:wpis(p),przebieg:p,dziennik:dz}));return {km,probek:p.probki.length,czytanieMs:z1(tc),analizaMs:z1(ta),najdluzejMs:z1(maks),skrotKB:z1(JSON.stringify(skrotAnalizy(a.raport)).length/1024)}})
// Pięć lat historii: trzy biegi w tygodniu.
const piec=[];for(let r=0;r<5;r++)for(const x of dziennikProbny({do:(2026-r)+'-10-02'}).slice(-156))piec.push({...x,id:x.id+'-'+r})
const pp=przebieg(czytajPrzebieg(zrob(10),'a.fit'),0);w.piecLat={wpisow:piec.length,analizaMs:z1(ms(()=>calaAnaliza({wpis:wpis(pp),przebieg:pp,dziennik:piec}))[0])}
const wsz=PRZYKLADY.map(zbudujPrzyklad)
w.osoby=[1,10,100,500].map(n=>{globalThis.gc?.();const m0=process.memoryUsage().heapUsed,t=performance.now(),trzymaj=[];for(let i=0;i<n;i++){const x=wsz[i%wsz.length];trzymaj.push(skrotAnalizy(calaAnaliza(x).raport))}const s=performance.now()-t;globalThis.gc?.();return {osob:n,razemMs:Math.round(s),naOsobeMs:z1(s/n),pamiecSkrotowMB:z1((process.memoryUsage().heapUsed-m0)/2**20)}})
const a=calaAnaliza(wsz[9]),Q=['Co sądzisz o tym biegu?','Na którym powtórzeniu zwolniłem?','A samo tętno?','Jakie miałem przerwy?']
w.rozmowa={pytanieMs:z1(ms(()=>Q.map(q=>odpowiedzBiegu({...a,pytanie:q,zgody:{zdrowie:true}})),20)[0]/Q.length*10)/10,kontrolaMs:z1(ms(()=>{const o=odpowiedzBiegu({...a,pytanie:Q[0],zgody:{zdrowie:true}});return sprawdzOdpowiedz(o.tresc,o.fakty)},20)[0])}
w.pakiety=Object.fromEntries(['szybki','standardowy','poglebiony'].map(poziom=>{const l=wsz.flatMap(x=>{const c=calaAnaliza(x);return Q.map(pytanie=>pakietBiegu(c,{poziom,pytanie,zgody:{model:true,sport:true,zdrowie:true}}).rozmiar)}),t=l.map(x=>x.tokeny).sort((p,q)=>p-q);return [poziom,{srodkowy:t[t.length>>1],p95:t[Math.floor(t.length*.95)],najwiecej:t.at(-1),znakiSrodkowe:l.map(x=>x.znaki).sort((p,q)=>p-q)[l.length>>1]}]}))
const pa=pamiecAnaliz(),Kk=(wersja,zg)=>nowyKontekst({osoba:'A',wpis:{dostawca:'fit',id:'1',wersja},zgody:zg}),zg={model:true,sport:true,zdrowie:true};for(let i=0;i<20;i++)pa.wez(Kk(1,zg),()=>calaAnaliza(wsz[9]));pa.wez(Kk(2,zg),()=>calaAnaliza(wsz[9]));pa.wez(Kk(2,{...zg,zdrowie:false}),()=>calaAnaliza(wsz[9]))
w.pamiecAnaliz={pytan:22,...pa.licznik,wpisowNaKoncu:pa.rozmiar()}
console.log(JSON.stringify(w,null,1))
