// Prawdziwe, niezmienione One 1.4.7 z wymyślonymi osobami. Kopia powstaje z gita w podanym katalogu, bez łatki. Wiesław One jest w niej wyłączony, tak jak w nominacji.
//   node obok/probne-one.mjs <katalog>      przy pierwszym użyciu tworzy katalog, potem uruchamia One i podaje adres
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
export const SHA_ONE='4a26efa24c374c6832dfd71c248f0777e93240ae'
export function kopiaOne(cel,sha=SHA_ONE){
  const k=resolve(cel);if(existsSync(join(k,'one/serwer.mjs')))return k
  if(existsSync(k))throw Error('Katalog istnieje i nie jest kopią One')
  const repo=fileURLToPath(new URL('../../',import.meta.url)),tar=execFileSync('git',['-C',repo,'archive','--format=tar',sha],{maxBuffer:2**30});mkdirSync(k,{recursive:true});execFileSync('tar',['-x','-C',k],{input:tar,maxBuffer:2**30});return k
}
const dzien=n=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+n*864e5)
export async function probneOne(katalog){
  const zOne=p=>import(pathToFileURL(join(resolve(katalog),'one',p)).href)
  const {srodowisko}=await zOne('convergence/srodowisko.mjs'),{SYSTEM}=await zOne('genesis/genesis.mjs'),{DOPUSZCZENIE}=await zOne('convergence/fit-probny.mjs')
  const sprzatanie=[],s=srodowisko({after:f=>sprzatanie.push(f)},{beta:'Zamknięta Beta',wieslaw:false})
  const zasiej=g=>{
    for(const id of ['op','ewa','piotr','ania','ela'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'});g.utworzOrganizacje('op',{id:'bm',nazwa:'Organizacja syntetyczna',wlasciciel:'ewa'})
    for(const [konto,rola] of [['piotr','trener'],['ania','zawodnik'],['ela','zawodnik']])g.nadajRole('ewa',{org:'bm',konto,rola})
    for(const z of ['ania','ela']){g.polaczZTrenerem('ewa',{org:'bm',zawodnik:z,trener:'piotr'});g.udzielZgody(z,{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})}
    g.dopusc('op',{org:'bm',...DOPUSZCZENIE})
  }
  await s.start(zasiej);const wejdz=(konto,rola='zawodnik')=>s.zaloguj(konto,'bm',rola),piotr=await wejdz('piotr','trener')
  for(const [cel,l] of [['ania',[[0,'Spokojny bieg',6000],[1,'Interwały',8000],[3,'Długi bieg',16000]]],['ela',[[1,'Spokojny bieg',5000]]]])for(const [wersja,[n,typ,metry]] of l.entries())await s.ok('zlecBieg',{cel,id:null,data:dzien(n),typ,metry,wersja},piotr)
  return {s,adres:s.adres(),wejdz,async zamknij(){for(const f of sprzatanie)await f()}}
}
if(import.meta.main){
  if(!process.argv[2])throw Error('Podaj katalog na kopię One')
  const o=await probneOne(kopiaOne(process.argv[2]));console.log('One 1.4.7 '+SHA_ONE.slice(0,8)+' bez łatki, wymyślone osoby: '+o.adres+'\nZatrzymanie: Ctrl+C')
  for(const z of ['SIGINT','SIGTERM'])process.once(z,()=>o.zamknij().finally(()=>process.exit(0)))
}
