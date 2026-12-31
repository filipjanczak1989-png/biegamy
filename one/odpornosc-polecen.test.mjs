// Śmieci w żądaniu to odmowa, a nie błąd serwera. Każde polecenie dostaje w każdej roli swój prawdziwy kształt, a potem ten sam z jednym polem
// zepsutym na kilka sposobów. Serwer ma odpowiedzieć kodem poniżej 500 i nie rzucić wyjątku, którego kod nie przewidział.
// Kształty pochodzą z nagranych prób (convergence/ksztalty-polecen.json). Są zmyślone, tak jak wszystkie dane prób.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swiat} from './studio/swiat-testowy.mjs'
import {nazwyPolecen} from './convergence/przeglad-odbioru.mjs'
import {DUZE} from './studio/index.mjs'

const json=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8')),KSZTALTY=json('convergence/ksztalty-polecen.json')
// Polecenia, które kończą sesję, zamykają konto albo organizację, oraz te, które rozmawiają z drugą stroną. Mają własne próby.
const POMIN=new Set(['demo','obserwuj','wyjdz','zmien','wejscie','wyloguj','genesis:usunKonto','genesis:zamknijOrganizacje','genesis:opusc','genesis:odwolaj','genesis:wyloguj','urzadzenie','zegarek','glos'])
const ZLE=[null,'',-1,1e308,[],{},'__proto__','2026-02-31','\u0000<b>'.repeat(40),[null]]
const KTO=[['k1','Z'],['tomek','T'],['wiola','W'],['max','M'],['rita','R']]
function polecenia(){
  const n=nazwyPolecen(),studio=Object.keys(json('convergence/uprawnienia-studio.json').role)
  return [...n.one.map(x=>[x,null]),...n.genesis.map(x=>['genesis',x]),...n.heritage.map(x=>['heritage',x]),...studio.map(x=>['studioOs',x])]
    .map(([typ,pod])=>({typ,pod,nazwa:pod?typ+':'+pod:typ})).filter(p=>!POMIN.has(p.nazwa)&&!POMIN.has(p.typ))
}

for(const [kto,litera] of KTO)test('śmieci w żądaniu nie wywołują błędu serwera: rola '+litera,async t=>{
  const x=await swiat(t,{osoby:2}),{s}=x,zle=[],kody=new Map()
  await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'polacz',zawodnik:'k1',trener:'tomek',klucz:'para'})
  await s.cmd(x.z.k1,'las','zawodnik',{typ:'udziel',odbiorca:'tomek',zakresy:['plan','treningi'],klucz:'zgoda'})
  await x.karnet('k1')
  const zajecia=await x.zajecia({prowadzacy:'tomek'})
  await x.zapisz('k1',zajecia)
  x.odNowa()
  let sesja,rewizja
  const wejdz=async()=>{x.odNowa();x.z[kto]=await s.zetonDla('sub-'+kto);sesja=await x.sesja(kto);rewizja=(await s.surowe('kontekst',{},sesja)).j?.rewizja}
  await wejdz()
  let ile=0
  async function pytaj({typ,pod,nazwa},q){
    // Numer osoby i zajęć z tego świata, żeby żądanie przeszło dalej niż pierwsze sprawdzenie.
    const tresc=pod?{...q,typ:pod}:q
    let r=await s.surowe(typ,tresc,sesja,rewizja)
    if([401,409].includes(r.s)){
      const k=await s.surowe('kontekst',{},sesja)
      if(k.s!==200)await wejdz()
      else rewizja=k.j.rewizja
      if(r.s===401)r=await s.surowe(typ,tresc,sesja,rewizja)
    }
    ile++
    kody.set(r.s,(kody.get(r.s)??0)+1)
    // Powiadomienia na telefon i Wiesław są na tym serwerze wyłączone i to jest cała odpowiedź, niezależnie od treści żądania.
    if(r.s>=500&&!((nazwa==='dodajTelefon'||nazwa.startsWith('czeslaw'))&&r.s===503))zle.push(nazwa+' '+JSON.stringify(q).slice(0,160)+' → '+r.s)
  }
  for(const p of polecenia()){
    if(p.typ==='studioOs'&&DUZE.includes(p.pod))continue
    const wzor=Object.fromEntries(Object.entries(KSZTALTY[p.nazwa]??{}).map(([k,v])=>[k,k==='cel'||k==='zawodnik'||k==='konto'||k==='klient'?'k1':k==='zajecia'?zajecia:v]))
    await pytaj(p,wzor)
    // Jedno pole zepsute, reszta prawdziwa. Do tego pole, którego nikt nie zna, i brak pola.
    for(const [n,k] of Object.keys(wzor).entries())for(const [m,v] of ZLE.entries())if((n+m)%2===0||m<3)await pytaj(p,{...wzor,[k]:v})
    for(const k of Object.keys(wzor))await pytaj(p,Object.fromEntries(Object.entries(wzor).filter(([n])=>n!==k)))
    for(const q of [{cel:null},{cel:{}},{id:[]},{konto:'__proto__'},{od:'x',do:{}},{nieznane:1}])await pytaj(p,q)
  }
  assert.deepEqual(zle,[],'odpowiedź 5xx na śmieci')
  assert.ok(ile>3000&&(kody.get(200)??0)>20,JSON.stringify([ile,...kody]))
})
