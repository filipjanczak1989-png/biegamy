import {createHash} from 'node:crypto'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {czasS,czasZgodny,km01} from '../../supabase/functions/_shared/kolizja-importu.mjs'
import {dzienW} from './przeklad.mjs'

// Treningi z One w kształcie starej bazy. Wspólne dla powrotu (powrot.mjs) i licznika akcji (licznik.mjs), żeby jeden trening miał w obu ten sam los.
export function numerZOne(...czesci){
  const h=createHash('sha256').update('one\n'+czesci.join('\n')).digest('hex')
  return h.slice(0,8)+'-'+h.slice(8,12)+'-8'+h.slice(13,16)+'-'+'89ab'[parseInt(h[16],16)%4]+h.slice(17,20)+'-'+h.slice(20,32)
}
export const km=m=>Math.round(m/10)/100
const zegarek=s=>Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
const tempo=(m,s)=>{if(!(m>0))return null;const t=Math.round(s*1000/m);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
const iso=ms=>new Date(ms).toISOString()

// Kto przeszedł: konto One -> profil w starej bazie. Rozpoznajemy po skrócie numeru logowania, tak jak przy wczytywaniu.
export function osobyZOne({d,czytaj,org}){
  const profil=new Map(),osoby=new Map(),usuniete=[],odcisk=sub=>createHash('sha256').update('podmiot\nbiegamy\n'+sub).digest('hex')
  for(const a of d.athletes.filter(a=>a.user_id).sort((a,b)=>Date.parse(a.created_at??0)-Date.parse(b.created_at??0)||(a.id<b.id?-1:1)))if(!profil.has(a.user_id))profil.set(a.user_id,a)
  const powiazania=new Map(czytaj('genesis',"SELECT odcisk,konto FROM g_powiazania WHERE dostawca='biegamy'").map(r=>[r.odcisk,r.konto]))
  const przeszli=new Set(czytaj('genesis',"SELECT klucz FROM g_migracje WHERE zrodlo='biegamy-run' AND klucz LIKE 'osoba/%'").map(r=>r.klucz.slice(6)))
  for(const [sub,a] of profil){
    const k=powiazania.get(odcisk(sub))
    if(k)osoby.set(k,{ath:a.id,sub,a})
    else if(przeszli.has(odcisk(sub)))usuniete.push(a.id)
  }
  const wOrg=new Set(czytaj('genesis',"SELECT konto FROM g_czlonkostwa WHERE org=? AND stan='aktywne' AND rola='zawodnik'",org).map(r=>r.konto))
  for(const k of [...osoby.keys()])if(!wOrg.has(k))osoby.delete(k)
  return {osoby,usuniete,bezProfilu:[...wOrg].filter(k=>!osoby.has(k)).length}
}

// Trening z One i stary rekord to jedno, gdy łączy je numer (przeniesiony, dopisany stąd albo z tego samego zegarka) lub zasada z blizny 541:
// ten sam dzień w Warszawie, ten sam rodzaj, dystans co do 0,1 km i zgodny czas. Jeden stary rekord odpowiada najwyżej jednemu treningowi.
//   nowe      stara baza ich nie zna
//   podobne   ten sam dzień i zbliżony dystans, ale bez pewności, że to ten sam trening
//   znane     połączone bez numeru: stara baza dostała je z zegarka albo ktoś wpisał je także tam
//   zmiany    człowiek poprawił je w One. zgodne: stary rekord ma jeszcze wartość sprzed poprawki, więc nikt go nie ruszył
//   ukryte    schowane w One, a w starej bazie nadal widoczne
export function treningiZOne({d,czytaj,osoby,org,teraz}){
  const stare=new Map(d.training_logs.map(l=>[l.id,l])),poNumerze=new Map(d.training_logs.filter(l=>l.external_id).map(l=>[l.athlete_id+'\n'+l.external_id,l.id]))
  const przeniesione=new Map(czytaj('klub',"SELECT konto,id,dane FROM dawne WHERE org=? AND rodzaj='trening' AND stan='dziennik'",org).map(r=>{const b=JSON.parse(r.dane).bieg;return [r.konto+'\n'+b.dostawca+'\n'+b.id,r.id]}))
  const sekundy=x=>(x.dostawca==='intervals'?x.ruch:null)??x.czas,biegi=new Map(),treningi=[],w={nowe:[],podobne:[],znane:[],zmiany:[],ukryte:[]}
  for(const r of czytaj('klub','SELECT konto,dostawca,id,zapis FROM przyjete_importy WHERE org=? ORDER BY konto,dostawca,id,wersja',org)){const k=r.konto+'\n'+r.dostawca+'\n'+r.id;biegi.set(k,[...(biegi.get(k)??[]),JSON.parse(r.zapis)])}
  const dodaj=(ath,konto,dostawca,id,wersje,wiersz,przeniesiony)=>{
    const numer=numerZOne('bieg',org,konto,dostawca,id),x=wersje.at(-1)
    // Dostawca biegamy: numer biegu w One to numer starego rekordu.
    treningi.push({wersje,x,stary:przeniesiony??(dostawca==='biegamy'?id:stare.has(numer)?numer:dostawca==='intervals'?poNumerze.get(ath+'\n'+id):undefined),
      wiersz:{id:numer,athlete_id:ath,...wiersz,logged_at:iso(x.utc),created_at:iso(teraz),
        ...(dostawca==='intervals'?{source:'intervals',external_source:'intervals',external_id:id}:{source:'manual',external_source:'one',external_id:dostawca+'-'+id})}})
  }
  for(const [klucz,wersje] of biegi){
    const [konto,dostawca,id]=klucz.split('\n'),o=osoby.get(konto),x=wersje.at(-1)
    if(o)dodaj(o.ath,konto,dostawca,id,wersje,{training_type:isRunType(x.typTreningu)?x.typTreningu:'Spokojny',distance_km:km(x.metry),duration:zegarek(sekundy(x)),pace:tempo(x.metry,sekundy(x)),external_type:dostawca==='intervals'?'Run':null},przeniesione.get(klucz))
  }
  // Marsze, rower i siłownia z zegarka połączonego w One. Dziennik One ich nie liczy, ale stara aplikacja i licznik akcji znają je tak samo jak biegi.
  if(czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name='intervals_aktywnosci'").length)
    for(const r of czytaj('klub',"SELECT konto,id,dane FROM intervals_aktywnosci WHERE org=? AND stan='inna' AND brak IS NULL ORDER BY konto,id",org)){
      const o=osoby.get(r.konto),x={...JSON.parse(r.dane),dostawca:'intervals',aktywny:true},s=sekundy(x)
      if(o)dodaj(o.ath,r.konto,'intervals',r.id,[x],{training_type:x.nazwa==='Bieg bez czasu'?'Spokojny':x.nazwa,distance_km:x.metry>0?km(x.metry):null,duration:s>0?zegarek(s):null,pace:null,external_type:null})
    }

  const klucz=(ath,chwila,typ)=>ath+'\n'+dzienW(Date.parse(chwila))+'\n'+isRunType(typ),dni=new Map(),zajete=new Set(treningi.map(t=>t.stary))
  for(const l of d.training_logs)if(!zajete.has(l.id)&&km01(l.distance_km)!==null&&!String(l.training_type).startsWith('__badge__')){
    const k=klucz(l.athlete_id,l.logged_at,l.training_type)
    dni.set(k,[...(dni.get(k)??[]),l])
  }
  const tegoDnia=t=>dni.get(klucz(t.wiersz.athlete_id,t.wiersz.logged_at,t.wiersz.training_type))??[]
  // Każda wersja się liczy: poprawiony albo schowany w One bieg to nadal ten sam bieg.
  for(const t of treningi)if(t.stary===undefined){
    const lista=tegoDnia(t),i=lista.findIndex(l=>t.wersje.some(v=>km01(l.distance_km)===km01(v.metry/1000)&&czasZgodny(l.duration,zegarek(sekundy(v)))))
    if(i<0)continue
    t.stary=lista.splice(i,1)[0].id
    w.znane.push(t.stary)
  }
  for(const t of treningi){
    const {wersje,x,wiersz}=t
    if(t.stary===undefined){
      if(x.aktywny)w[tegoDnia(t).some(l=>Math.abs(l.distance_km-wiersz.distance_km)<=Math.max(.3,.05*wiersz.distance_km))?'podobne':'nowe'].push(wiersz)
      continue
    }
    const s=stare.get(t.stary)
    if(!s)continue
    if(!x.aktywny){w.ukryte.push(s.id);continue}
    // Dokładniejszy pomiar z zegarka nie jest zmianą, którą trzeba przenosić. Liczy się poprawka człowieka.
    const czas=czasS(s.duration),jak=v=>km(v.metry)===Number(s.distance_km)&&(czas===null||czas===sekundy(v)),dystans=wersje.some(v=>v!==x&&v.metry!==x.metry)
    if(!wersje.some(v=>v.wersja>1&&v.poprawkaZrodla!==v.wersja)||jak(x)||!dystans&&!wersje.some(v=>v.czas!==x.czas))continue
    w.zmiany.push({tabela:'training_logs',id:s.id,pola:{distance_km:wiersz.distance_km,duration:wiersz.duration,pace:wiersz.pace},gdy:{distance_km:s.distance_km,duration:s.duration},
      zgodne:wersje.some(v=>v!==x&&jak(v)),kiedy:s.logged_at,typ:s.training_type})
  }
  return w
}
