import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {plikiW} from '../hosting/kopie.mjs'
import {TABELE,WYCHODZACE} from './mapa-zrodla.mjs'
import {numeryPowrotu} from './powrot.mjs'

// Rozliczenie przejścia. Czyta paczkę i bazy One, niczego nie zapisuje. Świadomie nie używa przekładu ani raportu z wczytania:
// liczy od nowa, więc wykrywa też błąd w samym narzędziu. Pusta lista problemów to warunek przełączenia ludzi na One.
const DOBA=86400000,dzienW=x=>new Date(x).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const sekundy=t=>{const c=/^(?:(\d+):)?(\d+):(\d\d)$/.exec(String(t??'').trim());return c?Number(c[1]??0)*3600+Number(c[2])*60+Number(c[3]):null}
const metry=km=>Math.round(Number(km??0)*1000)
const tekst=x=>typeof x==='string'?x.trim():''
const suma=(l,f)=>l.reduce((a,x)=>a+f(x),0)
const wgKlucza=(l,k)=>new Map(l.map(x=>[k(x),x]))
const grupy=(l,k)=>{const m=new Map();for(const x of l)m.has(k(x))?m.get(k(x)).push(x):m.set(k(x),[x]);return m}
const ZNACZNIK='__badge__'
// Własna lista nazw, niezależna od przekładu: dawny rodzaj, rodzaj w One i czy One trzyma przy nim dystans.
const INNE=new Map([['rower','Rower',1],['spacer','Spacer',1],['pływanie','Pływanie',1],['siłownia','Trening siłowy'],['trening siłowy','Trening siłowy'],['wzmacniający','Trening siłowy'],['joga','Joga i mobilność'],
  ['joga i mobilność','Joga i mobilność'],['narty','Narty',1],['ergometr','Ergometr',1],['orbitrek','Orbitrek'],['zastępczy','Inna aktywność',1],['inna aktywność','Inna aktywność',1]].map(([n,r,d])=>[n,{rodzaj:r,dystans:!!d}]))

// To samo dla planu. Odpoczynek nie ma miary, bieg ma dystans albo czas, reszta czas.
const BIEGI_PLANU=new Map([['spokojny','Spokojny bieg'],['bieg spokojny','Spokojny bieg'],['spokojny bieg','Spokojny bieg'],['regeneracja','Spokojny bieg'],['wybieganie','Długi bieg'],['długi','Długi bieg'],['długi bieg','Długi bieg'],['tempo','Bieg ciągły'],
  ['bieg ciągły','Bieg ciągły'],['progresja','Progresja'],['interwały','Interwały'],['interwaly','Interwały'],['start','Trening mieszany'],['wyścig','Trening mieszany'],['trening mieszany','Trening mieszany'],['rytmy','Rytmy'],['podbiegi','Podbiegi'],['fartlek','Fartlek']])
const ODPOCZYNEK=['odpoczynek','dzień wolny','wolne'],slowa=x=>String(x??'').replace(/[\p{Cc}]/gu,' ').replace(/\s+/g,' ').trim()
function oczekiwana(t,wlasna){
  const n=slowa(t.type).toLowerCase(),m=metry(t.distance_km),min=Math.round(Number(t.duration_min??0)),czas=min>0&&min<=1440
  if(ODPOCZYNEK.includes(n))return {typ:'Dzień wolny',minuty:null}
  if(BIEGI_PLANU.has(n)&&m>0)return {typ:BIEGI_PLANU.get(n),metry:m}
  if(!czas)return null
  if(n==='regeneracja')return {typ:'Regeneracja',minuty:min}
  if(BIEGI_PLANU.has(n))return {typ:BIEGI_PLANU.get(n),sekundy:min*60}
  const inna=n==='mobilność'?wlasna?'Joga i mobilność':'Mobilność':INNE.get(n)?.rodzaj
  return inna?{typ:inna,minuty:min}:null
}

export function rozlicz({paczka,katalog,org='biegamy',fala=null}){
  const d=paczka.dane,teraz=Date.parse(paczka.manifest.wykonano),problemy=new Map(),liczby={}
  const problem=(kod,przyklad)=>{const p=problemy.get(kod)??{kod,ile:0,przyklady:[]};p.ile++;if(p.przyklady.length<5)p.przyklady.push(przyklad);problemy.set(kod,p)}
  const sprawdz=(ok,kod,przyklad)=>{if(!ok)problem(kod,przyklad)}
  const pliki=plikiW(katalog),bazy=Object.fromEntries(['genesis','klub','heritage','proba','serie'].map(n=>[n,new DatabaseSync(pliki[n],{readOnly:true,timeout:5000})]))
  const czytaj=(n,sql,...a)=>bazy[n].prepare(sql).all(...a),j=w=>({...w,dane:JSON.parse(w.dane)})
  try{
    // 1. Konta.
    const usuniete=u=>u.deleted_at!=null||/^(infinity|9999)/.test(u.banned_until??''),czas=x=>x==null?0:Date.parse(x)
    const profile=grupy([...d.athletes].filter(a=>a.user_id).sort((a,b)=>czas(a.created_at)-czas(b.created_at)||(a.id<b.id?-1:1)),a=>a.user_id)
    const odcisk=sub=>createHash('sha256').update('podmiot\nbiegamy\n'+sub).digest('hex')
    const powiazania=new Map(czytaj('genesis',"SELECT odcisk,konto FROM g_powiazania WHERE dostawca='biegamy'").map(r=>[r.odcisk,r.konto])),przeszli=new Set(czytaj('genesis',"SELECT klucz FROM g_migracje WHERE zrodlo='biegamy-run' AND klucz LIKE 'osoba/%'").map(r=>r.klucz.slice(6)))
    const skad=wgKlucza(czytaj('klub','SELECT konto,zrodlo,stan FROM dawne_osoby WHERE org=?',org),r=>r.konto),nazwyKont=new Map(czytaj('genesis','SELECT id,nazwa FROM g_konta').map(r=>[r.id,r.nazwa]))
    const konto=new Map(),wedlugLogowania=new Map(),decyzje={bezLogowania:0,drugiProfil:0,zawieszone:0,innaFala:0,usunieteWOne:0}
    for(const a of d.athletes)if(!a.user_id||!d['auth.users'].some(u=>u.id===a.user_id))decyzje.bezLogowania++
    for(const u of d['auth.users']){
      const p=profile.get(u.id)??[],k=powiazania.get(odcisk(u.id))
      if(usuniete(u)){sprawdz(!k,'usunięta osoba ma konto w One',p[0]?.id);continue}
      if(!p.length)continue
      decyzje.drugiProfil+=p.length-1
      if(czas(u.banned_until)>teraz){decyzje.zawieszone++;sprawdz(!k,'zawieszona osoba ma konto w One',p[0].id);continue}
      if(fala&&!fala.has(p[0].id)&&!k){decyzje.innaFala++;continue}
      if(!k&&przeszli.has(odcisk(u.id))){decyzje.usunieteWOne++;continue}
      if(!k){problem('osoba bez konta w One',p[0].id);continue}
      if(skad.get(k)?.zrodlo!==p[0].id){problem('konto wskazuje inny profil niż stara aplikacja',p[0].id);continue}
      sprawdz(![...konto.values()].includes(k),'jedno konto One dla dwóch osób',p[0].id)
      konto.set(p[0].id,k)
      wedlugLogowania.set(u.id,p[0].id)
    }
    liczby.osoby={wOne:konto.size,...decyzje}
    for(const [k,r] of skad)sprawdz([...konto.values()].includes(k),'konto z przejścia bez osoby w paczce',r.zrodlo)
    const role=grupy(czytaj('genesis',"SELECT konto,rola FROM g_czlonkostwa WHERE org=? AND stan='aktywne'",org),r=>r.konto),relacje=grupy(czytaj('genesis',"SELECT zawodnik,trener FROM g_relacje WHERE org=? AND stan='aktywna'",org),r=>r.zawodnik)
    const zgody=czytaj('genesis','SELECT zawodnik,odbiorca,zakres,wersja,stan,tekst FROM g_zgody WHERE org=? ORDER BY wersja',org),trenerzy=new Set(d.coaches.map(c=>c.id))
    const profil=wgKlucza(d.athletes,a=>a.id),ma=(k,r)=>(role.get(k)??[]).some(x=>x.rola===r)
    for(const [ath,k] of konto){
      const a=profil.get(ath),t=konto.get(wedlugLogowania.get(a.coach_id)),oczekiwany=t&&t!==k&&trenerzy.has(a.coach_id)?t:null
      sprawdz(ma(k,'zawodnik'),'brak roli zawodnika',ath)
      sprawdz(ma(k,'trener')===trenerzy.has(a.user_id),'rola trenera niezgodna ze starą bazą',ath)
      const obecni=(relacje.get(k)??[]).map(r=>r.trener)
      sprawdz(obecni.length===(oczekiwany?1:0)&&(!oczekiwany||obecni[0]===oczekiwany),'inny trener niż w starej aplikacji',ath)
      const prosba=d.prosby_trenera.some(p=>p.athlete_id===ath&&p.coach_id===a.coach_id&&p.status==='przyjeta')
      const przeniesione=zgody.filter(z=>z.zawodnik===k&&z.tekst==='biegamy-prosba-trenera-v1'&&z.stan==='udzielona')
      sprawdz(!przeniesione.length||prosba&&przeniesione.every(z=>z.odbiorca===oczekiwany&&['plan','treningi'].includes(z.zakres)),'zgoda bez udokumentowanej prośby',ath)
      sprawdz(!prosba||!oczekiwany||['plan','treningi'].every(z=>przeniesione.some(x=>x.zakres===z)),'zagubiona udokumentowana zgoda',ath)
      sprawdz(nazwyKont.get(k)&&!nazwyKont.get(k).includes('@'),'nieprawidłowa nazwa konta',ath)
    }

    // 2. Treningi: każdy stary trening dokładnie raz, z tą samą treścią, i ten sam licznik kilometrów co w starej aplikacji.
    const wHistorii=grupy(czytaj('klub','SELECT konto,rodzaj,id,dzien,inny,stan,dane FROM dawne WHERE org=?',org).map(j),r=>r.konto)
    const importy=new Map()
    for(const r of czytaj('klub','SELECT konto,dostawca,id,wersja,zapis FROM przyjete_importy WHERE org=? ORDER BY konto,dostawca,id,wersja',org)){
      const k=r.konto+'\n'+r.dostawca+'\n'+r.id
      if(!importy.has(k))importy.set(k,[])
      importy.get(k).push(JSON.parse(r.zapis))
    }
    const stareTreningi=grupy(d.training_logs,l=>l.athlete_id),stareSumy=wgKlucza(paczka.wyliczenia.biegi,b=>b.zawodnik),bilans=[]
    // Rekordy, które powstały w One i wróciły do starej bazy: w One żyją dalej u siebie, więc nie mają drugiego zapisu w historii.
    const wlasne=numeryPowrotu(bazy.klub,org)
    const uzyte=new Set(),t0=liczby.treningi={wPaczce:0,wDzienniku:0,czeka:0,pytania:0,tylkoHistoria:0,duplikaty:0,juzWOne:0,zOne:0,inneWDzienniku:0,inneCzekaja:0,innePodobne:0}
    const inneWOne=grupy(czytaj('klub','SELECT konto,id,wersja,rodzaj,dzien,czas,metry,zegarek,aktywna FROM aktywnosci WHERE org=? ORDER BY konto,id,wersja',org),r=>r.konto+'\n'+r.zegarek),uzyteInne=new Set()
    // Pytania do osób: o co pytamy i co odpowiedziały. Klucz zapisu to stary/<numer> albo bieg/<dostawca>/<numer>.
    const pytania=grupy(czytaj('klub','SELECT konto,stan,zapisy,licza FROM dawne_pytania WHERE org=?',org).map(r=>({...r,klucze:new Set(JSON.parse(r.zapisy).flatMap(z=>z.klucze)),powtorzenia:new Set(r.licza?JSON.parse(r.zapisy).filter(z=>!z.klucze.some(x=>JSON.parse(r.licza).includes(x))).flatMap(z=>z.klucze):[])})),r=>r.konto)
    const zapytano=(k,...klucze)=>(pytania.get(k)??[]).some(p=>klucze.every(x=>p.klucze.has(x)))
    const razem=(a,b)=>Math.abs(a.utc-b.utc)<=120000||a.utc<b.utc+b.czas*1000&&b.utc<a.utc+a.czas*1000
    const importyOsoby=grupy([...importy],([n])=>n.split('\n')[0])
    for(const [ath,k] of konto){
      const stare=(stareTreningi.get(ath)??[]).filter(l=>!tekst(l.training_type).startsWith(ZNACZNIK)),moje=wHistorii.get(k)??[],nowe=wgKlucza(moje.filter(r=>r.rodzaj==='trening'),r=>r.id)
      sprawdz(nowe.size===moje.filter(r=>r.rodzaj==='trening').length,'trening dwa razy w historii',ath)
      const b={osoba:ath,staraKm:0,dziennikKm:0,czekaKm:0,powody:{}}
      t0.wPaczce+=stare.length
      const przeniesione=new Set(moje.filter(r=>r.rodzaj==='trening'&&r.stan==='dziennik').map(r=>k+'\n'+r.dane.bieg.dostawca+'\n'+r.dane.bieg.id)),zInnegoZrodla=(importyOsoby.get(k)??[]).filter(([n])=>!przeniesione.has(n)).map(([,v])=>v)
      for(const l of stare){
        if(wlasne.has(l.id)){const m=isRunType(l.training_type)?metry(l.distance_km):0;t0.zOne++;b.staraKm+=m;b.dziennikKm+=m;continue}
        const r=nowe.get(l.id)
        if(!r){problem('brakujący trening',l.id);continue}
        nowe.delete(l.id)
        const m=metry(l.distance_km),s=sekundy(l.duration),bieg=r.dane.bieg,run=isRunType(l.training_type)&&m>0
        const inny=isRunType(l.training_type)?null:INNE.get(tekst(l.training_type).toLowerCase()),liczySie=!!inny&&r.dane.czas>0&&r.dane.czas<=172800&&Date.parse(l.logged_at)<=teraz
        sprawdz((r.dane.metry??0)===m&&tekst(l.training_type)===(r.dane.typ??'')&&(s===null||s===0||r.dane.czas===s),'zmieniona treść treningu',l.id)
        sprawdz(!r.dane.komentarz&&!r.dane.trener,'notatka po treningu w One',l.id)
        sprawdz(!!r.dane.luzno===(l.casual_effort===true)&&(r.dane.wznios??0)===Number(l.elevation_gain??0),'zgubione podbiegi albo znacznik startu treningowego',l.id)
        if(run)b.staraKm+=m
        if(['dziennik','czeka','pytanie'].includes(r.stan)){
          const wersje=importy.get(k+'\n'+bieg?.dostawca+'\n'+bieg?.id)
          sprawdz(run&&bieg.metry===m&&bieg.czas>0&&(s===null||bieg.czas===s)&&bieg.utc<=teraz,'bieg niezgodny ze starym wpisem',l.id)
          sprawdz(bieg.dostawca==='intervals'?bieg.id===l.external_id:bieg.id===l.id,'bieg z cudzym numerem',l.id)
          // Start: ten sam co w starej bazie albo cofnięty o przesunięcie polskiego czasu (wpisy z zegarka sprzed poprawki godzin).
          const roznica=Date.parse(l.logged_at)-bieg.utc,polskie=(Date.parse(new Date(bieg.utc).toLocaleString('sv-SE',{timeZone:'Europe/Warsaw'}).replace(' ','T')+'Z')-Math.floor(bieg.utc/1000)*1000)
          sprawdz(Math.abs(roznica)<1000||l.source==='intervals'&&Math.abs(roznica-polskie)<1000,'przesunięty start biegu',l.id)
          sprawdz(r.dzien===dzienW(bieg.utc),'bieg w złym dniu',l.id)
          if(r.stan==='pytanie'){t0.pytania++;b.czekaKm+=m;sprawdz((pytania.get(k)??[]).some(p=>p.stan==='czeka'&&p.klucze.has('stary/'+l.id)),'trening czeka na odpowiedź, a osoba nie ma pytania',l.id);continue}
          if(r.stan==='czeka'){t0.czeka++;b.czekaKm+=m;sprawdz(!wersje||bieg.dostawca==='intervals','bieg czeka, a jest już w dzienniku',l.id);continue}
          t0.wDzienniku++
          b.dziennikKm+=m
          if(!wersje){problem('bieg zniknął z dziennika',l.id);continue}
          uzyte.add(k+'\n'+bieg.dostawca+'\n'+bieg.id)
          const w=wersje[0]
          sprawdz(!/strava/i.test((l.source??'')+(l.external_source??''))||wersje.every(v=>v.odbiorca===null),'trening ze Stravy widoczny dla trenera',l.id)
          sprawdz(wersje.length>1||w.metry===m&&w.czas===bieg.czas&&Math.abs(w.utc-bieg.utc)<=120000&&w.dzien===r.dzien,'bieg w dzienniku ma inne liczby',l.id)
        }else if(r.stan.startsWith('aktywnosc')){
          // Rower, siła i reszta. Nie mają kilometrów biegowych, ale mają swój dzień, czas i dystans.
          const klucz=k+'\n'+(l.external_source==='intervals'&&l.external_id?l.external_id:'stara/'+l.id),wersje=inneWOne.get(klucz)
          sprawdz(liczySie,'trening bez biegania w dzienniku bez podstawy',l.id)
          sprawdz(Math.abs(Date.parse(r.dzien)-Date.parse(dzienW(Date.parse(l.logged_at))))<=DOBA,'trening bez biegania w złym dniu',l.id)
          if(r.stan==='aktywnosc-czeka'){t0.inneCzekaja++;sprawdz(skad.get(k)?.stan==='czeka','trening czeka, choć osoba zdecydowała już o trenerze',l.id);continue}
          if(r.stan==='aktywnosc-podobna'){
            t0.innePodobne++
            sprawdz((inneWOne.get(k+'\nnull')??[]).some(w=>w.dzien===r.dzien&&w.rodzaj===inny?.rodzaj),'trening uznany za podobny bez podobnego wpisu',l.id)
            continue
          }
          t0.inneWDzienniku++
          uzyteInne.add(klucz)
          if(!wersje){problem('trening bez biegania zniknął z dziennika',l.id);continue}
          const w=wersje[0],stad=w.id===createHash('sha256').update('aktywnosc\n'+org+'\n'+l.id).digest('hex').slice(0,32)
          sprawdz(!stad||wersje.length>1||w.rodzaj===inny?.rodzaj&&w.dzien===r.dzien&&w.czas===(s||r.dane.czas)&&w.metry===(inny.dystans&&m>0&&m<=1000000?m:null),'trening bez biegania ma w dzienniku inne liczby',l.id)
        }else{
          const p=r.dane.powod,naKm=m&&(r.dane.czas??0)*1000/m
          const slusznie={'nie-bieg':!isRunType(l.training_type)&&!liczySie,'bez-dystansu':isRunType(l.training_type)&&!m,'bez-czasu':run&&!r.dane.czas,'czas-watpliwy':run&&(naKm<90||naKm>3600),przyszlosc:run&&Date.parse(l.logged_at)>teraz,'ze-stravy':/strava/i.test((l.source??'')+(l.external_source??''))}[p]
          if(p==='duplikat'){
            t0.duplikaty++
            const para=stare.find(x=>x.id===r.dane.duplikat),druga=para&&moje.find(x=>x.rodzaj==='trening'&&x.id===para.id)
            // Bez pytania powtórzeniem jest tylko ta sama aktywność z zegarka. Równy dystans i czas nie są dowodem.
            sprawdz(para&&['dziennik','czeka','pytanie'].includes(druga?.stan)&&!!l.external_id&&para.external_id===l.external_id,'trening uznany za duplikat bez pary',l.id)
          }else if(p==='juz-w-one'){
            t0.juzWOne++
            // Dowód jest jeden z dwóch: bieg z innego źródła o tej samej porze i dystansie albo słowo tej osoby.
            const ten={utc:r.dane.utc,czas:s??r.dane.czas??0},naZegarku=l.source==='intervals'&&zInnegoZrodla.some(v=>v.some(w=>razem(w,ten)&&Math.abs(w.metry-m)<=Math.max(300,.05*Math.max(w.metry,m))))
            sprawdz(naZegarku||(pytania.get(k)??[]).some(p=>p.powtorzenia.has('stary/'+l.id)),'trening uznany za znany, a One go nie ma',l.id)
          }else{t0.tylkoHistoria++;sprawdz(slusznie===true,'trening pominięty bez powodu',l.id)}
          if(run)b.powody[p]=(b.powody[p]??0)+m
        }
      }
      for(const id of nowe.keys())problem('trening, którego nie było w starej bazie',id)
      const stara=stareSumy.get(ath)
      sprawdz(Math.abs(metry(stara?.km)-b.staraKm)<1,'suma kilometrów inna niż w starej aplikacji',ath)
      sprawdz(b.staraKm===b.dziennikKm+b.czekaKm+suma(Object.values(b.powody),x=>x),'kilometry bez wyjaśnienia',ath)
      if(b.staraKm)bilans.push(b)
    }
    const dostawcy=grupy([...importy.keys()],k=>k.split('\n')[1])
    for(const k of inneWOne.keys())if(k.includes('\nstara/'))sprawdz(uzyteInne.has(k),'trening bez biegania w dzienniku bez źródła',k.split('\n')[1])
    for(const k of dostawcy.get('biegamy')??[])sprawdz(uzyte.has(k),'bieg w dzienniku bez źródła',k.split('\n')[2])
    liczby.zegarekWOne=(dostawcy.get('intervals')??[]).filter(k=>!uzyte.has(k)).length
    // Podobne biegi, które zostały w dzienniku. Każdą taką parę osoba sama uznała za dwa treningi albo ma o nią pytanie.
    const wpisy=grupy([...importy].filter(([,v])=>v.at(-1).aktywny).map(([k,v])=>({konto:k.split('\n')[0],pierwszy:v[0],...v.at(-1)})),w=>w.konto),klucz=w=>'bieg/'+w.dostawca+'/'+w.id
    const swiadomie=(a,b)=>{const {decyzja}=a.pierwszy;return decyzja?.wybor==='osobny'&&decyzja.kto!=='przejscie'&&(decyzja.kolizje??[decyzja]).some(x=>x.dostawca===b.dostawca&&x.wpis===b.id)}
    const zReki=w=>w.start==='dzien'||w.dostawca==='biegamy'&&w.zrodlo==='recznie'
    let pary=0
    for(const [k,g] of wpisy){
      g.sort((a,b)=>a.utc-b.utc)
      for(let i=0;i<g.length;i++)for(let n=i+1;n<g.length&&g[n].utc-g[i].utc<=DOBA+g[i].czas*1000;n++){
        const [a,b]=[g[i],g[n]],reczne=[a,b].filter(zReki).length
        // Zegarek i wpis z ręki o tym samym dystansie i czasie, dwa identyczne wpisy z ręki albo dwa urządzenia o tej samej porze.
        // Przy wpisie z ręki godzina nic nie znaczy.
        const blisko=(m,s)=>a.dzien===b.dzien&&Math.abs(a.metry-b.metry)<=m&&Math.abs(a.czas-b.czas)<=s
        if(!(reczne===2?blisko(50,5):reczne?blisko(100,Math.max(120,.1*Math.max(a.czas,b.czas))):razem(a,b)))continue
        pary++
        sprawdz(swiadomie(a,b)||swiadomie(b,a)||zapytano(k,klucz(a),klucz(b)),'powtórzony bieg w dzienniku bez decyzji',a.id+' '+b.id)
      }
    }
    liczby.paryDoSprawdzenia=pary

    // 3. Plany.
    const poniedzialek=(x=>{const n=new Date(x+'T12:00Z');n.setUTCDate(n.getUTCDate()-(n.getUTCDay()+6)%7);return n.toISOString().slice(0,10)})(dzienW(teraz))
    const kalendarz=grupy(czytaj('klub',`SELECT b.konto,b.trener,b.id,b.wersja,b.data,b.typ,b.metry,b.decyzja,o.plan FROM plan_biegow b
      LEFT JOIN odcinki_biegu o ON (o.org,o.konto,o.trener,o.wersja)=(b.org,b.konto,b.trener,b.wersja) WHERE b.org=? ORDER BY b.wersja`,org).map(({plan,...r})=>{
      const x=plan===null?{}:JSON.parse(plan),{opis='',minuty,odcinki}=Array.isArray(x)?{odcinki:x}:x
      return {...r,opis,minuty,sekundy:odcinki?suma(odcinki,o=>(o.sekundy??0)*o.powtorzenia+(o.truchtSek??o.postojSek??0)*(o.powtorzenia-1)):null}
    }),r=>r.konto+'\n'+r.trener+'\n'+r.id)
    const p0=liczby.plany={wPaczce:0,wKalendarzu:0,czeka:0,tylkoHistoria:0,bezMiary:0,zmienioneWOne:0,skasowane:0},planWierszy=new Map(),plany=[]
    for(const t of d.trainings){
      const k=konto.get(t.athlete_id)
      if(!k||wlasne.has(t.id))continue
      p0.wPaczce++
      const r=(wHistorii.get(k)??[]).find(x=>x.rodzaj==='plan'&&x.id===t.id)
      if(!r){problem('brakujący plan',t.id);continue}
      planWierszy.set(k,(planWierszy.get(k)??0)+1)
      sprawdz((r.dane.metry??0)===metry(t.distance_km)&&tekst(t.description)===(r.dane.opis??'')&&tekst(t.pace)===(r.dane.tempo??'')&&r.dzien===String(t.date).slice(0,10),'zmieniona treść planu',t.id)
      const autor=konto.get(wedlugLogowania.get(t.coach_id))??(t.plan_source==='coach'&&!t.coach_id?konto.get(wedlugLogowania.get(profil.get(t.athlete_id).coach_id)):null)
      const trener=autor&&autor!==k&&(trenerzy.has(t.coach_id)||!t.coach_id)?autor:null,wlasna=!trener&&(autor===k||!t.coach_id&&t.plan_source!=='coach')
      const aktualny=r.dzien>=poniedzialek&&t.status==='planned'&&(trener||wlasna)
      plany.push({t,r,k,czyj:trener??k,wlasna,aktualny,ma:aktualny?oczekiwana(t,wlasna):null})
    }
    // Dzień wolny ustępuje treningowi, a z dwóch dni wolnych albo dwóch mobilności zostaje jedna. Ustępuje też temu, co w tym dniu stoi już w One.
    const dni=grupy(plany.filter(x=>x.ma),x=>x.k+'\n'+x.czyj+'\n'+x.r.dzien),numer=r=>/^(kalendarz|wlasny)\/(\d+)$/.exec(r.stan)
    const samotna=x=>['Dzień wolny','Mobilność'].includes(x.ma.typ)
    for(const l of dni.values())for(const x of l)x.ustepuje=samotna(x)&&(x.ma.typ==='Dzień wolny'&&l.some(y=>y.ma.typ!=='Dzień wolny')||l.some(y=>y!==x&&y.ma.typ===x.ma.typ&&numer(y.r)))
    const wOneTegoDnia=(x,nr)=>[...kalendarz].some(([kl,w])=>kl.startsWith(x.k+'\n'+x.czyj+'\n')&&w.at(-1).id!==nr&&w.at(-1).data===x.r.dzien&&w.at(-1).decyzja!=='odwołano'&&(samotna(x)||w.at(-1).typ==='Dzień wolny'))
    const zgodna=(w,{t,r,ma})=>w.data===r.dzien&&w.typ===ma.typ&&w.metry===(ma.metry??0)&&(ma.sekundy===undefined||w.sekundy===ma.sekundy)&&(ma.minuty===undefined||(w.minuty??null)===ma.minuty)&&
      [slowa(t.description).slice(0,300),slowa(t.pace).slice(0,60),slowa(t.heart_rate).slice(0,60)].every(s=>slowa(w.opis).includes(s))
    const tresc=w=>w&&JSON.stringify([w.data,w.typ,w.metry??0,w.minuty??null,w.opis??'']),miejsca=new Set(),wgNumeru=grupy([...kalendarz.keys()],kl=>kl.split('\n')[0]+'\n'+kl.split('\n')[2])
    // Plan trenera, którego numer zniknął ze starej bazy razem z jego kontem, zostaje w kalendarzu, do którego wszedł.
    const gdzie=({t,r,k,czyj,wlasna},[,miejsce,nr],weszla)=>miejsce==='wlasny'?k+'\n'+k+'\n'+nr:t.coach_id&&!wlasna&&czyj!==k?k+'\n'+czyj+'\n'+nr:
      (wgNumeru.get(k+'\n'+nr)??[]).find(kl=>kl.split('\n')[1]!==k&&kalendarz.get(kl).some(w=>tresc(w)===weszla))??null
    for(const x of plany){
      const {t,r,k,wlasna,aktualny,ma,ustepuje}=x,wpis=numer(r),weszla=tresc(r.dane.kalendarz),miejsce=wpis&&gdzie(x,wpis,weszla),wersje=miejsce&&kalendarz.get(miejsce),ostatnia=wersje?.at(-1)
      if(miejsce)sprawdz(!miejsca.has(miejsce),'dwa dawne treningi w jednym miejscu kalendarza One',t.id)
      miejsca.add(miejsce)
      if(!aktualny||!ma||ustepuje){
        p0.tylkoHistoria++
        if(aktualny&&!ma)p0.bezMiary++
        // Zrobiony albo sprzed tego tygodnia mógł wejść do kalendarza wcześniej. Ten, którego kalendarz już nie pokaże, jest odwołany albo zmieniony w One.
        sprawdz(r.stan!=='plan-czeka'&&(!wpis||wersje?.some(w=>tresc(w)===weszla)&&(!aktualny||ostatnia.wersja>ostatnia.id)),'w kalendarzu One jest trening, którego nie powinno być',t.id)
        continue
      }
      if(wlasna&&r.stan==='plan-czeka'){p0.czeka++;sprawdz(skad.get(k).stan==='czeka','plan nie trafił do kalendarza One',t.id);continue}
      if(!wpis&&r.dane.powod==='zajety-dzien'&&wOneTegoDnia(x)){p0.tylkoHistoria++;continue}
      if(!wersje||wlasna!==(wpis[1]==='wlasny')){problem('plan nie trafił do kalendarza One',t.id);continue}
      p0.wKalendarzu++
      // Zmiana w One dopisuje nową wersję, więc wśród starszych musi być ta, która tu weszła. Inaczej ktoś zmienił zapis po cichu.
      const zmieniona=tresc(ostatnia)!==weszla||ostatnia.decyzja!=='zapis'
      if(zmieniona)p0.zmienioneWOne++
      sprawdz(zmieniona?wersje.slice(0,-1).some(w=>tresc(w)===weszla):zgodna(ostatnia,x)||wOneTegoDnia(x,ostatnia.id),'inny trening w kalendarzu One',t.id)
    }
    for(const [k,l] of wHistorii){
      const plan=l.filter(r=>r.rodzaj==='plan'),skasowane=plan.filter(r=>r.stan==='skasowany')
      p0.skasowane+=skasowane.length
      sprawdz(plan.length-skasowane.length===(planWierszy.get(k)??0)&&!skasowane.some(r=>d.trainings.some(t=>t.id===r.id)),'plan, którego nie było w starej bazie',skad.get(k)?.zrodlo)
    }

    // 4. Odznaki: ta sama data, żadnej zgubionej i żadnej dodanej przy okazji.
    const medale=new Map(czytaj('heritage','SELECT konto,id,nr,czas FROM heritage_medale WHERE org=?',org).map(r=>[r.konto+'\n'+r.id,r])),oczekiwane=new Map(),o0=liczby.odznaki={zDawnaData:0,dawne:0}
    const zdobycia=[...d.achievements.map(a=>({ath:a.athlete_id,id:a.badge_id,czas:Date.parse(a.earned_at),rekord:a.id})),
      ...d.training_logs.filter(l=>tekst(l.training_type).startsWith(ZNACZNIK)).map(l=>({ath:l.athlete_id,id:l.training_type.slice(ZNACZNIK.length),czas:Date.parse(l.logged_at),rekord:l.id,znacznik:true}))]
    for(const z of zdobycia){
      const k=konto.get(z.ath)
      if(!k||z.znacznik&&d.achievements.some(a=>a.athlete_id===z.ath&&a.badge_id===z.id))continue
      const klucz=k+'\n'+z.id
      if(medale.has(klucz))oczekiwane.set(klucz,Math.min(z.czas,oczekiwane.get(klucz)??Infinity))
      else if((wHistorii.get(k)??[]).some(r=>r.rodzaj==='odznaka'&&r.id===z.rekord&&r.dane.odznaka===z.id))o0.dawne++
      else problem('brakująca odznaka',z.rekord)
    }
    for(const [klucz,c] of oczekiwane){o0.zDawnaData++;sprawdz(medale.get(klucz).czas===c,'odznaka z inną datą',klucz.split('\n')[1])}
    for(const [klucz,m] of medale)sprawdz(m.nr>=0||oczekiwane.has(klucz),'odznaka, której nie było w starej bazie',m.id)

    // 5. Społeczność.
    const hv=t=>new Map(czytaj('heritage','SELECT id,rodzic,dane FROM hv_'+t+' WHERE org=?',org).map(r=>[r.id,{...JSON.parse(r.dane),rodzic:r.rodzic}]))
    const [ludzie,rel,posty,kom,pojedynki]=['osoby','relacje','wpisy','komentarze','pojedynki'].map(hv),s0=liczby.spolecznosc={wpisy:0,komentarze:0,brawa:0,znajomosci:0,obserwacje:0,blokady:0,pojedynki:0}
    for(const [ath,k] of konto){
      const o=ludzie.get(k)
      if(!o){problem('brak profilu społeczności',ath);continue}
      sprawdz(profil.get(ath).is_public===true||o.widok==='prywatny','prywatny profil stał się widoczny',ath)
      sprawdz(!o.nazwa.includes('@')&&!(profil.get(ath).full_name??'').trim().split(/\s+/).slice(1).some(x=>x.length>2&&o.nazwa.includes(x)),'profil społeczności pokazuje więcej niż imię',ath)
    }
    const blok=new Set(d.blokady.map(b=>[b.blokujacy_id,b.zablokowany_id].sort().join('\n')))
    for(const w of d.wpisy){
      const k=konto.get(w.athlete_id),x=posty.get(w.id)
      if(!k||!tekst(w.tresc)){sprawdz(!x,'wpis osoby, która nie przechodzi',w.id);continue}
      if(!x){problem('brakujący wpis',w.id);continue}
      s0.wpisy++
      sprawdz(x.autor===k&&(x.edytowano||x.tresc===tekst(w.tresc))&&x.kiedy===Date.parse(w.created_at),'zmieniony wpis',w.id)
      sprawdz(w.ukryty_at==null||x.ukryty===true,'ukryty wpis znów jest widoczny',w.id)
      sprawdz(profil.get(w.athlete_id).is_public===true||x.widok==='prywatny','wpis z prywatnego profilu jest widoczny',w.id)
    }
    for(const c of d.wpisy_komentarze){
      const k=konto.get(c.athlete_id),x=kom.get(c.id)
      if(!k||!tekst(c.tresc)||!posty.has(c.wpis_id)){sprawdz(!x,'komentarz osoby, która nie przechodzi',c.id);continue}
      if(!x){problem('brakujący komentarz',c.id);continue}
      s0.komentarze++
      sprawdz(x.autor===k&&x.tresc===tekst(c.tresc)&&x.rodzic===c.wpis_id&&(c.ukryty_at==null||x.ukryty===true),'zmieniony komentarz',c.id)
    }
    const brawa=new Set(czytaj('heritage','SELECT wpis,kto FROM hv_reakcje WHERE org=?',org).map(r=>r.wpis+'\n'+r.kto))
    for(const b of d.spolecznosc_brawa)if(b.klucz.startsWith('p:')&&konto.has(b.kto)&&konto.has(b.komu)&&posty.has(b.klucz.slice(2))&&b.kto!==b.komu){s0.brawa++;sprawdz(brawa.has(b.klucz.slice(2)+'\n'+konto.get(b.kto)),'brakujące brawo',b.id)}
    const zwiazek=(typ,a,b)=>[...rel.values()].filter(r=>r.typ===typ&&r.od===a&&r.do===b)
    for(const b of d.blokady)if(konto.has(b.blokujacy_id)&&konto.has(b.zablokowany_id)){s0.blokady++;sprawdz(zwiazek('blok',konto.get(b.blokujacy_id),konto.get(b.zablokowany_id)).length===1,'zgubiona blokada',b.blokujacy_id)}
    for(const f of d.friendships){
      const [a,b]=[konto.get(f.requester_id),konto.get(f.addressee_id)]
      if(!a||!b||a===b)continue
      const zablokowani=blok.has([f.requester_id,f.addressee_id].sort().join('\n')),x=rel.get(f.id)
      if(zablokowani){sprawdz(!x,'znajomość osób, które się zablokowały',f.id);continue}
      if(f.status!=='accepted')continue
      s0.znajomosci++
      sprawdz(zwiazek('znajomi',a,b).length+zwiazek('znajomi',b,a).length===1,'brakująca znajomość',f.id)
    }
    const obserwuje=new Set()
    for(const f of d.follows){
      const [a,b]=[konto.get(f.follower_id),konto.get(f.following_id)]
      if(!a||!b||a===b||obserwuje.has(a+b)||blok.has([f.follower_id,f.following_id].sort().join('\n')))continue
      obserwuje.add(a+b)
      s0.obserwacje++
      sprawdz(zwiazek('obserwuj',a,b).length===1,'brakujące obserwowanie',f.id)
    }
    for(const p of d.duels)if(p.status==='finished'&&konto.has(p.challenger_id)&&konto.has(p.opponent_id)){
      const x=pojedynki.get(p.id),zwyciezca=p.winner_id===p.challenger_id?'autor':p.winner_id===p.opponent_id?'adresat':null
      s0.pojedynki++
      const wynik=n=>n==null||n===''?null:Number(n)
      sprawdz(x?.stan==='koniec'&&x.a===wynik(p.challenger_score)&&x.b===wynik(p.opponent_score)&&(x.wygrana??null)===zwyciezca,'zgubiony albo zmieniony pojedynek',p.id)
    }

    // 6. Zawody, wyniki, rozmowy, akcje. Kilometry akcji policzyła stara baza własną funkcją.
    const wydarzenia=new Map(czytaj('klub','SELECT rodzaj,id,dzien,dane FROM dawne_wydarzenia WHERE org=?',org).map(r=>[r.rodzaj+'/'+r.id,j(r)])),ma1=(ath,rodzaj,id)=>(wHistorii.get(konto.get(ath))??[]).find(r=>r.rodzaj===rodzaj&&r.id===String(id))
    const w0=liczby.wydarzenia={zawody:0,zapisy:0,starty:0,startyUsunieteWOne:0,wyniki:0,rekordy:0,akcje:0,udzialy:0,rozmowy:0,zmienioneWyniki:0}
    const zawody=new Set()
    for(const r of d.races)if(r.status==='approved'){const x=wydarzenia.get('zawody/'+r.id);w0.zawody++;zawody.add(r.id);sprawdz(x?.dzien===String(r.date).slice(0,10)&&x.dane.nazwa===tekst(r.name),'brakujące zawody',r.id)}
    for(const z of d.race_signups)if(konto.has(z.athlete_id)&&zawody.has(z.race_id)){w0.zapisy++;sprawdz(ma1(z.athlete_id,'zapis',z.id)?.dane.zawody===z.race_id,'brakujący zapis na zawody',z.id)}
    // Zapis i cel na zawody, które dopiero będą, stoją na liście startów One raz, z dniem i dystansem ze starego kalendarza. Do decyzji osoby czekają.
    // Startu, który osoba usunęła w One, nie przywracamy, więc go liczymy, zamiast nazywać błędem.
    const starty=grupy(czytaj('klub','SELECT konto,id,wersja,zawody,dzien,metry,stan FROM starty_zawodnika WHERE org=?',org),r=>r.konto+'\n'+r.zawody)
    const przyszle=new Map(d.races.filter(r=>zawody.has(r.id)&&String(r.date).slice(0,10)>=dzienW(teraz)&&metry(r.distance_km)>=100&&metry(r.distance_km)<=1000000).map(r=>[r.id,r]))
    const cele=a=>{try{const l=typeof a.race_goals==='string'?JSON.parse(a.race_goals):a.race_goals;return Array.isArray(l)?l:[]}catch{return []}}
    const zapisani=new Set(d.race_signups.map(z=>z.athlete_id+'\n'+z.race_id)),chce=new Set([...zapisani,...d.athletes.flatMap(a=>cele(a).map(c=>a.id+'\n'+c?.race_id))])
    for(const para of chce){
      const [ath,nr]=para.split('\n'),r=przyszle.get(nr),k=konto.get(ath)
      if(!r||!k)continue
      const rekordy=(wHistorii.get(k)??[]).filter(x=>['zapis','cel'].includes(x.rodzaj)&&x.dane.zawody===nr&&x.stan!=='skasowany'),l=starty.get(k+'\n'+'dawne/'+nr)??[],nasz=rekordy.some(x=>x.stan==='start')
      w0.starty++
      if(skad.get(k).stan==='czeka'){sprawdz(rekordy.length&&rekordy.every(x=>x.stan==='start-czeka')&&!l.length,'start nie czeka na decyzję osoby',nr);continue}
      if(!l.length&&nasz){w0.startyUsunieteWOne++;continue}
      sprawdz(l.length===1&&rekordy.every(x=>x.stan!=='start-czeka')&&(l[0].wersja>1||!nasz||l[0].metry===metry(r.distance_km)&&l[0].dzien===String(r.date).slice(0,10)&&l[0].stan===(zapisani.has(para)?'zapisany':'plan')),'brakujący albo zmieniony start',nr)
    }
    for(const w of d.wyniki_zgloszone)if(konto.has(w.athlete_id)){const x=ma1(w.athlete_id,'wynik',w.id);w0.wyniki++;sprawdz(x&&(x.dane.czas??null)===(w.czas_s??null)&&(x.dane.oficjalny??null)===(w.oficjalny_czas_s??null),'brakujący albo zmieniony wynik',w.id)}
    for(const ath of konto.keys())for(const pole of ['pb_5k','pb_10k','pb_half','pb_marathon']){const v=tekst(profil.get(ath)[pole]);if(v){w0.rekordy++;sprawdz(ma1(ath,'rekord',pole)?.dane.wynik===v,'brakujący rekord życiowy',ath+' '+pole)}}
    // Cele z profilu: tyle samo różnych, ile osoba miała, także gdy dwa biegi mają tę samą nazwę i dzień (S28). Cel bez zawodów z kalendarza też się liczy.
    w0.cele=0
    for(const ath of konto.keys()){
      const a=profil.get(ath)
      let l
      try{l=typeof a.race_goals==='string'?JSON.parse(a.race_goals.trim()||'null'):a.race_goals}catch{continue}
      l=(Array.isArray(l)?l:[]).filter(c=>tekst(c?.name))
      const rozne=l.length?new Set(l.map(c=>JSON.stringify([tekst(c.name),String(c.date??'').slice(0,10),tekst(c.race_id)||tekst(c.impreza_klucz)||tekst(c.miejscowosc)]))).size:tekst(a.goal)||tekst(a.target_race)?1:0
      w0.cele+=rozne
      sprawdz((wHistorii.get(konto.get(ath))??[]).filter(x=>x.rodzaj==='cel'&&x.stan!=='skasowany').length>=rozne,'zgubiony cel startowy',ath)
    }
    const kmAkcji=new Map(paczka.wyliczenia.akcje.map(a=>[a.akcja,a.km]))
    for(const a of d.akcje)if(a.testowa!==true&&a.wystartowala_at){
      const x=wydarzenia.get('akcja/'+a.id)
      w0.akcje++
      // Wynik akcji zakończonej co najmniej dwa dni przed zapisaniem jest historią. Późniejsza zmiana w starej bazie to uwaga dla dyrektora, nie dla One.
      const historyczny=!!x?.dane.do&&Date.parse(x.dane.naDzien)-Date.parse(x.dane.do)>DOBA,inny=x&&x.dane.metry!==metry(kmAkcji.get(a.id))
      if(historyczny&&inny){w0.zmienioneWyniki++;continue}
      sprawdz(x&&!inny&&(x.dane.progi??[]).length===d.akcja_progi.filter(p=>p.akcja_id===a.id&&p.przekroczony_at).length,'akcja bez historii albo z inną sumą',a.slug)
      for(const w of paczka.wyliczenia.wklady)if(w.akcja===a.id&&konto.has(w.zawodnik)){w0.udzialy++;const u=ma1(w.zawodnik,'akcja',a.id)?.dane.metry;sprawdz(u===metry(w.km)||historyczny&&u!==undefined,'zgubiony wkład w akcję',w.zawodnik)}
    }
    // Własny odczyt dawnego zapisu, niezależny od przekładu: znacznik strony nie może trafić do historii jako tekst, a zwykły tekst nie może zniknąć.
    const taSamaWiadomosc=(x,b)=>{
      if(!x)return false
      const t=tekst(b),glos=t.startsWith('<div class="voice-msg">'),cofnieta=t.startsWith('<span class="msg-recall">'),obrazow=(t.match(/<img [^<>]*src="/gi)??[]).length
      if(glos||cofnieta)return x.dane.rodzaj===(glos?'głosowa':'cofnięta')&&!x.dane.tresc
      if(!obrazow)return x.dane.tresc===t&&!x.dane.rodzaj
      return ['zdjęcie','GIF'].includes(x.dane.rodzaj)&&(x.dane.plikow??1)===obrazow&&(x.dane.tresc??'')===t.replace(/<img [^<>]*>/gi,' ').replace(/[ \t]+/g,' ').trim()
    }
    for(const m of d.messages)if(konto.has(m.athlete_id)&&tekst(m.body)){w0.rozmowy++;sprawdz(taSamaWiadomosc(ma1(m.athlete_id,'wiadomosc',m.id),m.body),'zgubiona wiadomość',m.id)}
    for(const m of d.peer_messages)if(konto.has(m.from_id)&&konto.has(m.to_id)&&tekst(m.body)){w0.rozmowy++;sprawdz([m.from_id,m.to_id].every(x=>taSamaWiadomosc(ma1(x,'rozmowa',m.id),m.body)),'zgubiona wiadomość',m.id)}

    const czyjTrening=new Map(d.training_logs.map(l=>[l.id,l.athlete_id]))
    for(const c of d.log_comments){const kogo=czyjTrening.get(c.log_id);if(konto.has(kogo)&&konto.has(c.athlete_id)&&tekst(c.body)){w0.rozmowy++;sprawdz(taSamaWiadomosc(ma1(kogo,'komentarz',c.id),c.body),'zgubiony komentarz pod treningiem',c.id)}}

    // 7. Księga: suma losów zgadza się z liczbą rekordów w każdej tabeli.
    const ksiega=grupy(czytaj('klub','SELECT tabela,klucz,los FROM dawne_rekordy WHERE org=?',org),r=>r.tabela),k0=liczby.ksiega={rekordow:0,rozliczonych:0,usunieteKonta:0,doDecyzji:0}
    const logowanie=wgKlucza(d['auth.users'],u=>u.id),bezKonta=new Set(d['auth.users'].filter(usuniete).map(u=>u.id)),plan=wgKlucza(d.training_plans,x=>x.id),tydzien=wgKlucza(d.coach_week_templates,x=>x.id),trening=wgKlucza(d.training_logs,x=>x.id),wpisy1=wgKlucza(d.wpisy,x=>x.id)
    // Rekord może zostać poza księgą tylko wtedy, gdy wskazuje osobę, której w One nie ma.
    const wskazane=w=>Object.values({...w,p:plan.get(w.plan_id)?.athlete_id,t:tydzien.get(w.week_template_id)?.coach_id,l:trening.get(w.log_id??tekst(w.klucz).slice(2))?.athlete_id,x:wpisy1.get(w.wpis_id??tekst(w.klucz).slice(2))?.athlete_id}).filter(v=>profil.has(v)&&!konto.has(v)||logowanie.has(v)&&!wedlugLogowania.has(v))
    for(const t of WYCHODZACE){
      const znane=new Set((ksiega.get(t)??[]).map(r=>r.klucz)),klucz=w=>TABELE[t].klucz.map(x=>w[x]).join('/')
      const brak=d[t].filter(w=>!znane.has(['auth.users','coaches'].includes(t)?createHash('sha256').update(klucz(w)).digest('hex'):klucz(w)))
      k0.rekordow+=d[t].length
      k0.rozliczonych+=d[t].length-brak.length
      for(const w of brak){
        const kto=wskazane(w)
        if(kto.some(v=>bezKonta.has(v)||bezKonta.has(profil.get(v)?.user_id)))k0.usunieteKonta++
        else if(kto.length)k0.doDecyzji++
        else problem('rekord bez losu',t+' '+klucz(w))
      }
    }

    // 8. Prywatność: w paczce tylko kolumny z mapy, w One żadnego numeru logowania.
    for(const t of WYCHODZACE)for(const w of d[t].slice(0,1))for(const kol of Object.keys(w))sprawdz(TABELE[t].kolumny.includes(kol),'kolumna spoza mapy w paczce',t+'.'+kol)
    const loginy=d['auth.users'].map(u=>u.id)
    for(const [n,db] of Object.entries(bazy))for(const {name} of db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all())
      for(const w of db.prepare('SELECT * FROM "'+name+'"').iterate())for(const [kol,v] of Object.entries(w))if(typeof v==='string'&&v.length>=36&&/[0-9a-f]{8}-[0-9a-f]{4}-/.test(v)&&loginy.some(id=>v.includes(id)))problem('numer logowania zapisany w One',n+'.'+name+'.'+kol)
    return {ok:!problemy.size,problemy:[...problemy.values()],liczby,bilans}
  }finally{for(const b of Object.values(bazy))b.close()}
}

const km=m=>(m/1000).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})
const POWODY={duplikat:'powtórzenia','juz-w-one':'znane z innego źródła','bez-czasu':'bez czasu','czas-watpliwy':'wątpliwy czas',przyszlosc:'data z przyszłości','ze-stravy':'ze Stravy'}
// Zestawienie dla człowieka. Osoby występują wyłącznie jako numer profilu.
export function opis(r){
  const {liczby:l}=r,w=[]
  w.push(r.ok?'ROZLICZENIE: ZGODNE':'ROZLICZENIE: NIEZGODNE. Nie przełączaj ludzi na One.')
  for(const p of r.problemy)w.push('  ✗ '+p.kod+': '+p.ile+' (np. '+p.przyklady.slice(0,3).join(', ')+')')
  w.push('Osoby w One: '+l.osoby.wOne+'. Do decyzji: bez logowania '+l.osoby.bezLogowania+', drugi profil '+l.osoby.drugiProfil+', zawieszone '+l.osoby.zawieszone+', inna fala '+l.osoby.innaFala+', usunięte w One '+l.osoby.usunieteWOne)
  w.push('Treningi: '+l.treningi.wPaczce+' = w dzienniku '+l.treningi.wDzienniku+' + czeka na decyzję osoby '+l.treningi.czeka+(l.treningi.pytania?' + czeka na odpowiedź, czy to nie powtórzenie '+l.treningi.pytania:'')+' + tylko w historii '+l.treningi.tylkoHistoria+' + powtórzenia '+l.treningi.duplikaty+(l.treningi.juzWOne?' + znane One z innego źródła '+l.treningi.juzWOne:'')+(l.treningi.zOne?' + powstałe w One '+l.treningi.zOne:'')+'. Pary do sprawdzenia: '+l.paryDoSprawdzenia)
  w.push('Plany: '+l.plany.wPaczce+' = w kalendarzu '+l.plany.wKalendarzu+(l.plany.czeka?' + czeka na decyzję osoby '+l.plany.czeka:'')+' + w historii '+l.plany.tylkoHistoria+(l.plany.zmienioneWOne?'. Zmienione potem w One: '+l.plany.zmienioneWOne:'')+(l.plany.skasowane?'. Skasowane w starej aplikacji: '+l.plany.skasowane:''))
  if(l.plany.bezMiary)w.push('  Bez dystansu i czasu albo o nieznanej nazwie, do uzupełnienia przez trenera: '+l.plany.bezMiary)
  w.push('Odznaki z dawną datą: '+l.odznaki.zDawnaData+', spoza dzisiejszego katalogu: '+l.odznaki.dawne)
  w.push('Społeczność: '+Object.entries(l.spolecznosc).map(([k,v])=>k+' '+v).join(', '))
  const {zmienioneWyniki,...wydarzenia}=l.wydarzenia
  w.push('Wydarzenia: '+Object.entries(wydarzenia).map(([k,v])=>k+' '+v).join(', '))
  if(zmienioneWyniki)w.push('Zakończone akcje, których suma zmieniła się później w starej bazie: '+zmienioneWyniki+'. One zostaje przy wyniku z końca akcji.')
  w.push('Rekordy starej bazy: '+l.ksiega.rekordow+' = rozliczone '+l.ksiega.rozliczonych+' + osób z usuniętym kontem '+l.ksiega.usunieteKonta+' + do decyzji '+l.ksiega.doDecyzji)
  const roznice=r.bilans.filter(b=>b.staraKm!==b.dziennikKm)
  w.push('Kilometry: '+km(suma(r.bilans,b=>b.staraKm))+' w starej aplikacji, '+km(suma(r.bilans,b=>b.dziennikKm))+' w dziennikach One. Osób z różnicą: '+roznice.length)
  for(const b of roznice.slice(0,50))w.push('  '+b.osoba+': '+km(b.staraKm)+' → '+km(b.dziennikKm)+(b.czekaKm?', czeka '+km(b.czekaKm):'')+Object.entries(b.powody).map(([p,m])=>', '+(POWODY[p]??p)+' '+km(m)).join(''))
  return w.join('\n')
}
