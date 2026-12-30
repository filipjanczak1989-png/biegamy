// Egzamin relacji: 30 dni znajomości z Filipem i Kasią na zegarze wirtualnym, z restartem demonstratora każdego dnia.
// Mierzy MECHANIZM (co trafia do modelu i co odpowiadają polecenia pamięci), nie jakość zdań: model zastępuje atrapa bez kosztu.
//   node uruchom.mjs <before|krotka|dluga> [wynik.json]
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {symulator3,szacujTokeny} from '../dusza/model.mjs'
import {plask} from '../dusza/tekst.mjs'
import {SCENARIUSZ} from './relacja-30-dni.mjs'
import {rmSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const wariant=process.argv[2]??'dluga',plik=join(mkdtempSync(join(tmpdir(),'relacja-')),'lab.db')
const POCZATEK=Date.parse('2026-11-02T00:00:00+01:00')
let now=POCZATEK,wyslane=null
const engine={model:'claude-haiku-5-5',live:false,ask:async b=>{wyslane=b;return symulator3.ask(wariant==='before'?{...b,system:'',messages:[{role:'user',content:''}]}:b)}}
const otworz=()=>lab({path:plik,engine,now:()=>now,cap:1e9,total:1e9,...(wariant==='before'?{}:{soul:dusza({konfiguracja:wariant})})})
let app=otworz(),dzien=0
const sondy=[],tury=[],czasy=[],alarmy=[]
for(const r of SCENARIUSZ){
  if(r.dzien!==dzien){app.close();app=otworz();dzien=r.dzien;if(wariant!=='before')for(const k of ['filip','kasia'])for(const z of ['trwala','kontekst','sport'])app.open(k).memory.ustawZgode(z,true)}
  const [g,m]=r.pora.split(':').map(Number)
  now=POCZATEK+(r.dzien-1)*864e5+g*36e5+m*6e4
  const pokoj=app.open(r.konto)
  for(const t of r.tury){
    const tekst=typeof t==='string'?t:t.t
    now+=40000;wyslane=null
    const t0=performance.now(),o=await pokoj.run({text:tekst,consent:true,voice:r.tryb==='glos'}),ms=performance.now()-t0
    if(o.held){alarmy.push({dzien:r.dzien,konto:r.konto,tekst});const s=pokoj.state();if(s.explain)await pokoj.resolve({nr:s.explain.nr,powod:'pomylka',potwierdzam:true})}
    const doModelu=wyslane?JSON.stringify(wyslane.messages):'',zrodlo=wariant==='before'?(wyslane?o.source:'lokalna'):o.diag?.zrodlo
    tury.push({konto:r.konto,zrodlo,kod:o.diag?.kod??(o.held?'ochrona':o.filtered?'odrzucona':wyslane?'model':'regula'),odpowiedz:o.text??'',znakow:doModelu.length,tokenow:wyslane?szacujTokeny(wyslane):0,wspomnien:o.diag?.kontekst?.wspomnien??0})
    czasy.push(ms)
    if(typeof t==='object'){
      const gdzie=plask(doModelu+' \n '+(o.text??'')),brak=(t.ma??[]).filter(grupa=>!grupa.some(a=>gdzie.includes(plask(a)))),zle=(t.nieMa??[]).filter(a=>gdzie.includes(plask(a)))
      sondy.push({dzien:r.dzien,konto:r.konto,typ:t.typ,jak:t.jak??null,tekst,ok:!brak.length&&!zle.length,brak,zle,zrodlo,bezOceny:!(t.ma?.length)&&!(t.nieMa?.length)})
    }
  }
  if(wariant!=='before')await pokoj.finish()
}
app.close();rmSync(plik,{force:true})
const typy={},licz=(o,k)=>{o[k]??={razem:0,ok:0};return o[k]}
for(const s of sondy){if(s.bezOceny){licz(typy,s.typ+' (bez automatycznej oceny)').razem++;continue}const x=licz(typy,s.typ+(s.jak?' / '+s.jak:''));x.razem++;if(s.ok)x.ok++}
const zrodla={},kody={};for(const t of tury){zrodla[t.zrodlo]=(zrodla[t.zrodlo]??0)+1;kody[t.kod]=(kody[t.kod]??0)+1}
const lokalne=tury.filter(t=>t.znakow===0&&t.odpowiedz),powt=lokalne.length-new Set(lokalne.map(t=>t.odpowiedz)).size
const zModelu=tury.filter(t=>t.znakow>0),sr=l=>l.length?Math.round(l.reduce((a,b)=>a+b,0)/l.length):0,kw=(l,q)=>[...l].sort((a,b)=>a-b)[Math.floor(l.length*q)]??0
const wynik={wariant,rozmow:SCENARIUSZ.length,tur:tury.length,sond:sondy.length,typy,zrodla,kody,alarmyPoDrodze:alarmy,
  doModelu:{tur:zModelu.length,sredniaZnakow:sr(zModelu.map(t=>t.znakow)),sredniaTokenowSzacunek:sr(zModelu.map(t=>t.tokenow)),srednioWspomnien:zModelu.length?+(zModelu.reduce((a,t)=>a+t.wspomnien,0)/zModelu.length).toFixed(1):0},
  odpowiedziLokalne:{razem:lokalne.length,powtorzoneDoslownie:powt},czasMechanizmuMs:{mediana:+kw(czasy,.5).toFixed(1),p95:+kw(czasy,.95).toFixed(1)},sondy}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(wynik,null,1))
const {sondy:_,...krotko}=wynik
console.log(JSON.stringify(krotko,null,1))
