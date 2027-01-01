// Wyłącznie do długich prób liczenia. Miesiąc klubu robi 35 791 wymuszeń zapisu na dysk. Na Linuksie jedno trwa 0,03 ms, na dysku wirtualnej maszyny Windows około 20 ms,
// więc sama próba czekała tam kilkanaście minut. Trwałość zapisu sprawdzają osobne próby (świadek, nagłe zatrzymanie), a ta sprawdza wyłącznie liczby.
import {DatabaseSync} from 'node:sqlite'
export function bezCzekania(){
  const znane=new WeakSet(),{exec,prepare}=DatabaseSync.prototype,przed=db=>{if(!znane.has(db)){znane.add(db);exec.call(db,'PRAGMA synchronous=OFF')}}
  DatabaseSync.prototype.exec=function(sql){przed(this);return exec.call(this,sql.replaceAll('synchronous=FULL','synchronous=OFF'))}
  DatabaseSync.prototype.prepare=function(...a){przed(this);return prepare.apply(this,a)}
}
