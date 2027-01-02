// Uruchamiaj w osobnym procesie Node. Brak plików wejściowych i wyjściowych.
import assert from 'node:assert/strict';
import {seria} from '../studio/seria.mjs';
import {adapterVision} from '../studio/adapter.mjs';
import {symuluj} from '../race/etapy.mjs';

const nic=()=>{};
const sesje=Number(process.argv[2]??10000);
assert.ok(Number.isInteger(sesje) && sesje>=100 && sesje<=100000);
assert.equal(typeof global.gc,'function','Użyj node --expose-gc');
const plan={format:'48h',tempo:360,petla:400,zatwierdzona:true,elektronika:true,gps:true,ultra:true};
let zakonczone=0;
let utraty=0;
function cykl(nr) {
  const kamera=nr%2===0;
  let indeks=0;
  const podglad=adapterVision(e=>{
    utraty++;
    return s.porty.vision({...e,nr:++indeks,sesja:nr});
  });
  const s=seria(nr,{
    wykonaj:nic,pokaz:nic,wstrzymaj:nic,odrzuc:nic,blad:assert.fail,
    zwolnij(){
      podglad.stop();
      zakonczone++;
    }
  });
  assert.equal(s.stan().wynik,0);
  for(const typ of ['start','przysiad',kamera?'kamera':'recznie']) assert.ok(s.panel({typ}));
  if(kamera) assert.ok(podglad.probka([],1));
  else assert.ok(s.panel({typ:'dodaj'}));
  assert.ok(s.panel({typ:'pauza'}));
  assert.equal(s.panel({typ:'dodaj'}),false);
  assert.ok(s.panel({typ:'wznow'}));
  const ukrycie=nr%3===0;
  if(ukrycie) assert.ok(s.system({typ:'ukrycie'}));
  else assert.ok(s.panel({typ:'stop'}));
  assert.equal(s.stan().wynik,kamera||ukrycie?0:1);
  assert.equal(s.stan().aktywnyGlos,false);
  assert.equal(s.stan().oczekuje,0);
  assert.equal(s.panel({typ:'dodaj'}),false);
  assert.equal(podglad.probka([],2),false);
  assert.equal(zakonczone,nr);
}

global.gc();
const cpu=process.cpuUsage();
const start=performance.now();
const zasoby=process.getActiveResourcesInfo().sort();
const sterta=[process.memoryUsage().heapUsed];
const kroki=[];
const wzor=symuluj(plan,true,20);
assert.equal(wzor.s,172800);
assert.equal(wzor.prognoza,null);
for(let i=1;i<=sesje;i++){
  const t=performance.now();
  cykl(i);
  kroki.push(performance.now()-t);
  if(i%Math.ceil(sesje/10)===0) {
    assert.deepEqual(symuluj(plan,true,20),wzor);
    global.gc();
    sterta.push(process.memoryUsage().heapUsed);
  }
}
assert.equal(utraty,Math.floor(sesje/2));
assert.deepEqual(process.getActiveResourcesInfo().sort(),zasoby);
kroki.sort((a,b)=>a-b);
const koszt=process.cpuUsage(cpu);
console.log(JSON.stringify({sesje,zakonczone,utraty,zasoby:zasoby.length,
  sciennyMs:performance.now()-start,cpuMs:(koszt.user+koszt.system)/1000,
  cyklP95Ms:kroki[Math.ceil(sesje*.95)-1],stertaKiB:sterta.map(n=>Math.round(n/1024))}));
