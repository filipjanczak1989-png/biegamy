// Uśpienie w Chromium bez mikrofonu i lektora: Date.now skacze o podany czas, performance.now idzie dalej, jak u Astry III (runda X).
// Symulacja zegara, a nie prawdziwy sen komputera. Tego dowodzi dopiero próba na sprzęcie.
//   node sen-przegladarka.mjs http://127.0.0.1:8765
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch(),wyniki=[]
// Dwa widoki na tym samym rdzeniu: techniczny (podaje zegar ścienny) i Alive III Astry II (podaje tylko performance.now). Żaden plik widoku nie jest zmieniany.
const WIDOKI={technika:{url:'/technika.html',start:'#rozmowa',odp:'#odpowiedz',zgoda:async p=>{await p.check('#zgoda')}},
  alive:{url:'/',start:'#talk',odp:'#reply',zgoda:async p=>{await p.click('#settings summary');await p.check('#consent');await p.click('#settings summary')}}}
const at=p=>p.evaluate(async()=>{const m=window.__proba??await import('/proba.mjs');return {ucho:m.ucho.aktywne(),mowi:Boolean(m.usta.mowi()),powiedziane:m.usta.powiedziane.length}})
const mow=(p,t)=>p.evaluate(async t=>{const m=window.__proba??await import('/proba.mjs');return m.ucho.slychac(t,{})},t)
const az=async(p,f,n)=>{for(let i=0;i<100;i++){if(f(await at(p)))return;await p.waitForTimeout(100)}throw Error('nie doczekałem: '+n)}
const sen=(p,ms)=>p.evaluate(ms=>window.__sen(ms),ms)
async function proba(widok,nazwa,ms,f){
  const w=WIDOKI[widok],p=await b.newPage()
  await p.addInitScript(()=>{const d=Date.now.bind(Date);let x=0;Date.now=()=>d()+x;window.__sen=ms=>{x+=ms}
    const f=window.fetch;window.__trzymaj=false;window.fetch=async(...a)=>{const r=await f(...a);if(window.__trzymaj&&/"ask"/.test(String(a[1]?.body??'')))await new Promise(r=>{window.__pusc=r});return r}})
  try{await p.goto(process.argv[2]+w.url);await p.waitForSelector(w.start+':not([disabled])',{timeout:8000});await w.zgoda(p);await p.click(w.start);await az(p,x=>x.ucho,'nasłuch');await f(p,ms,w);wyniki.push([widok,nazwa,ms/60000+' min','dobrze'])}
  catch(e){wyniki.push([widok,nazwa,ms/60000+' min','ŹLE: '+e.message.split('\n')[0]])}
  await p.close()
}
const cisza=async p=>{const n=(await at(p)).powiedziane;for(let i=0;i<8;i++){await p.waitForTimeout(500);if(i>4){const x=await at(p);assert.equal(x.ucho,false,'mikrofon wrócił albo został');assert.equal(x.mowi,false,'lektor czyta')}}assert.equal((await at(p)).powiedziane,n,'lektor coś powiedział po obudzeniu')}
const PROBY=[
  ['nasłuch, potem świadome kliknięcie',async(p,ms,w)=>{await sen(p,ms);await cisza(p);await p.click(w.start);await az(p,x=>x.ucho,'nasłuch po kliknięciu')}],
  ['odpowiedź po obudzeniu',async(p,ms,w)=>{await p.evaluate(()=>{window.__trzymaj=true});await mow(p,'Co sądzisz o jazzie?');await p.waitForFunction(()=>window.__pusc,null,{timeout:8000});const przed=await p.textContent(w.odp);await sen(p,ms);await p.evaluate(()=>window.__pusc());await cisza(p);assert.ok(!/Symulacja bez Haiku/.test(await p.textContent(w.odp)),'stara odpowiedź na ekranie: '+przed.length)}],
  ['odczyt w toku',async(p,ms)=>{await mow(p,'Co sądzisz o jazzie?');await az(p,x=>x.mowi,'odczyt');await sen(p,ms);await cisza(p)}]
]
await Promise.all(Object.keys(WIDOKI).flatMap(w=>PROBY.map(([n,f])=>proba(w,n,120000,f))))
await Promise.all(Object.keys(WIDOKI).flatMap(w=>PROBY.map(([n,f])=>proba(w,n,8*3600000,f))))
console.table(wyniki);await b.close();process.exitCode=wyniki.some(w=>w[3]!=='dobrze')?1:0
