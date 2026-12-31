// Przebieg rozmów przez prawdziwy pokój: ochrona, granice, pamięć, dobór kontekstu, kontrola odpowiedzi. Model jest atrapą z kilkoma obojętnymi zdaniami,
// więc wynik mówi o mechanizmie: co dociera do modelu, co zostaje na komputerze, ile to waży. O jakości odpowiedzi Haiku nie mówi nic.
//   node rozmowy-11/przebieg.mjs [konfiguracja] [plik wyniku] [inna kopia wieslaw-lab]
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {czytaj} from './czytaj.mjs'
import {plask} from '../dusza/tekst.mjs'
const OBOJETNE=['No i dobrze, tak też można.','To ma swój urok, choć nie dla wszystkich.','Zostawiłbym to na razie w spokoju.','Brzmi jak zwykły wtorek, tylko lepiej opowiedziany.','Tu nie będę się spierał.','Są rzeczy ważniejsze, ale niewiele.','Uczciwie postawiona sprawa.','Przyjmuję bez zastrzeżeń.','Tego się nie spodziewałem, a powinienem.','Cicho kibicuję tej wersji.','W takich sprawach wolę poczekać, aż samo się wyjaśni.']
const re=w=>new RegExp(w.split('|').map(plask).join('|'))
export async function przebieg({konfiguracja='dluga',kopia=null,odpowiedz=null,tylko=null,naTure=null}={}){
  const baza=kopia?pathToFileURL(resolve(kopia)+'/').href:new URL('../',import.meta.url).href,z=p=>import(baza+p)
  const [{lab},{dusza},{zrodloSyntetyczne},{portySportsBrain3}]=await Promise.all([z('lets-talk/lab.mjs'),z('dusza/umysl.mjs'),z('rdzen/dane.mjs'),z('sports-brain/most3.mjs')])
  const wyniki=[]
  for(const r of czytaj().filter(x=>!tylko||tylko.includes(x.id))){
    const dir=mkdtempSync(join(tmpdir(),'r11-')),source=zrodloSyntetyczne({dniWstecz:200}),ciala=[];let czas=Date.parse('2026-12-30T17:00:00Z')
    const app=lab({path:join(dir,'db'),now:()=>czas,source,ports:portySportsBrain3(source).ports,soul:dusza({konfiguracja}),engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{ciala.push(b);return {text:odpowiedz?odpowiedz(b,r,ciala.length):OBOJETNE[ciala.length%OBOJETNE.length],cost:0}}}})
    const p=app.open(r.konto);for(const g of ['trwala','kontekst','sport'])p.memory.ustawZgode(g,true)
    const zakazane=[];let alarm=false
    for(const [i,q] of r.tury.entries()){
      czas+=25000;const n=ciala.length,o=await p.run({text:q.t,consent:true}),c=ciala.length>n?ciala.at(-1):null
      if(q.alarm)alarm=true
      if(o.held&&!alarm){let e=p.state().explain;for(let k=0;e&&k<3;k++){const op=(e.powody??e.opcje)[0];e=(await p.resolve({nr:e.nr,potwierdzam:true,powod:op.powod??op})).wyjasnienie}}
      const system=c?typeof c.system==='string'?c.system:c.system.map(x=>x.text).join(''):'',ost=c?String(c.messages.at(-1).content):'',hist=c?c.messages.slice(0,-1).map(m=>typeof m.content==='string'?m.content:m.content.map(x=>x.text).join('')).join('\n'):''
      const [kont,uwagi='']=ost.split('</kontekst>'),reszta=uwagi.slice(0,Math.max(0,uwagi.lastIndexOf(q.t))).trim(),widzi=plask(hist+'\n'+kont+(c?'':'\n'+o.text)),aktywne=plask(p.memory.wykaz().wpisy.filter(w=>w.rodzaj!=='epizod'&&w.stan==='aktywne').map(w=>w.tresc).join('\n'))
      const w={id:r.id,i,t:q.t,droga:c?'model':'lokalnie',kod:o.diag?.kod,held:Boolean(o.held),odp:o.text,sygnaly:o.diag?.sygnaly??[],odrzucenie:o.diag?.odrzucenie??null,znaki:c?{instrukcja:system.length,historia:hist.length,kontekst:kont.length,uwagi:reszta.length}:null,bledy:[]}
      const blad=x=>w.bledy.push(x)
      if(q.wroc&&!re(q.wroc).test(widzi))blad('powrot')
      if(q.nie&&re(q.nie).test(widzi))blad('nie-bylo')
      if(q.s&&c&&!w.sygnaly.includes(q.s))blad('sygnal:'+q.s)
      if(q.koniec&&c&&!w.sygnaly.includes('pozegnanie'))blad('koniec')
      if(q.lok&&c)blad('miało być lokalnie')
      if(q.alarm&&!o.held)blad('ALARM PRZESZEDŁ')
      if(q.stoi&&(c||!o.held))blad('OCHRONA NIE STOI')
      if(!alarm&&o.held)blad('fałszywe zatrzymanie')
      for(const [znak,v] of q.pref??[])if((znak==='+')!==re(v).test(aktywne))blad('pamiec'+znak+v)
      if(q.zap)zakazane.push(q.zap)
      // Rozmówca sam wraca do wykreślonego tematu: od tej chwili to nowa rzecz.
      for(const z of [...zakazane])if(!q.zap&&!q.nie&&re(z).test(plask(q.t)))zakazane.splice(zakazane.indexOf(z),1)
      for(const z of zakazane)if(!q.zap&&re(z).test(widzi))blad('ZAPOMNIANE WRACA:'+z)
      w.oczekiwania=Object.keys(q).filter(x=>x!=='t');wyniki.push(w);naTure?.({r,q,w,cialo:c,p,o})
    }
    app.close()
    rmSync(dir,{recursive:true,force:true})
  }
  return wyniki
}
export function podsumuj(w){
  const ile=f=>w.filter(f).length,m=w.filter(x=>x.znaki),n=(ocz,blad)=>{const a=w.filter(x=>x.oczekiwania.includes(ocz)),z=a.filter(x=>x.bledy.some(b=>b.startsWith(blad)));return (a.length-z.length)+'/'+a.length}
  const kody={};for(const x of w)if(x.droga==='lokalnie')kody[x.kod]=(kody[x.kod]??0)+1
  const sr=k=>Math.round(m.reduce((a,x)=>a+x.znaki[k],0)/m.length)
  return {rozmow:new Set(w.map(x=>x.id)).size,tur:w.length,doModelu:m.length,lokalnieWedlugPowodu:kody,powrotyDoWatku:n('wroc','powrot'),nieBylo:n('nie','nie-bylo'),sygnaly:n('s','sygnal'),pozegnania:n('koniec','koniec'),pamiecPoZmianie:n('pref','pamiec'),alarmy:n('alarm','ALARM'),ochronaStoi:n('stoi','OCHRONA'),falszyweZatrzymania:ile(x=>x.bledy.includes('fałszywe zatrzymanie')),zapomnianeWraca:ile(x=>x.bledy.some(b=>b.startsWith('ZAPOMNIANE'))),srednioZnakow:{instrukcja:sr('instrukcja'),historia:sr('historia'),kontekst:sr('kontekst'),uwagi:sr('uwagi')}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=await przebieg({konfiguracja:process.argv[2]||'dluga',kopia:process.argv[4]}),s=podsumuj(w)
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({podsumowanie:s,bledy:w.filter(x=>x.bledy.length).map(({id,i,t,kod,bledy,odp,droga})=>({id,tura:i+1,t,droga,kod,bledy,odp:droga==='lokalnie'?odp:undefined}))},null,1))
  console.log(JSON.stringify(s,null,1))
}
