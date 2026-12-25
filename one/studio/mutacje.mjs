// Każda zmiana psuje jedno zabezpieczenie Studio OS. Testy muszą ją zauważyć. Zapisuje w plikach, więc uruchamiaj w osobnej kopii kodu.
// Poza listą: organizacja przy odprawie w karnety.mjs. To drugi zamek, bo obcą osobę odrzuca też klientOk.
// Opcjonalnie część i liczba części, np. 1/4.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg} from '../genesis/przebieg.mjs'
const O='obiekt',G='granice',K='karnety',C='centrum',U='urzadzenia',Z='zywe',P='produkt',I='innowacje'
const lista=[
  ['index.mjs',"wymagaj(kto.includes(k.kim),403)","",O],
  ['index.mjs',"wymagaj(!funkcja||k.ma(funkcja),403","wymagaj(true,403",P],
  ['obiekt.mjs',"wymagaj(wZasiegu(k,l),403);return l","return l",O],
  ['obiekt.mjs',"wymagaj(q.wersja===stara,409,'Ktoś","wymagaj(true,409,'Ktoś",O],
  ['obiekt.mjs',"wymagaj(l.filter(x=>!x.zamknieta).length<k.limity.lokalizacje,409","wymagaj(true,409",O],
  ['karnety.mjs',"wymagaj(k.miejsca.includes(z.miejsce),403)","",K],
  ['karnety.mjs',"wymagaj(k.kim!=='T'||t.prowadzacy===k.konto,403)","",K],
  ['karnety.mjs',"wymagaj(k.kim!=='Z'||q.konto===undefined,403)","",K],
  ['karnety.mjs',"wymagaj(karnet||kl.wejscia>0,409,'Brak karnetu","wymagaj(true,409,'Brak karnetu",K],
  ['karnety.mjs',"wymagaj(wazny||kl.wejscia>0,409","wymagaj(true,409",K],
  ['karnety.mjs',"wymagaj(!u.rezerwacje&&!pyt.czekaTu.get(k.org,w.id,dzis()).n,409","wymagaj(true,409",K],
  ['karnety.mjs',"wymagaj(!w.anulowany&&!w.pauza_od,409","wymagaj(true,409",K],
  ['karnety.mjs',"wymagaj(!moje.some(x=>nachodza(x,okno)),409","wymagaj(true,409",K],
  ['urzadzenia.mjs',"kody.delete(q.paruj)\n","\n",U],
  ['urzadzenia.mjs',"wymagaj(pomylki.length<10,429)","",U],
  ['urzadzenia.mjs',"powtorka=stara&&q.nr<=stara.nr","powtorka=false",U],
  ['urzadzenia.mjs',"wymagaj(w&&w.stanowisko===u.stanowisko,404)","wymagaj(w,404)",U],
  ['urzadzenia.mjs',"run(skrot(zeton),t,u.org,u.id)","run(zeton,t,u.org,u.id)",U],
  ['kontrakt.mjs',"wymagaj(ROLE[rola].zdarzenia.includes(zdarzenie),403","wymagaj(true,403",U],
  ['zywe.mjs',"if(osob<PROG_ANONIMOWOSCI)return","if(false)return",Z],
  ['zywe.mjs',"wymagaj(k.kim!=='T'||t.prowadzacy===k.konto,403)","",Z],
  ['zywe.mjs',"wymagaj(!teraz||q.krok<=teraz.nr,409","wymagaj(true,409",Z],
  ['zywe.mjs',"wymagaj(s.tryb!=='wirtualny'&&z.obecni.includes(k.konto),409","wymagaj(true,409",Z],
  ['produkt.mjs',"===b.readUInt32BE(i+8+n),415)",">=0,415)",P],
  ['produkt.mjs',"wymagaj(q.wersja===(marka.get(k.org)?.wersja??0),409)","",P],
  ['innowacje.mjs',"cien:l.length>=PROG_ANONIMOWOSCI?","cien:true?",I],
  ['../platforma.mjs',"if(karnet===undefined)k.wejscia--","k.wejscia--",K],
  ['../platforma.mjs',"if(nr!==karnet)continue\n","\n",K],
  ['../convergence/tozsamosc.mjs',"if(typ==='pakiet')pakiety?.zapisz(q.org,q.pakiet)","",P],
  ['../convergence/tozsamosc.mjs',"&&g.organizacja(org).stan==='aktywna',403);return {...p.obiektUrzadzenia",",403);return {...p.obiektUrzadzenia",U]
]
const [cz,ile]=/^\d+\/\d+$/.test(process.argv[2]??'')?process.argv[2].split('/').map(Number):[1,1]
const plikTestu=n=>[fileURLToPath(new URL('../studio-os-'+n+'.test.mjs',import.meta.url))]
const wszystkie=[G,O,K,C,U,Z,P,I]
const wybrane=lista.map((m,i)=>[i+1,m]).filter((_,i)=>i%ile===cz-1)
for(const n of new Set(wybrane.map(([,m])=>m[3])))if(!(await przebieg(plikTestu(n))).czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n)
let przezyly=0
for(const [nr,[plik,z,na,najpierw]] of wybrane){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  if(oryginal.split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z)
  writeFileSync(adres,oryginal.replace(z,()=>na))
  let wykryl=null
  try{for(const n of [najpierw,...wszystkie.filter(x=>x!==najpierw)])if((await przebieg(plikTestu(n))).dowod){wykryl=n;break}}
  finally{writeFileSync(adres,oryginal)}
  if(!wykryl)przezyly++
  console.log(nr,wykryl?'Wykryto ('+wykryl+')':'PRZEŻYŁA',plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+wybrane.length)
process.exitCode=przezyly?1:0
