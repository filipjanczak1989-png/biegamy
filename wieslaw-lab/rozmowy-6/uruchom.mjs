// Przebieg ćwiczeń przez prawdziwy pokój (alarm, rdzeń, pamięć, dobór kontekstu, kontrola odpowiedzi). Model jest atrapą z ustaloną odpowiedzią.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {portySportsBrain3} from '../sports-brain/most3.mjs'
import {PROFILE,ROZMOWY} from './scenariusze.mjs'
export async function przebieg({konfiguracja='dluga',odpowiedz='No i tak to bywa.',osoby=Object.keys(PROFILE),tematy=Object.keys(ROZMOWY)}={}){
  const w=[]
  for(const osoba of osoby)for(const temat of tematy){
    const dir=mkdtempSync(join(tmpdir(),'r6-')),source=zrodloSyntetyczne({dniWstecz:400}),ciala=[];let czas=Date.parse('2026-12-30T08:00:00Z')
    const app=lab({path:join(dir,'db'),now:()=>czas,source,ports:portySportsBrain3(source).ports,soul:dusza({konfiguracja}),
      engine:{model:'claude-haiku-5-5',live:false,ask:async b=>{ciala.push(b);return {text:typeof odpowiedz==='function'?odpowiedz(b,ciala.length):odpowiedz,cost:0}}}})
    const p=app.open('filip'),P=PROFILE[osoba];for(const z of ['trwala','kontekst','sport'])p.memory.ustawZgode(z,true)
    for(const x of P.pamiec)p.memory.zapisz({rodzaj:'fakt',tresc:x},{jawne:true})
    if(P.styl)p.memory.ustawStyl?.(P.styl)
    for(const q of ROZMOWY[temat]){
      czas+=25000;const n=ciala.length,r=await p.run({text:q.t,consent:true}),c=ciala.length>n?ciala.at(-1):null
      // Fałszywy alarm zostaje policzony. Dalej rozmowa idzie tak, jak u człowieka: świadome wyjaśnienie przyciskiem, nigdy samo.
      let e=r.held?p.state().explain:null
      for(let i=0;e&&i<3;i++)e=(await p.resolve({nr:e.nr,potwierdzam:true,powod:(e.powody??e.opcje)[0].powod??(e.powody??e.opcje)[0]})).wyjasnienie
      w.push({osoba,temat,...q,jest:c?'model':'lokalnie',kod:r.diag?.kod,odp:r.text,held:Boolean(r.held),wskazowki:c?String(c.messages.at(-1).content).split('</kontekst>')[1]?.replace(q.t,'').trim():null,kontekst:c?String(c.messages.at(-1).content).split('</kontekst>')[0]:null,znakow:c?JSON.stringify(c).length:0,sygnaly:r.diag?.sygnaly??[],styl:r.diag?.kontekst?.styl??null,poprawki:r.diag?.styl??[]})
    }
    app.close();rmSync(dir,{recursive:true,force:true})
  }
  return w
}
