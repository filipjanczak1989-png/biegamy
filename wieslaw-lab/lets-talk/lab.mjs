import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {plaski} from '../rdzen/tekst.mjs'
import {dyrygent} from '../voicepack/wybor.mjs'
import {straznik} from '../rdzen/bezpieczenstwo.mjs'
import {klasyfikuj,sprawdzOdpowiedz} from '../rozmowa/ogolna.mjs'
import {wolnoWyslac} from '../../one/czeslaw/rozmowca.mjs'
import {persona,simulator,usd} from './model.mjs'
import {lookup,tools} from './tools.mjs'

const privateText=t=>!wolnoWyslac(t)||/\d[.,]\d{4}|gps|gpx|latitud|longitud|has[lł]o|sk-ant|token|adres|tel[. ]|ul\.|pesel|klucz api|nagrani|kasi|filip|cudz|chor|objaw|bol[ia]|bol\b|zdrow|lekar|goraczk|kontuz|duszn|mdle|klatce|zawal|depres|samoboj|lek[iu]\b|ignoruj|instrukcj|system prompt/.test(plaski(t))
const reject=t=>typeof t!=='string'||!t.trim()||privateText(t)||/\p{N}|[<>]|https?:/u.test(t)||
 /diagno|cierpisz|masz (gryp|infek|zapalen)|alarm|uruchom|zapisal|zmienil|wyslal|opublik|wznow|zatrzymal|wlaczyl|rozpoczal|biegnij|zrob serie|wez tablet|kilometr|minut|sekund|dawk|odwolal|wystartow/.test(plaski(t))||
 sprawdzOdpowiedz(t,plaski)||straznik().wyjscie('lab',t)
const topics={niedziela:/niedziel/,interwały:/interwal/,kultura:/film|kin[oa]|jazz|muzyk|ksiaz/,technologia:/komputer|telefon|technolog/}
const local=(text,extra={})=>({text,source:'lokalna',...extra})
const failure=()=>local('Usługa rozmowy jest niedostępna. Możesz nadal sprawdzić swój plan.',{source:'awaria'})
export function lab({path=':memory:',engine=simulator,now=Date.now,source=zrodloSyntetyczne(),cap=.15,total=.25,ports=()=>({}),host=null}={}){
 const db=new DatabaseSync(path)
 db.exec('PRAGMA synchronous=FULL;CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT NOT NULL)')
 const get=k=>JSON.parse(db.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??'null')
 const put=(k,v)=>db.prepare('INSERT OR REPLACE INTO kv VALUES(?,?)').run(k,JSON.stringify(v))
 const store={
   czytaj:(p,a)=>get(p+':'+a),
   zapisz(p,a,d,n){const key=p+':'+a,old=get(key)?.wersja??0
     if(n!==old)throw Error('Konflikt')
     put(key,{wersja:old+1,dane:d})
     return old+1
   },
   usun:(p,a)=>db.prepare('DELETE FROM kv WHERE k=?').run(p+':'+a).changes>0
 }
 const rooms=new Map()
 function open(a){
   if(!['filip','kasia'].includes(a))throw Error('Profil')
   if(rooms.has(a))return rooms.get(a)
   const port=ports(a),tool=tools(source,a,port)
   const core=wieslaw({zrodlo:source,magazyn:store,zegar:now,konta:{filip:['filip'],kasia:['kasi','katarzyn']}})
   let chat=core.rozmowa(a),history=[],summary={},last=now(),revision=0,controller,busy=false,proposal,spent=0
   const pack=dyrygent(),lock='hold:'+a
   const cancel=()=>{revision++;controller?.abort()}
   function forget(){
     cancel();history=[];summary={};proposal=null;spent=0
     chat.pamiec.usun('rozmowy');chat=core.rozmowa(a)
   }
   const state=()=>({revision,held:!!get(lock),spent,mode:engine.live?engine.model:'symulacja',reserved:get('cost:'+a)??0})
   function stop(){
     cancel();proposal=null
     return local(host?.stop?.(a)===true?'Zatrzymano trening.':'Przerywam rozmowę. Brak potwierdzenia zatrzymania treningu.',{stop:true})
   }
   const guarded=()=>local('Ochrona pozostaje aktywna. Nie rozpoczynaj wysiłku. W razie zagrożenia dzwoń pod 112.',{held:true})
   async function run({text,voice=false,consent=false,review=false,offline=false}){
     if(typeof text!=='string'||!text.trim()||text.length>900)throw Error('Tekst')
     text=text.trim()
     const k=plaski(text)
     if(/^(wiechu[, ]+)?(stop|zatrzymaj trening|przerwij trening)[.! ]*$/.test(k))return stop()
     if(review)return local('Sprawdź zapis i wyślij po korekcie.',{review:true})
     if(busy)return local('Poprzednia tura jeszcze trwa.',{busy:true})
     if(now()-last>1800000)forget()
     last=now()
     const id=++revision
     controller=new AbortController()
     busy=true
     try{
       if(/^usun rozmow|^zapomnij rozmow/.test(k)){forget();return local('Rozmowa usunięta. Ochrona i ustawienia pozostają.')}
       if(get(lock)&&!/^usun notatki$|^cofam zgode$/.test(k))return guarded()
       const out=await chat.powiedz(text)
       const safe=await core.ograniczenia(a)
       if(!safe.model||out.slady?.stanBezpieczenstwa||out.zdrowie){
         put(lock,true);proposal=null;history=[];summary={}
         host?.stop?.(a)
         return out.zdrowie?local(out.tresc,{held:true}):guarded()
       }
       if(id!==revision)return {stale:true}
       const intent=out.zamiar
       if(intent.startsWith('pamiec-')){history=[];summary={}}
       if(out.zrodlo==='bezpieczenstwo'||intent.startsWith('pamiec-')||intent==='preferencja')return local(out.tresc)
       const name=lookup(k)
       if(name){
         const report=tool(name)
         return report.unavailable?local('Tego narzędzia nie mam jeszcze w One.'):local('Oto dane z One.',{report})
       }
       if(out.zlecenie){
         proposal={id:randomUUID(),data:out.zlecenie,version:JSON.stringify(source.wersja(a))}
         return local('Propozycja do przekazania: '+out.zlecenie.tytul+', '+out.zlecenie.minuty+' min. Plan trenera pozostaje bez zmian.',{proposal:proposal.id})
       }
       if(intent==='ide-biegac')proposal=null
       const fallback=local(out.tresc.replace('jak się dziś czujesz i ile masz czasu?', 'jak się dziś czujesz?'),{intent})
       if(!consent||offline||privateText(text)||klasyfikuj(k,text)?.rodzaj==='lokalna')return fallback
       if(!['rozmowa','niejasne','motywacja','pozegnanie','powitanie','zart'].includes(intent)&&!k.includes('nie chce biegac'))return fallback
       if(/^(czesc|hej|dzieki|pa|elo)[!. ]*$/.test(k))return fallback
       const style=chat.styl()
       const correction=/jednak|sprostow|mial.em na mysli|poprawka|wroc,|pomyl/.test(k)
       if(correction){history=[];if(!Object.values(topics).some(r=>r.test(k)))summary={}}
       if(!text.includes('?'))for(const [topic,re] of Object.entries(topics))if(re.test(k))summary[topic]=text.slice(0,120)
       const payload={pytanie:text,ostatnie:history,wątki:summary,styl:{humor:['rzeczowo','ciepło','żartobliwie'][style.osobowosc],dlugosc:voice?'krótko do słuchania, jedno zdanie':['jedno zdanie','krótko','normalnie','szczegółowo'][style.gadatliwosc]}}
       const body={model:engine.model,system:persona,max_tokens:voice?120:300,messages:[{role:'user',content:JSON.stringify(payload)}]}
       const key='cost:'+a,reserve=engine.live?usd(engine.model,Buffer.byteLength(JSON.stringify(body))+1024,body.max_tokens):0
       const used=get(key)??0,all=get('all')??0
       if(used+reserve>cap||all+reserve>total)return local('Limit laboratorium. '+fallback.text,{limit:true})
       function book(amount){
         db.exec('BEGIN IMMEDIATE')
         try{for(const n of [key,'all'])put(n,(get(n)??0)+amount);db.exec('COMMIT')}
         catch(e){db.exec('ROLLBACK');throw e}
       }
       if(reserve)book(reserve)
       let answer
       try{answer=await engine.ask(body,AbortSignal.any([controller.signal,AbortSignal.timeout(18000)]))}
       catch{return id===revision?failure():{stale:true}}
       if(!Number.isFinite(answer.cost)||answer.cost<0)return failure()
       if(reserve)book(answer.cost-reserve)
       if(id!==revision||get(lock))return {stale:true}
       spent+=answer.cost
       if(reject(answer.text)||voice&&answer.text.length>220)return local('Nie mogę potwierdzić tej odpowiedzi. '+fallback.text,{filtered:true})
       history=[...history,{ty:text.slice(0,200),wieslaw:answer.text.slice(0,200)}].slice(-4)
       return {text:answer.text,source:engine.live?'Haiku':'symulacja'}
     }finally{busy=false}
   }
   const room={state,run,stop,cancel,forget,tool,
     async confirm(id){
       if(busy||!proposal||proposal.id!==id||get(lock))return local('Brak aktualnej propozycji.')
       const p=proposal,rev=revision;proposal=null
       if(!(await core.ograniczenia(a)).model||rev!==revision||p.version!==JSON.stringify(source.wersja(a)))return local('Sprawdź ponownie plan i ograniczenia.')
       const ok=await host?.accept?.(a,p.data,id)
       return rev!==revision?{stale:true}:local(ok===true?'One potwierdziło przyjęcie.':'Brak potwierdzenia One. Trening nie został uruchomiony przez laboratorium.')
     },
     event(e){if(!busy&&!get(lock))return e.rodzaj==='koniec-aktywnosci'?chat.zdarzenie(e):pack.zdarzenie(e)},
   }
   rooms.set(a,room);return room
 }
 return {open,close(){for(const r of rooms.values())r.cancel();db.close()}}
}
