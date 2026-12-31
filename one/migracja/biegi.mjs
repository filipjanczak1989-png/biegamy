import {createHash} from 'node:crypto'
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {czasS,km01} from '../../supabase/functions/_shared/kolizja-importu.mjs'
import {ODPOWIEDZI,odpowiedzi} from '../convergence/powtorzenia.mjs'
import {porownaj,rodzaj,sasiedniDzien,tenSamDystans,wyrazne} from '../ten-sam-bieg.mjs'
import {poprawiony} from '../dziennik.mjs'
import {dzienW,godzinyZegarka,ustaloneStarty,zapisStary} from './przeklad.mjs'

// Treningi z One w kształcie starej bazy. Wspólne dla powrotu (powrot.mjs) i licznika akcji (licznik.mjs), żeby jeden trening miał w obu ten sam los.
export function numerZOne(...czesci){
  const h=createHash('sha256').update('one\n'+czesci.join('\n')).digest('hex')
  return h.slice(0,8)+'-'+h.slice(8,12)+'-8'+h.slice(13,16)+'-'+'89ab'[parseInt(h[16],16)%4]+h.slice(17,20)+'-'+h.slice(20,32)
}
// Co do metra, jak w dzienniku One. Zaokrąglenie do dziesięciu metrów zostawiało różnicę po każdej poprawce dystansu (W5 Astry I).
export const km=m=>Math.round(m)/1000
// Znaczniki w external_type. Licznik akcji pomija trening, którego typu nie zna, a sam wiersz zostaje w historii osoby.
export const DO_DECYZJI='do-decyzji',PO_AKCJI='po-zamknieciu-akcji',POWTORZENIE='powtorzenie',SCHOWANY='schowany-w-one'
const NASZE=[DO_DECYZJI,POWTORZENIE,SCHOWANY]
// Zapis samej starej bazy, wyłączony jako powtórzenie, niesie w znaczniku swój pierwotny typ. Bez tego nie dałoby się go oddać, gdy osoba zmieni odpowiedź
// (MIG-UNDO, Astra I): „powtorzenie:Run” wraca jako „Run”, a samo „powtorzenie” jako brak typu.
export const wylaczony=typ=>typ===POWTORZENIE||String(typ??'').startsWith(POWTORZENIE+':')
export const zeZnacznikiem=typ=>typ===null||typ===undefined?POWTORZENIE:POWTORZENIE+':'+typ
export const pierwotnyTyp=typ=>typ===POWTORZENIE?null:typ.slice(POWTORZENIE.length+1)
const zegarek=s=>Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
const tempo=(m,s)=>{if(!(m>0))return null;const t=Math.round(s*1000/m);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
const iso=ms=>new Date(ms).toISOString(),DOBA=86400000
// Stara aplikacja zna mniej rodzajów biegu. Nieznanej nazwy nie liczyłaby do kilometrów, więc dostaje rodzaj bez własnych odznak, tak jak w Heritage.
const rodzajStary=t=>t===undefined?'Spokojny':isRunType(t)?t:'Wybieganie'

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

// Trening z One i stary rekord to jedno, gdy łączy je numer (przeniesiony albo z tego samego zegarka), start i czas trwania z dwóch urządzeń
// albo słowo zawodnika. Sam dzień i dystans nie łączą nigdy, bo kto trenuje dwa razy dziennie, miewa dwa równe biegi.
// Wiersz dopisany stąd wcześniej (wlasny) to tylko odbicie biegu z One. Ustępuje, gdy stara baza dostała ten trening od siebie, choćby
// później, więc wynik nie zależy od kolejności: licznik przed zegarkiem i zegarek przed licznikiem dają to samo.
//   nowe      stara baza ich nie zna
//   podobne   może to ten sam trening, a może nie. Czekają na odpowiedź zawodnika i do niej niczego nie zmieniają
//   znane     stare rekordy, których One nie potrzebuje: ma ten trening z innego źródła. polaczone: ile biegów z One ma tam swój odpowiednik
//   zmiany    człowiek poprawił je w One. zgodne: stary rekord ma jeszcze wartość sprzed poprawki, więc nikt go nie ruszył.
//             znacznik: własny wiersz przestaje się liczyć albo (null) liczy się znowu
//   czasy     własne wiersze bez czasu, do uzupełnienia przy powrocie
//   ukryte    stara baza je liczy, a One nie: osoba je schowała albo to drugi zapis biegu, który stara baza już ma
//   innaSuma  kilka starych rekordów jednego biegu, których suma różni się od niego
//   innyRodzaj  zawodnik nazwał w One bieg, który stara baza ma pod innym rodzajem. Sam rodzaj nie zmienia starego rekordu
//   pytania   pary do rozstrzygnięcia przez zawodnika: zapis z One i stary rekord
export function treningiZOne({d,czytaj,osoby,org,teraz,godziny=null}){
  const stare=new Map(d.training_logs.map(l=>[l.id,l])),poNumerze=new Map(d.training_logs.filter(l=>l.external_id).map(l=>[l.athlete_id+'\n'+l.external_id,l.id]))
  const przeniesione=new Map(czytaj('klub',"SELECT konto,id,dane FROM dawne WHERE org=? AND rodzaj='trening' AND stan='dziennik'",org).map(r=>{const b=JSON.parse(r.dane).bieg;return [r.konto+'\n'+b.dostawca+'\n'+b.id,r.id]}))
  const sekundy=x=>(x.dostawca==='intervals'?x.ruch:null)||x.czas,biegi=new Map(),treningi=[],w={nowe:[],podobne:[],znane:[],polaczone:0,zmiany:[],czasy:[],ukryte:[],innaSuma:[],innyRodzaj:[],pytania:[]}
  // Wersja 0 to rodzaj, który przyszedł razem z biegiem ze starej aplikacji. Od wersji 1 podała go osoba w One.
  const oznaczenia=czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name='rodzaje_biegow'").length?
    czytaj('klub','SELECT konto,dostawca,wpis,wersja,rodzaj FROM rodzaje_biegow WHERE org=?',org).map(r=>({...r,klucz:r.konto+'\n'+r.dostawca+'\n'+r.wpis})):[]
  const nazwane=new Map(oznaczenia.map(r=>[r.klucz,r.rodzaj])),zmienione=new Set(oznaczenia.filter(r=>r.wersja>0).map(r=>r.klucz))
  for(const r of czytaj('klub','SELECT konto,dostawca,id,zapis FROM przyjete_importy WHERE org=? ORDER BY konto,dostawca,id,wersja',org)){const k=r.konto+'\n'+r.dostawca+'\n'+r.id;biegi.set(k,[...(biegi.get(k)??[]),JSON.parse(r.zapis)])}
  const dodaj=(ath,konto,dostawca,id,wersje,wiersz,przeniesiony,klucz)=>{
    // Dostawca biegamy: numer biegu w One to numer starego rekordu.
    const numer=numerZOne('bieg',org,konto,dostawca,id),x=wersje.at(-1),zZegarka=dostawca==='intervals'?poNumerze.get(ath+'\n'+id):undefined,stary=przeniesiony??(dostawca==='biegamy'?id:zZegarka===numer?undefined:zZegarka)
    treningi.push({ath,konto,klucz,nazwany:klucz.startsWith('bieg/')&&zmienione.has(konto+'\n'+dostawca+'\n'+id),wersje,x,rodzaj:rodzaj(wiersz.training_type),stary,wlasny:stary===undefined?stare.get(numer):undefined,
      wiersz:{id:numer,athlete_id:ath,...wiersz,logged_at:iso(x.utc),created_at:iso(teraz),
        ...(dostawca==='intervals'?{source:'intervals',external_source:'intervals',external_id:id}:{source:'manual',external_source:'one',external_id:dostawca+'-'+id})}})
  }
  for(const [klucz,wersje] of biegi){
    const [konto,dostawca,id]=klucz.split('\n'),o=osoby.get(konto),x=wersje.at(-1)
    if(o)dodaj(o.ath,konto,dostawca,id,wersje,{training_type:rodzajStary(nazwane.get(klucz)??x.typTreningu),distance_km:km(x.metry),duration:zegarek(sekundy(x)),pace:tempo(x.metry,sekundy(x)),external_type:dostawca==='intervals'?'Run':null},przeniesione.get(klucz),'bieg/'+dostawca+'/'+id)
  }
  // Marsze, rower i siłownia z zegarka połączonego w One. Dziennik One ich nie liczy, ale stara aplikacja i licznik akcji znają je tak samo jak biegi.
  if(czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name='intervals_aktywnosci'").length)
    for(const r of czytaj('klub',"SELECT konto,id,dane FROM intervals_aktywnosci WHERE org=? AND stan='inna' AND brak IS NULL ORDER BY konto,id",org)){
      const o=osoby.get(r.konto),dane=JSON.parse(r.dane),x={...dane,dostawca:'intervals',aktywny:true,start:dane.zrodlo==='MANUAL'?'podany':'urzadzenie'},s=sekundy(x)
      if(o)dodaj(o.ath,r.konto,'intervals',r.id,[x],{training_type:x.nazwa==='Bieg bez czasu'?'Spokojny':x.nazwa,distance_km:x.metry>0?km(x.metry):null,duration:s>0?zegarek(s):null,pace:null,external_type:null},undefined,'inna/'+r.id)
    }

  const odp=odpowiedzi(czytaj('klub',"SELECT 1 FROM sqlite_master WHERE type='table' AND name='dawne_pytania'").length?czytaj('klub',ODPOWIEDZI,org):[])
  let godz
  try{godz=godzinyZegarka(d.training_logs,godziny)}catch{godz={stan:'nieznane'}} // bez pewnej godziny pytamy, zamiast zgadywać
  // Stary rekord ma najwyżej jeden odpowiednik. Gdy osoba schowała go w One, a stara baza dalej go liczy, może mu odpowiadać inny zapis tego treningu.
  const starty=ustaloneStarty(czytaj,org),zajete=new Map(treningi.filter(t=>t.stary!==undefined).map(t=>[t.stary,t])),wolne=new Map(),kontoOsoby=new Map([...osoby].map(([k,o])=>[o.ath,k]))
  const numeryOne=new Set(treningi.filter(t=>t.x.dostawca==='intervals').map(t=>t.ath+'\n'+t.klucz.split('/').at(-1))),wlasne=new Set(treningi.map(t=>t.wlasny?.id))
  for(const l of d.training_logs){
    const konto=kontoOsoby.get(l.athlete_id),klucze=['stary/'+l.id],wDzienniku=!!zajete.get(l.id)?.x.aktywny
    if(!konto||km01(l.distance_km)===null||String(l.training_type).startsWith('__badge__')||wlasne.has(l.id)||wDzienniku&&!odp.pytanoO(konto))continue
    // Druga kopia aktywności, którą One zna z numeru. Numer wystarcza, nie ma o co pytać.
    if(!zajete.has(l.id)&&l.external_source==='intervals'&&numeryOne.has(l.athlete_id+'\n'+l.external_id))continue
    const z={...zapisStary(l,godz,starty),l,klucze,wDzienniku,pytany:odp.pytanoO(konto,klucze),odpada:!wDzienniku&&odp.odpada(konto,klucze)}
    if(z.utc===null)continue
    wolne.set(l.athlete_id,[...(wolne.get(l.athlete_id)??[]),z])
  }
  // samotne: zna je tylko One. dawne: przeszły ze starej aplikacji i mają w niej swój rekord, więc licznika nie dotyczą.
  const samotne=treningi.filter(t=>t.stary===undefined&&t.x.metry>0),dawne=treningi.filter(t=>t.stary!==undefined&&t.klucz.startsWith('bieg/'))
  const pytano=(t,z)=>odp.pytano(t.konto,[t.klucz],z.klucze)
  // Jak daleko od siebie są dwa zapisy: dystans i, gdy oba go znają, czas z postojami albo w ruchu.
  const roznica=(t,z)=>Math.abs(t.x.metry-z.metry)/z.metry+Math.min(...[t.x.czas,t.x.ruch].map(c=>c>0&&z.czas>0?Math.abs(c-z.czas)/z.czas:1))
  for(const t of [...samotne,...dawne]){
    // Kto uznał bieg za powtórzenie, a potem przywrócił go w dzienniku, zmienił zdanie i ten bieg znowu się liczy.
    t.odpada=!t.x.aktywny&&odp.odpada(t.konto,[t.klucz])
    t.pytany=odp.pytanoO(t.konto,[t.klucz])
    t.bliskie=(wolne.get(t.ath)??[]).filter(z=>Math.abs(z.utc-t.x.utc)<=4*DOBA+Math.max(z.czas??0,t.x.czas??0)*1000)
  }
  // Każda wersja się liczy: poprawiony albo schowany w One bieg to nadal ten sam bieg.
  const relacja=(t,z)=>t.wersje.reduce((w,v)=>{const r=w==='ten sam'?w:porownaj({...v,rodzaj:t.rodzaj},z);return r==='inny'?w:r},'inny')
  const obok=(t,z)=>sasiedniDzien({...t.x,rodzaj:t.rodzaj},z)
  const znany=z=>{if(!zajete.has(z.l.id))w.znane.push(z.l.id)},polacz=(t,z)=>{(t.polaczone??=[]).push(z);z.wzial=true;znany(z)}
  // 1. Dwa urządzenia na jednej trasie. Najpierw biegi widoczne: schowany nie może zabrać rekordu temu, którym osoba go zastąpiła.
  const otwarte=t=>t.odpada?[]:t.bliskie.filter(z=>!z.wzial&&!z.odpada&&!z.wDzienniku&&z.l.id!==t.stary&&!pytano(t,z))
  for(const t of [...samotne].sort((a,b)=>b.x.aktywny-a.x.aktywny))for(const z of otwarte(t))if(relacja(t,z)==='ten sam')polacz(t,z)
  for(const t of dawne)for(const z of otwarte(t))if(!zajete.has(z.l.id)&&relacja(t,z)==='ten sam'){z.wzial=true;znany(z);w.ukryte.push(z.l.id)}
  // 2. Słowo zawodnika. Każde powtórzenie w starej bazie zastępuje tam jeden z biegów, które osoba zostawiła, a które nie mają jeszcze pary.
  //    Dwa wpisy z ręki przy dwóch równych biegach to dwie pary, dlatego przydział obejmuje jak najwięcej biegów. Nadwyżka, jak ultra w częściach,
  //    idzie do najbliższego.
  const poszlaka=(t,z)=>relacja(t,z)!=='inny'||obok(t,z),kandydaci=new Map(),przydzial=new Map()
  for(const t of samotne)if(!t.odpada)for(const z of t.bliskie)if(z.odpada&&pytano(t,z)&&poszlaka(t,z))kandydaci.set(z,[...(kandydaci.get(z)??[]),t])
  for(const [z,l] of kandydaci)l.sort((a,b)=>roznica(a,z)-roznica(b,z))
  const przydziel=(z,byly)=>kandydaci.get(z).some(t=>!byly.has(t)&&byly.add(t)&&(!przydzial.has(t)||przydziel(przydzial.get(t),byly))&&przydzial.set(t,z))
  for(const z of kandydaci.keys())przydziel(z,new Set(samotne.filter(t=>t.polaczone)))
  for(const [t,z] of przydzial){polacz(t,z);t.zeSlowa=true}
  for(const [z,[t]] of kandydaci)if(!z.wzial){t.zeSlowa||=!t.polaczone;polacz(t,z)}
  // Powtórzenie bez pary: w One go nie ma, a stara baza dalej je liczy. Tego nie zmieni żaden automat, więc widzi je dyrektor.
  for(const l of wolne.values())for(const z of l)if(z.odpada&&!z.wzial){znany(z);if(!zajete.has(z.l.id))w.ukryte.push(z.l.id)}
  // 3. Reszta wątpliwości. Dziennik One jest już główny, więc nowy zapis ze starej aplikacji czeka także wtedy, gdy może powtarzać bieg, który z niej
  //    przyszedł wcześniej, albo taki, który osoba schowała.
  const zapytaj=(t,z)=>{t.watpliwy=z.watpliwy=true;w.pytania.push({konto:t.konto,one:t,stary:z})}
  for(const t of samotne)for(const z of otwarte(t))if((t.x.aktywny||!zajete.has(z.l.id))&&relacja(t,z)==='moze')zapytaj(t,z)
  // Sąsiedni dzień to słabsza poszlaka. Gdy o ten stary zapis pytamy już przy innym biegu, ten poczeka na tamtą odpowiedź, a pytanie nie rośnie.
  // Po odpowiedzi „osobny” stary zapis jest już w dzienniku, ale ta druga para nadal czeka na swoje pytanie.
  const poOdpowiedzi=t=>t.bliskie.filter(z=>z.wDzienniku&&(z.pytany||t.pytany)&&!pytano(t,z))
  // Jeden wpis z ręki przy dwóch równych biegach: wiemy, że powtarza któryś z nich, ale nie który. Oba czekają, gdy jeden ma jeszcze sąsiada.
  const blizniaki=new Map()
  for(const l of kandydaci.values())if(l.length>1)for(const t of l)blizniaki.set(t,[...(blizniaki.get(t)??[]),...l])
  for(const t of samotne)if(t.x.aktywny&&(!t.polaczone||blizniaki.has(t))&&!t.watpliwy)for(const z of [...otwarte(t),...poOdpowiedzi(t)])if(obok(t,z)){
    if(z.watpliwy)t.poczeka=true;else zapytaj(t,z)
    for(const b of blizniaki.get(t)??[])b.poczeka=true
  }
  for(const t of samotne)t.watpliwy||=t.poczeka
  for(const t of dawne)for(const z of otwarte(t))if(!zajete.has(z.l.id)&&relacja(t,z)==='moze'&&wyrazne(t.x,z))zapytaj(t,z)

  w.polaczone=samotne.filter(t=>t.polaczone&&t.x.aktywny).length
  const przejete=new Set(samotne.filter(t=>t.x.aktywny).flatMap(t=>(t.polaczone??[]).map(z=>z.l.id)))
  for(const t of treningi){
    const {wersje,x,wiersz,wlasny}=t
    if(wlasny){
      const jest=wlasny.external_type??null,ma=!x.aktywny?SCHOWANY:t.polaczone?POWTORZENIE:t.watpliwy?DO_DECYZJI:null
      if(ma?jest!==ma&&jest!==PO_AKCJI:NASZE.includes(jest))
        w.zmiany.push({tabela:'training_logs',id:wlasny.id,pola:{external_type:ma??wiersz.external_type},gdy:{external_type:jest},zgodne:true,kiedy:wlasny.logged_at,typ:wlasny.training_type,znacznik:ma})
      if(x.aktywny&&!t.polaczone&&wlasny.duration===null&&wiersz.duration)w.czasy.push({tabela:'training_logs',id:wlasny.id,pola:{duration:wiersz.duration,pace:wiersz.pace},gdy:{duration:null},zgodne:true})
    }
    if(t.stary===undefined&&!t.polaczone){
      if(!x.aktywny)continue
      if(t.watpliwy)w.podobne.push(wiersz)
      else if(!wlasny)w.nowe.push(wiersz)
      if(t.watpliwy||!wlasny)continue
    }
    const rekordy=t.polaczone?t.polaczone.map(z=>z.l):[wlasny??stare.get(t.stary)].filter(Boolean)
    if(!rekordy.length)continue
    if(!x.aktywny){w.ukryte.push(...rekordy.map(s=>s.id).filter(id=>!przejete.has(id)));continue}
    if(t.nazwany)w.innyRodzaj.push(...rekordy.filter(s=>s.training_type!==wiersz.training_type).map(s=>s.id))
    const suma=t.polaczone?.reduce((a,z)=>a+z.metry,0),[s]=rekordy
    const zmiana=zgodne=>w.zmiany.push({tabela:'training_logs',id:s.id,pola:{distance_km:wiersz.distance_km,duration:wiersz.duration,pace:wiersz.pace},gdy:{distance_km:s.distance_km,duration:s.duration},zgodne,kiedy:s.logged_at,typ:s.training_type,...(wlasny===s?{wlasny:true}:{})})
    // Zawodnik wskazał zapis z One jako prawidłowy, a stara baza ma wyraźnie inny dystans: na przykład zegarek, który padł w połowie ultra.
    if(rekordy.length>1){
      // Jeden bieg z One i kilka rekordów w starej bazie. Gdy ich suma się zgadza, to jego części. Inaczej coś liczy się tam podwójnie albo brakuje
      // kawałka, a tego nie poprawia żaden automat.
      if(!tenSamDystans(x,{metry:suma}))w.innaSuma.push(...rekordy.map(r=>r.id))
      continue
    }
    if(t.zeSlowa&&!tenSamDystans(x,{metry:suma})){zmiana(true);continue}
    // Dokładniejszy pomiar z zegarka nie jest zmianą, którą trzeba przenosić. Liczy się poprawka człowieka.
    // Stara baza trzyma czasem więcej miejsc po przecinku niż my, więc dystans porównujemy w metrach.
    const czas=czasS(s.duration),jak=v=>Math.abs(v.metry-1000*s.distance_km)<=10&&(czas===null||czas===sekundy(v)),dystans=wersje.some(v=>v!==x&&v.metry!==x.metry)
    if(!poprawiony(wersje)||jak(x)||!dystans&&!wersje.some(v=>v.czas!==x.czas))continue
    zmiana(wersje.some(v=>v!==x&&(jak(v)||!!t.polaczone&&tenSamDystans(v,t.polaczone[0]))))
  }
  // Zawodnik zmienił odpowiedź: zapis wyłączony wcześniej jako powtórzenie jest dziś osobnym biegiem w jego dzienniku, więc w starej bazie ma się znowu liczyć.
  for(const t of treningi){
    const l=t.x.aktywny&&t.stary!==undefined?stare.get(t.stary):null
    if(l&&wylaczony(l.external_type))w.zmiany.push({tabela:'training_logs',id:l.id,pola:{external_type:pierwotnyTyp(l.external_type)},gdy:{external_type:l.external_type},zgodne:true,kiedy:l.logged_at,typ:l.training_type,znacznik:null})
  }
  // Zapisy, o których sam zawodnik powiedział, że powtarzają inny bieg.
  w.potwierdzone=w.ukryte.filter(id=>odp.odpada(kontoOsoby.get(stare.get(id).athlete_id),['stary/'+id]))
  return w
}

// Dzień po końcu akcji to ostatnia chwila na rozliczenie, bo stara baza zamyka dobę w nocy. Potem wynik jest historią i nic go nie zmienia.
export const ostateczna=(a,dzis)=>!!a.koniec&&new Date(Date.parse(String(a.koniec).slice(0,10)+'T12:00Z')+DOBA).toISOString().slice(0,10)<dzis
// Zakończone akcje, których suma zmieniłaby się od treningu z tego dnia.
export const zamknieteAkcje=(d,dzis)=>{
  const l=d.akcje.filter(a=>a.wystartowala_at&&a.testowa!==true&&ostateczna(a,dzis))
  return chwila=>{const dzien=dzienW(Date.parse(chwila));return l.filter(a=>dzien>=String(a.start).slice(0,10)&&dzien<=String(a.koniec).slice(0,10)).map(a=>a.slug)}
}
// Typy zna akcja_typ_liczy w starej bazie. Tu wystarczą te, które mogą powstać w One.
export const doAkcji=typ=>['bieg','marsz'].includes(rodzaj(typ))
