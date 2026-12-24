// Dwie dostawy naraz (webhook i synchronizacja), wszystkie możliwe przeploty poleceń do dziennika. Prawdziwy kod obu funkcji z podanego drzewa, tabele w pamięci.
//   node przeploty.mjs <drzewo z kodem> <drzewo z tests/_importy.js, np. gałąź codex/biegamy-run-k2>
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
const D=resolve(process.argv[2]),T=resolve(process.argv[3]),dir=mkdtempSync(join(tmpdir(),'przeplot-')),plik=join(dir,'importy.cjs')
writeFileSync(plik,readFileSync(T+'/tests/_importy.js','utf8').replace("path.join(__dirname, '..', 'supabase', 'functions')",JSON.stringify(D+'/supabase/functions'))
  .replace("if (!o.ok) throw new Error('import odmówił: ' + JSON.stringify(o));",'if (!o.ok) globalThis.__odmowy++;'))
const {importy,wszystkiePrzeploty}=createRequire(import.meta.url)(plik),I=await importy(),O='2026-12-23T19:30:00Z'
const cicho=console.error;console.error=()=>{}
const bieg=(id,start)=>({id,type:'Run',distance:5000,moving_time:1800,elapsed_time:1800,average_heartrate:140,start_date:start,start_date_local:new Date(Date.parse(start)+3600e3).toISOString().slice(0,19),timezone:'Europe/Warsaw'})
const R=bieg('i1','2026-12-23T06:00:00Z'),W=bieg('i2','2026-12-23T18:00:00Z'),s=(...a)=>()=>I.sync(a,O),w=(...a)=>()=>I.webhook(a,O)
const wpis=(kiedy)=>({id:'A',athlete_id:I.KONTO,training_type:'Spokojny',distance_km:5,duration:'30:00',heart_rate:null,feel:'good',logged_at:'2026-12-23T11:00:00Z',created_at:kiedy,source:'manual',external_source:'app',external_id:'A'})
const RANO='2026-12-23T06:31:00Z',WIECZOREM='2026-12-23T19:00:00Z'
const uklady=[]
for(const [kiedy,k] of [['wpis z rana',RANO],['wpis z wieczora',WIECZOREM]])for(const [n,d] of [['webhook R | webhook W',[w(R),w(W)]],['webhook W | webhook R',[w(W),w(R)]],['sync RW | webhook R',[s(R,W),w(R)]],['sync RW | webhook W',[s(R,W),w(W)]],['sync RW | webhook RW',[s(R,W),w(R,W)]],['sync RW | sync RW',[s(R,W),s(R,W)]],['sync RW | webhook R | webhook W',[s(R,W),w(R),w(W)]]])
  uklady.push([kiedy+', dwa biegi: '+n,[wpis(k)],d,10])
for(const [n,d] of [['sync R | webhook R',[s(R),w(R)]],['webhook R | webhook R',[w(R),w(R)]],['sync R | sync R',[s(R),s(R)]]]){uklady.push(['wpis, jeden bieg: '+n,[wpis(RANO)],d,5]);uklady.push(['bez wpisu, jeden bieg: '+n,[],d,5])}
let razem=0,zle=0,odm=0
for(const [nazwa,wpisy,dostawy,km] of uklady){
  let brak=0,nadmiar=0,odmowy=0
  const ile=await wszystkiePrzeploty(()=>{globalThis.__odmowy=0;I.ustaw(wpisy)},dostawy,()=>{const suma=I.dziennik().reduce((a,x)=>a+Number(x.distance_km),0);if(suma<km)brak++;if(suma>km)nadmiar++;if(globalThis.__odmowy)odmowy++})
  razem+=ile;zle+=brak+nadmiar;odm+=odmowy
  console.log((brak||nadmiar||odmowy?'✖ ':'✔ ')+nazwa.padEnd(52),'przeplotów',String(ile).padStart(5),' brak biegu',String(brak).padStart(4),' nadmiar',String(nadmiar).padStart(4),' odmowa synchronizacji',String(odmowy).padStart(4))
}
console.log('RAZEM',razem,'przeplotów, zły wynik',zle,', odmowa synchronizacji',odm)
I.koniec();rmSync(dir,{recursive:true})
