import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {plikiW} from '../hosting/kopie.mjs'

// Powrót do BiegaMy.run bez straty tego, co powstało w One. Czyta bazy One i świeżą paczkę starej bazy, a wynikiem jest plik SQL.
// Niczego nie wykonuje. Zasady pliku:
//   dopisuje brakujące rekordy, drugi raz nie dopisze nic
//   poprawia stary rekord tylko wtedy, gdy od przejścia nikt go nie ruszył
//   nigdy niczego nie kasuje i niczego nie pokazuje szerzej niż w One. Resztę wymienia w raporcie do decyzji
export function numerZOne(...czesci){
  const h=createHash('sha256').update('one\n'+czesci.join('\n')).digest('hex')
  return h.slice(0,8)+'-'+h.slice(8,12)+'-8'+h.slice(13,16)+'-'+'89ab'[parseInt(h[16],16)%4]+h.slice(17,20)+'-'+h.slice(20,32)
}
const TYP_PLANU={'Spokojny bieg':'Spokojny','Długi bieg':'Wybieganie','Bieg ciągły':'Tempo','Progresja':'Progresja','Interwały':'Interwały'}
const zegarek=s=>Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
const km=m=>Math.round(m/10)/100
const tempo=(m,s)=>{if(!(m>0))return null;const t=Math.round(s*1000/m);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
const iso=ms=>new Date(ms).toISOString()
// Numery biegów i planów, które powrót mógł dopisać do starej bazy. Ponowne przejście rozpoznaje je i nie wczytuje drugi raz.
export function numeryPowrotu(db,org){
  const jest=t=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t)
  return new Set([...(jest('przyjete_importy')?db.prepare('SELECT DISTINCT konto,dostawca,id FROM przyjete_importy WHERE org=?').all(org).map(r=>numerZOne('bieg',org,r.konto,r.dostawca,r.id)):[]),
    ...(jest('plan_biegow')?db.prepare('SELECT DISTINCT konto,trener,id FROM plan_biegow WHERE org=?').all(org).map(r=>numerZOne('plan',org,r.konto,r.trener,r.id)):[])])
}

export function powrot({paczka,katalog,org='biegamy',zegar=Date.now}){
  const d=paczka.dane,teraz=zegar(),pliki=plikiW(katalog),bazy=Object.fromEntries(['genesis','klub','heritage'].map(n=>[n,new DatabaseSync(pliki[n],{readOnly:true,timeout:5000})]))
  const czytaj=(n,sql,...a)=>bazy[n].prepare(sql).all(...a),hv=t=>czytaj('heritage','SELECT rodzic,dane FROM hv_'+t+' WHERE org=? ORDER BY nr',org).map(r=>({...JSON.parse(r.dane),rodzic:r.rodzic}))
  const nowe={training_logs:[],trainings:[],wpisy:[],wpisy_komentarze:[],spolecznosc_brawa:[],friendships:[],follows:[],blokady:[],achievements:[]},zmiany=[]
  const raport={dopisane:{},poprawione:0,doDecyzji:{ukryteBiegi:[],odwolanePlany:[],wezszyWidok:0,zdjeciaWpisow:0,pojedynki:0,szerszyProfil:[],usunieteWOne:[],bezProfilu:0,cofnieteZgody:[]}}
  const dec=raport.doDecyzji
  try{
    const czas=x=>x==null?0:Date.parse(x),profil=new Map(),osoba=new Map(),odcisk=sub=>createHash('sha256').update('podmiot\nbiegamy\n'+sub).digest('hex')
    for(const a of [...d.athletes].filter(a=>a.user_id).sort((a,b)=>czas(a.created_at)-czas(b.created_at)||(a.id<b.id?-1:1)))if(!profil.has(a.user_id))profil.set(a.user_id,a)
    const powiazania=new Map(czytaj('genesis',"SELECT odcisk,konto FROM g_powiazania WHERE dostawca='biegamy'").map(r=>[r.odcisk,r.konto]))
    const przeszli=new Set(czytaj('genesis',"SELECT klucz FROM g_migracje WHERE zrodlo='biegamy-run' AND klucz LIKE 'osoba/%'").map(r=>r.klucz.slice(6)))
    for(const [sub,a] of profil){
      const k=powiazania.get(odcisk(sub))
      if(k)osoba.set(k,{ath:a.id,sub,a})
      else if(przeszli.has(odcisk(sub)))dec.usunieteWOne.push(a.id)
    }
    const wOrg=new Set(czytaj('genesis',"SELECT konto FROM g_czlonkostwa WHERE org=? AND stan='aktywne' AND rola='zawodnik'",org).map(r=>r.konto))
    for(const k of [...osoba.keys()])if(!wOrg.has(k))osoba.delete(k)
    dec.bezProfilu=[...wOrg].filter(k=>!osoba.has(k)).length

    // Biegi.
    const stare=new Map(d.training_logs.map(l=>[l.id,l])),zNumerem=new Set(d.training_logs.filter(l=>l.external_id).map(l=>l.athlete_id+'\n'+l.external_id))
    const zrodla=new Map(czytaj('klub',"SELECT konto,id,dane FROM dawne WHERE org=? AND rodzaj='trening' AND stan='dziennik'",org).map(r=>{const b=JSON.parse(r.dane).bieg;return [r.konto+'\n'+b.dostawca+'\n'+b.id,{trening:r.id,bieg:b}]}))
    const biegi=new Map()
    for(const r of czytaj('klub','SELECT konto,dostawca,id,zapis FROM przyjete_importy WHERE org=? ORDER BY konto,dostawca,id,wersja',org)){const k=r.konto+'\n'+r.dostawca+'\n'+r.id;biegi.set(k,[...(biegi.get(k)??[]),JSON.parse(r.zapis)])}
    for(const [klucz,wersje] of biegi){
      const [konto,dostawca,id]=klucz.split('\n'),o=osoba.get(konto),w=wersje.at(-1),z=zrodla.get(klucz)
      if(!o)continue
      if(z){
        if(!stare.has(z.trening))continue
        if(!w.aktywny)dec.ukryteBiegi.push(z.trening)
        // Poprawka człowieka. Dokładniejszy pomiar z zegarka nie jest zmianą, którą trzeba przenosić.
        else if((w.metry!==z.bieg.metry||w.czas!==z.bieg.czas)&&wersje.some(x=>x.wersja>1&&x.poprawkaZrodla!==x.wersja))zmiany.push({tabela:'training_logs',id:z.trening,
          pola:{distance_km:km(w.metry),duration:zegarek(w.czas),pace:tempo(w.metry,w.czas)},gdy:{distance_km:stare.get(z.trening).distance_km,duration:stare.get(z.trening).duration},zgodne:Math.round(Number(stare.get(z.trening).distance_km)*1000)===z.bieg.metry})
        continue
      }
      if(!w.aktywny)continue
      const numer=numerZOne('bieg',org,konto,dostawca,id)
      if(stare.has(numer)||dostawca==='intervals'&&zNumerem.has(o.ath+'\n'+id))continue
      const s=dostawca==='intervals'?w.ruch??w.czas:w.czas
      nowe.training_logs.push({id:numer,athlete_id:o.ath,training_type:isRunType(w.typTreningu)?w.typTreningu:'Spokojny',distance_km:km(w.metry),duration:zegarek(s),pace:tempo(w.metry,s),logged_at:iso(w.utc),created_at:iso(teraz),
        ...(dostawca==='intervals'?{source:'intervals',external_source:'intervals',external_id:id,external_type:'Run'}:{source:'manual',external_source:'one',external_id:dostawca+'-'+id})})
    }

    // Plany od trenera.
    const planZrodlo=new Map(czytaj('klub',"SELECT konto,id,stan,dane,dzien FROM dawne WHERE org=? AND rodzaj='plan' AND stan LIKE 'kalendarz/%'",org).map(r=>[r.konto+'\n'+r.stan.slice(10),r])),stareP=new Map(d.trainings.map(t=>[t.id,t]))
    const plany=new Map()
    for(const r of czytaj('klub','SELECT konto,trener,id,wersja,data,typ,metry,decyzja,czas FROM plan_biegow WHERE org=? ORDER BY wersja',org)){const k=r.konto+'\n'+r.trener+'\n'+r.id;plany.set(k,[...(plany.get(k)??[]),r])}
    for(const [klucz,wersje] of plany){
      const [konto,trener,id]=klucz.split('\n'),o=osoba.get(konto),t=osoba.get(trener),w=wersje.at(-1),z=planZrodlo.get(konto+'\n'+id),s=z&&stareP.get(z.id),ten=s&&s.coach_id===t?.sub
      if(!o||!t)continue
      if(ten){
        if(w.decyzja==='odwołano')dec.odwolanePlany.push(z.id)
        else if(wersje.length>1&&(w.data!==wersje[0].data||w.metry!==wersje[0].metry||w.typ!==wersje[0].typ))zmiany.push({tabela:'trainings',id:z.id,pola:{date:w.data,distance_km:km(w.metry),...(w.typ===wersje[0].typ?{}:{type:TYP_PLANU[w.typ]??'Interwały'})},
          gdy:{date:s.date,distance_km:s.distance_km,type:s.type},zgodne:String(s.date).slice(0,10)===wersje[0].data&&Math.round(Number(s.distance_km)*1000)===wersje[0].metry})
        continue
      }
      const numer=numerZOne('plan',org,konto,trener,id)
      if(w.decyzja==='odwołano'||stareP.has(numer))continue
      nowe.trainings.push({id:numer,athlete_id:o.ath,coach_id:t.sub,date:w.data,type:TYP_PLANU[w.typ]??'Interwały',distance_km:km(w.metry),status:'planned',plan_source:'coach',description:TYP_PLANU[w.typ]?null:w.typ,created_at:iso(w.czas>1e11?w.czas:teraz)})
    }

    // Społeczność. Stara aplikacja zna tylko wpisy widoczne dla wszystkich, więc węższe zostają w One.
    const starePosty=new Map(d.wpisy.map(w=>[w.id,w.athlete_id])),posty=new Map(starePosty),zdjecia=new Set(bazy.heritage.prepare("SELECT 1 FROM sqlite_master WHERE name='hv_media'").get()?czytaj('heritage',"SELECT wpis FROM hv_media WHERE org=? AND stan<>'usuniete'",org).map(r=>r.wpis):[])
    for(const w of hv('wpisy')){
      const o=osoba.get(w.autor)
      if(!o||starePosty.has(w.id))continue
      if(w.rodzaj!=='tekst'||w.widok!=='publiczny'||o.a.is_public!==true){dec.wezszyWidok++;continue}
      if(zdjecia.has(w.id))dec.zdjeciaWpisow++
      posty.set(w.id,o.ath)
      nowe.wpisy.push({id:w.id,athlete_id:o.ath,tresc:w.tresc,created_at:iso(w.kiedy),ukryty_at:w.ukryty?iso(teraz):null})
    }
    const stareKomentarze=new Set(d.wpisy_komentarze.map(k=>k.id))
    for(const k of hv('komentarze')){
      const o=osoba.get(k.autor)
      if(o&&!stareKomentarze.has(k.id)&&posty.has(k.rodzic))nowe.wpisy_komentarze.push({id:k.id,wpis_id:k.rodzic,athlete_id:o.ath,tresc:k.tresc,created_at:iso(k.kiedy),ukryty_at:k.ukryty?iso(teraz):null})
    }
    const stareBrawa=new Set(d.spolecznosc_brawa.map(b=>b.kto+'\n'+b.klucz))
    for(const r of czytaj('heritage','SELECT wpis,kto,kiedy FROM hv_reakcje WHERE org=?',org)){
      const o=osoba.get(r.kto),autor=posty.get(r.wpis)
      if(o&&autor&&autor!==o.ath&&!stareBrawa.has(o.ath+'\np:'+r.wpis))nowe.spolecznosc_brawa.push({kto:o.ath,komu:autor,klucz:'p:'+r.wpis,utworzono:iso(r.kiedy)})
    }
    const para=(a,b)=>[a,b].sort().join('\n'),znajomi=new Map(d.friendships.map(f=>[para(f.requester_id,f.addressee_id),f])),obserwuja=new Set(d.follows.map(f=>f.follower_id+'\n'+f.following_id)),blokady=new Set(d.blokady.map(b=>b.blokujacy_id+'\n'+b.zablokowany_id))
    for(const r of hv('relacje')){
      const [a,b]=[osoba.get(r.od),osoba.get(r.do)]
      if(!a||!b)continue
      if(r.typ==='blok'&&!blokady.has(a.ath+'\n'+b.ath))nowe.blokady.push({blokujacy_id:a.ath,zablokowany_id:b.ath,created_at:iso(r.kiedy)})
      if(r.typ==='obserwuj'&&!obserwuja.has(a.ath+'\n'+b.ath))nowe.follows.push({id:r.id,follower_id:a.ath,following_id:b.ath,created_at:iso(r.kiedy)})
      if(!['znajomi','zapros'].includes(r.typ))continue
      const s=znajomi.get(para(a.ath,b.ath)),status=r.typ==='znajomi'?'accepted':'pending'
      if(!s)nowe.friendships.push({id:r.id,requester_id:a.ath,addressee_id:b.ath,status,created_at:iso(r.kiedy)})
      else if(status==='accepted'&&s.status==='pending')zmiany.push({tabela:'friendships',id:s.id,pola:{status},gdy:{status:'pending'},zgodne:true})
    }
    const staraOdznaka=new Set(d.achievements.map(a=>a.athlete_id+'\n'+a.badge_id)),wazna=new Map(czytaj('heritage','SELECT konto,id,stan FROM heritage_decyzje WHERE org=? ORDER BY nr',org).map(r=>[r.konto+'\n'+r.id,r.stan]))
    for(const m of czytaj('heritage','SELECT konto,id,czas FROM heritage_medale WHERE org=? AND nr>=0 ORDER BY czas,konto,id',org)){
      const o=osoba.get(m.konto)
      if(o&&!staraOdznaka.has(o.ath+'\n'+m.id)&&(wazna.get(m.konto+'\n'+m.id)??'ważna')==='ważna')nowe.achievements.push({id:numerZOne('odznaka',org,m.konto,m.id),athlete_id:o.ath,badge_id:m.id,earned_at:iso(m.czas)})
    }
    const starePojedynki=new Set(d.duels.map(p=>p.id))
    dec.pojedynki=hv('pojedynki').filter(p=>!starePojedynki.has(p.id)).length

    // Prywatność idzie za osobą: ukryty profil i zakończona współpraca z trenerem obowiązują także po powrocie.
    const ludzie=new Map(hv('osoby').map(o=>[o.id,o.widok])),trenerPrzejscia=new Map(czytaj('klub','SELECT konto,trener FROM dawne_osoby WHERE org=?',org).map(r=>[r.konto,r.trener]))
    const relacje=new Map(czytaj('genesis',"SELECT zawodnik,trener FROM g_relacje WHERE org=? AND stan='aktywna'",org).map(r=>[r.zawodnik,r.trener]))
    const zgody=new Map(czytaj('genesis','SELECT zawodnik,odbiorca,zakres,stan FROM g_zgody WHERE org=? ORDER BY wersja',org).map(r=>[[r.zawodnik,r.odbiorca,r.zakres].join('\n'),r.stan]))
    for(const [konto,o] of osoba){
      const widok=ludzie.get(konto)
      if(widok&&widok!=='publiczny'&&o.a.is_public===true)zmiany.push({tabela:'athletes',id:o.ath,pola:{is_public:false},gdy:{is_public:true},zgodne:true})
      if(widok==='publiczny'&&o.a.is_public!==true)dec.szerszyProfil.push(o.ath)
      const dawny=osoba.get(trenerPrzejscia.get(konto)),obecny=osoba.get(relacje.get(konto))
      if(dawny&&dawny!==obecny&&o.a.coach_id===dawny.sub)zmiany.push({tabela:'athletes',id:o.ath,pola:{coach_id:obecny?.sub??null},gdy:{coach_id:dawny.sub},zgodne:true})
      if(obecny&&['plan','treningi'].some(z=>zgody.get([konto,relacje.get(konto),z].join('\n'))==='cofnieta'))dec.cofnieteZgody.push(o.ath)
    }
  }finally{for(const b of Object.values(bazy))b.close()}
  raport.dopisane=Object.fromEntries(Object.entries(nowe).map(([t,l])=>[t,l.length]))
  raport.poprawione=zmiany.filter(z=>z.zgodne).length
  raport.doDecyzji.zmienioneWObuMiejscach=zmiany.filter(z=>!z.zgodne).map(({tabela,id})=>({tabela,id}))
  return {sql:zapiszSql(nowe,zmiany.filter(z=>z.zgodne),teraz),raport}
}

const cytat=s=>"'"+String(s).replaceAll("'","''")+"'"
const wartosc=v=>v===null?'null':typeof v==='string'?cytat(v):String(v)
const OSOBY={training_logs:['athlete_id'],trainings:['athlete_id'],wpisy:['athlete_id'],wpisy_komentarze:['athlete_id'],spolecznosc_brawa:['kto','komu'],friendships:['requester_id','addressee_id'],follows:['follower_id','following_id'],blokady:['blokujacy_id','zablokowany_id'],achievements:['athlete_id']}
const BRAK={training_logs:"not exists (select 1 from public.training_logs s where s.athlete_id = w.athlete_id and s.external_id = w.external_id)",
  spolecznosc_brawa:'not exists (select 1 from public.spolecznosc_brawa s where s.kto = w.kto and s.klucz = w.klucz)',achievements:'not exists (select 1 from public.achievements s where s.athlete_id = w.athlete_id and s.badge_id = w.badge_id)',
  follows:'not exists (select 1 from public.follows s where s.follower_id = w.follower_id and s.following_id = w.following_id)',
  friendships:'not exists (select 1 from public.friendships s where (s.requester_id, s.addressee_id) in ((w.requester_id, w.addressee_id), (w.addressee_id, w.requester_id)))'}
function zapiszSql(nowe,zmiany,teraz){
  const linie=['-- Powrót do BiegaMy.run: dopisuje do starej bazy to, co powstało w One. Przygotowane '+iso(teraz)+'.',
    '-- Uruchamia wyłącznie dyrektor, po kopii bazy. Drugie uruchomienie niczego nie zmienia. Wyzwalacze są wyłączone, więc nikt nie dostanie starych powiadomień.',
    'begin;',"set local session_replication_role = replica;","set local timezone = 'UTC';"]
  for(const [t,wiersze] of Object.entries(nowe))for(let i=0;i<wiersze.length;i+=500){
    const czesc=wiersze.slice(i,i+500),kolumny=[...new Set(czesc.flatMap(Object.keys))]
    linie.push(`insert into public.${t} (${kolumny.join(', ')}) select ${kolumny.map(k=>'w.'+k).join(', ')} from json_populate_recordset(null::public.${t}, ${cytat(JSON.stringify(czesc))}::json) w`+
      ' where '+[...OSOBY[t].map(k=>`exists (select 1 from public.athletes a where a.id = w.${k})`),...(BRAK[t]?[BRAK[t]]:[])].join(' and ')+' on conflict do nothing;')
  }
  for(const z of zmiany)linie.push(`update public.${z.tabela} set ${Object.entries(z.pola).map(([k,v])=>k+' = '+wartosc(v)).join(', ')} where id = ${cytat(z.id)} and ${Object.entries(z.gdy).map(([k,v])=>k+' is not distinct from '+wartosc(v)).join(' and ')};`)
  linie.push('commit;')
  const zId=Object.entries(nowe).filter(([t,l])=>l.length&&l[0].id)
  linie.push(zId.length?zId.map(([t,l])=>`select '${t}' as tabela, count(*) as jest, ${l.length} as mialo_byc from public.${t} where id in (select (x->>'id')::uuid from json_array_elements(${cytat(JSON.stringify(l.map(({id})=>({id}))))}::json) x)`).join('\nunion all ')+';':"select 'nic nowego' as tabela, 0 as jest, 0 as mialo_byc;")
  return linie.join('\n')+'\n'
}
