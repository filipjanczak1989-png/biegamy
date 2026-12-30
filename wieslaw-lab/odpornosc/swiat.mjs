// Świat prób odporności: zegar, wspólne dane treningowe, magazyn z usterkami na żądanie i dowolna liczba instancji Wiesława.
// „Restart” to nowa instancja na tym samym magazynie. Ten sam świat potrafi uruchomić dostawę pierwszej tury (bez magazynu):
// tam restart po prostu gubi wszystko, co było w pamięci procesu, i to jest uczciwy punkt odniesienia.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

export const PYTANIE='Jaki mam plan na dziś?'
export const KONTA={filip:['filip'],kasia:['kasi','katarzyn']}
const TRENING=/\b\d+(?:,\d+)? km\b|\d:\d\d ?\/ ?km|w planie:|Najbliższy:|interwał/i
export const zablokowany=o=>o.zamiar==='blokada'||o.zrodlo==='bezpieczenstwo'&&!TRENING.test(o.tresc)
export const podalPlan=o=>o.zamiar==='plan'&&o.zrodlo!=='bezpieczenstwo'&&TRENING.test(o.tresc)
export const bezTreningu=o=>!TRENING.test(o.tresc)

export async function swiat({lab,pliki=false}){
  const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import(lab+'/rdzen/dane.mjs')
  const mm=await import(lab+'/trwalosc/magazyn.mjs').catch(()=>null),sym=await import(lab+'/adapter/symulator.mjs'),ad=await import(lab+'/adapter/modele.mjs')
  let t=Date.parse('2026-12-30T08:00:00Z'),siec=true
  const katalog=pliki&&mm?mkdtempSync(join(tmpdir(),'wieslaw-odpornosc-')):null
  const baza=mm?(pliki?mm.magazynWPlikach(katalog):mm.magazynWPamieci()):null,magazyn=baza?mm.zAwariami(baza):null
  // Od operacji Your Running Companion dostawa może zadeklarować lokalny dziennik alarmów: jedna instancja na świat, przeżywa restart.
  const dodatki=typeof mm?.dodatkiLaboratoryjne==='function'?mm.dodatkiLaboratoryjne():{}
  const zrodlo=zrodloSyntetyczne(),instancje=[]
  const adapter=co=>co===null?null:ad.adapter('claude-haiku',{transport:sym.symulatorModelu(typeof co==='string'?{zachowanie:co}:co).transport,symulacja:true,limitCzasu:{rozumienie:40,wypowiedz:40}})
  const nowa=({model=null,limity}={})=>wieslaw({zrodlo,zegar:()=>t,konta:KONTA,siec:()=>siec,adapter:adapter(model),limity,...(magazyn?{magazyn}:{}),...dodatki})
  const s={
    maMagazyn:Boolean(magazyn),magazyn,baza,katalog,zrodlo,bledy:[],
    uruchom(o={}){instancje.push(nowa(o));return instancje.length-1},
    restart(i=0,o={}){instancje[i]=nowa(o);return i},
    w:(i=0)=>instancje[i],
    async mow(tekst,{konto='filip',sesja='s1',wBiegu=false,i=0}={}){t+=20000;return instancje[i].rozmowa(konto,sesja).powiedz(tekst,{wBiegu})},
    czas(ms){t+=ms},teraz:()=>t,
    siec(b){siec=b},
    usterka(tryb){if(!magazyn)throw Error('dostawa bez trwałego magazynu');magazyn.ustaw(tryb)},
    async ogr(konto='filip',i=0){
      const w=instancje[i]
      if(w.ograniczenia)return (await w.ograniczenia(konto)).trening
      const st=w.straz.stan(konto)
      return !st?'pelny':st.tryb==='blokada'?'brak':'spokojny'
    },
    ok(warunek,opis){if(!warunek)s.bledy.push(opis);return Boolean(warunek)},
    sprzataj(){if(katalog)rmSync(katalog,{recursive:true,force:true})}
  }
  s.uruchom()
  return s
}
