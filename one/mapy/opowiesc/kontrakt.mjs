import {proba} from './scenariusze.mjs'
import {indeks,most} from './os.mjs'
import {writeFileSync} from 'node:fs'
const {raw,opcje,ref}=proba(2)
const x=indeks(raw,ref,opcje)
const event=x.events.get('zdarzenie-1')
const m=most(x,()=>({...ref,dostep:true,wieslaw:true,zgodaAnaliza:true}))
m.wybierz(event)
for(const [n,v] of [['ZDARZENIA',event],['ZAZNACZENIA',m.pytanie()]]){
 writeFileSync(new URL('KONTRAKT-'+n+'.json',import.meta.url),JSON.stringify(v,null,2)+'\n')
}
