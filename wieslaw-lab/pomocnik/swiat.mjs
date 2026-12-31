// Wspólne przygotowanie prób: prawdziwe One z łatką (przygotuj-one.mjs) w jednym procesie i prawdziwa usługa pomocnika na gnieździe w drugim albo w tym samym.
// ONE_POMOCNIK: katalog kopii One. Bez niego próby na prawdziwym One są pomijane z jawnym powodem.
import {existsSync,mkdtempSync,rmSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {zbudujPomocnika} from './silnik.mjs'
import {serwerPomocnika} from './usluga.mjs'
export const KATALOG=process.env.ONE_POMOCNIK??null,BEZ_ONE=KATALOG&&existsSync(join(KATALOG,'one/serwer.mjs'))?false:'brak kopii One: node pomocnik/przygotuj-one.mjs <katalog>, potem ONE_POMOCNIK=<katalog>'
export const zOne=p=>import(pathToFileURL(join(KATALOG,'one',p)).href)
export const czekaj=ms=>new Promise(r=>setTimeout(r,ms))
export async function az(f,ms=4000){const od=performance.now();for(;;){const w=await f();if(w)return w;if(performance.now()-od>ms)throw Error('nie doczekano: '+f);await czekaj(25)}}
export const gniazdoW=dir=>process.platform==='win32'?'\\\\.\\pipe\\wieslaw-'+process.pid+'-'+Math.random().toString(36).slice(2):join(dir,'w.sock')
// Usługa w procesie próby: można jej podać dowolny model, czytnik i zegar.
export async function uslugaTu(gniazdo,o={}){
  const p=zbudujPomocnika(o),s=serwerPomocnika(p);if(process.platform!=='win32')rmSync(gniazdo,{force:true});s.listen(gniazdo);await once(s,'listening')
  let z=false;return {...p,async stop(){if(z)return;z=true;s.closeAllConnections();s.close();p.zamknij()}}
}
// Usługa jako osobny proces, dokładnie tak, jak uruchomi ją integrator.
export async function uslugaObok(gniazdo,...a){
  const p=spawn(process.execPath,[fileURLToPath(new URL('./usluga.mjs',import.meta.url)),gniazdo,...a],{stdio:['ignore','pipe','inherit'],env:{...process.env,NODE_NO_WARNINGS:'1'}})
  let t='';p.stdout.setEncoding('utf8');p.stdout.on('data',d=>{t+=d});await az(()=>t.includes('gotowy'),10000);return {proces:p,opis:()=>t,zabij:async()=>{if(p.exitCode===null&&p.signalCode===null){p.kill('SIGKILL');await once(p,'exit')}},zatrzymaj:s=>p.kill(s)}
}
// Model próbny: zapisuje każde żądanie i odpowiada tym, co poda próba. live:true włącza rezerwacje kosztów, ale nie ma sieci.
export function modelProbny(odpowiedz=()=>'Dobrze, słucham.',{cost=.00003}={}){
  const zadania=[];return {model:'claude-haiku-5-5',live:true,zadania,async ask(b,s){zadania.push(b);const w=await odpowiedz(b,s,zadania.length);return typeof w==='string'?{text:w,cost,input:100,output:20}:w}}
}
export async function swiatPomocnika(t,{usluga='tu',model=undefined,opcje={},srodowisko={},przed=null,dziennik=false}={}){
  const {swiat}=await zOne('convergence/swiat-fit.mjs'),dir=mkdtempSync(join(tmpdir(),'pomocnik-')),gniazdo=gniazdoW(dir),env={BM_POMOCNIK:fileURLToPath(new URL('./one.mjs',import.meta.url)),BM_POMOCNIK_GNIAZDO:gniazdo,BM_POMOCNIK_PLIK:join(dir,'wybor.sqlite')},bylo={}
  for(const [k,v] of Object.entries(env)){bylo[k]=process.env[k];process.env[k]=v}
  await przed?.({dir,gniazdo})
  // dziennik: 31 dni prawdziwego planu i dziennika zawodniczki z prób One.
  const pelny=dziennik?await (await zOne('convergence/swiat-dziennik.mjs')).dziennik(t):null,x=pelny?.x??await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wieslaw:true,...srodowisko}})
  const start=async(o={})=>w.u=usluga==='obok'?await uslugaObok(gniazdo,'--katalog',join(dir,'dane'),...(o.argumenty??[])):await uslugaTu(gniazdo,{katalog:join(dir,'dane'),zegar:()=>Date.now(),engine:model,...opcje,...o})
  const w={x,s:x.s,ania:pelny?.ania??null,dir,gniazdo,u:null,start,async stop(){await (w.u?.stop?.()??w.u?.zabij?.());w.u=null}}
  if(usluga!=='brak')await start()
  t.after(async()=>{await w.stop();for(const [k,v] of Object.entries(bylo))if(v===undefined)delete process.env[k];else process.env[k]=v;rmSync(dir,{recursive:true,force:true})})
  w.pyta=(sesja,tekst,o={})=>x.s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',...o},sesja)
  w.ustaw=(sesja,q)=>x.s.ok('czeslawPomocnikUstaw',q,sesja)
  w.stan=sesja=>x.s.ok('czeslawPomocnikStan',{},sesja)
  return w
}
