// Usuwanie plików i katalogów zamiast fs.rmSync. W Node 24 na Windows rmSync z wymuszeniem po cichu nie usuwa niczego, gdy w ścieżce jest polska litera,
// na przykład w nazwie użytkownika (próba na Windows, 01.01.2027, Node 24.12). Stara kopia albo dane usuniętej osoby zostałyby na dysku bez śladu błędu.
import {chmodSync,copyFileSync,lstatSync,mkdirSync,readdirSync,rmdirSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
const czekaj=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms)
// Program antywirusowy albo indeksowanie trzyma czasem plik przez chwilę.
function ponow(f,p){
  for(let i=0;;i++)try{return f()}catch(e){
    if(e.code==='ENOENT')return
    if(i>=10||!['EBUSY','EPERM','EACCES','ENOTEMPTY'].includes(e.code)||process.platform!=='win32')throw e
    try{chmodSync(p,0o600)}catch{}
    czekaj(20*(i+1))
  }
}
// Brak pliku nie jest błędem. Dowiązanie usuwamy samo, bez tego, na co wskazuje.
export function usun(p){
  let s
  try{s=lstatSync(p)}catch(e){if(['ENOENT','ENOTDIR'].includes(e.code))return;throw e}
  if(!s.isDirectory())return ponow(()=>unlinkSync(p),p)
  for(const n of readdirSync(p))usun(join(p,n))
  ponow(()=>rmdirSync(p),p)
}
// Zamiast fs.cpSync, z tego samego powodu. Kopiuje plik albo cały katalog. Dowiązań w naszych katalogach nie ma, więc je pomija.
export function kopiuj(z,na){
  const s=lstatSync(z)
  if(s.isFile())return copyFileSync(z,na)
  if(!s.isDirectory())return
  mkdirSync(na,{recursive:true})
  for(const n of readdirSync(z))kopiuj(join(z,n),join(na,n))
}
