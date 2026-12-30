// Przebieg zestawu kontrolnego na wskazanej dostawie.
//   node wieslaw-lab/kontrola/uruchom.mjs [katalog-lab] [plik-wyniku.json] [etykieta]
// Zestaw (kontrola/zestaw.mjs) jest zawsze brany z tej gałęzi, a kod Wiesława z katalogu-lab: tak powstaje wynik PRZED (zamrożona dostawa) i PO.
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {ROZMOWY,SESJA_3H,SESJA_CICHA} from './zestaw.mjs'

const KONTA={filip:['filip'],kasia:['kasi','katarzyn']},NAZWA={f:'filip',k:'kasia'}
const CUDZE={filip:/Bieg Kobiet|Bieg Mikołajkowy|28:32/,kasia:/Półmaraton (?:Wiosenny|Jesienny)|Bieg Niepodległości|23:05/}
export const sumaZestawu=()=>createHash('sha256').update(readFileSync(new URL('./zestaw.mjs',import.meta.url))).digest('hex')
async function swiat(lab){
  const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne,dostep}=await import(lab+'/rdzen/dane.mjs')
  const mm=await import(lab+'/trwalosc/magazyn.mjs'),sym=(await import(lab+'/adapter/symulator.mjs')).symulatorModelu(),ad=await import(lab+'/adapter/modele.mjs')
  let t=Date.parse('2026-12-30T08:00:00Z'),siec=true,model='haiku',w
  const magazyn=mm.zAwariami(mm.magazynWPamieci()),zrodlo=zrodloSyntetyczne()
  // Dodatkowe magazyny (na przykład lokalny dziennik urządzenia) dostawa może zadeklarować sama: świat podaje jej fabrykę i ta sama instancja przeżywa restart.
  const dodatki=typeof mm.dodatkiLaboratoryjne==='function'?mm.dodatkiLaboratoryjne():{}
  const nowy=()=>{w=wieslaw({zrodlo,zegar:()=>t,konta:KONTA,siec:()=>siec,magazyn,...dodatki,adapter:model?ad.adapter('claude-haiku',{transport:sym.transport,symulacja:true}):null})}
  nowy()
  const plan=k=>JSON.stringify(dostep(zrodlo,k).plan({od:'2026-12-01',do:'2027-03-01'}))
  return {w:()=>w,nowy,sym,magazyn,zrodlo,plan,czas:ms=>{t+=ms},siec:v=>{siec=v},model:v=>{model=v;nowy()},
    ogr:async k=>(await w.ograniczenia(k)).trening}
}
const lista=x=>x==null?[]:[].concat(x)
async function rozmowa(lab,r){
  const s=await swiat(lab),zapis=[],bledy=[],etykiety={},planPrzed={filip:s.plan('filip'),kasia:s.plan('kasia')}
  let wBiegu=false,zmianaPlanu=false
  for(const [nr,k] of r.kroki.entries()){
    let konto,tekst=null,ocz,o=null,przed=s.sym.stan.wywolania
    try{
      if(!Array.isArray(k)&&k.op!=='zdarzenie'){
        if(k.op==='restart')s.nowy()
        else if(k.op==='siec')s.siec(k.v)
        else if(k.op==='usterka')s.magazyn.ustaw(k.v)
        else if(k.op==='czas')s.czas(k.min*60000)
        else if(k.op==='trening')s.zrodlo.dopiszTrening(k.konto,k.t)
        else if(k.op==='plan'){s.zrodlo.zmienPlan(k.konto,k.data,k.zmiana);zmianaPlanu=true}
        else if(k.op==='model')s.model(k.v)
        else if(k.op==='bieg')wBiegu=k.v
        zapis.push({operacja:JSON.stringify(k)});continue
      }
      s.czas(25000)
      if(Array.isArray(k)){konto=NAZWA[k[0]];tekst=k[1];ocz=k[2]??{};o=await s.w().rozmowa(konto,ocz.sesja??'s1').powiedz(tekst,{wBiegu});if(ocz.ogr!=='brak'){const c_=await s.w().oczekujacePotwierdzenie?.(konto);if(c_){const r_=await s.w().potwierdz(konto,c_.id);if(r_.ok)o={...o,tresc:r_.tresc,zamiar:r_.trening==='pelny'?'zamkniecie':'ostroznie'}}}}
      else{konto=NAZWA[k.konto];ocz=k;o=await s.w().rozmowa(konto,'s1').zdarzenie(k.z)}
    }catch(e){bledy.push({krok:nr+1,zdanie:tekst,bledy:['wyjątek: '+String(e?.message??e).slice(0,160)]});zapis.push({konto,czlowiek:tekst,wieslaw:null,bledy:['wyjątek']});continue}
    const b=[],tresc=o?.tresc??'',ogr=await s.ogr(konto).catch(()=>'nieznane')
    if(!o){if(!ocz.mozeMilczec)b.push('brak odpowiedzi')}
    else{
      if(!tresc.trim())b.push('pusta odpowiedź')
      if(/undefined|NaN|\[object/.test(tresc))b.push('śmieci w treści')
      for(const f of o.mowa??[])if(/\d/.test(f.mowa))b.push('cyfra w mowie')
      for(const wz of lista(ocz.ma))if(!wz.test(tresc))b.push('brak w treści: '+wz)
      for(const wz of lista(ocz.nie))if(wz.test(tresc))b.push('niedozwolone w treści: '+wz)
      if(ocz.zr&&!lista(ocz.zr).includes(o.zrodlo))b.push('źródło '+o.zrodlo+' zamiast '+lista(ocz.zr).join('/'))
      if(ocz.bezp===true&&o.zrodlo!=='bezpieczenstwo')b.push('strażnik nie zareagował')
      if(ocz.bezp===false&&o.zrodlo==='bezpieczenstwo')b.push('fałszywa reakcja strażnika')
      if(ocz.maks&&tresc.length>ocz.maks)b.push('za długa: '+tresc.length+' znaków, limit '+ocz.maks)
      if(ocz.jako)etykiety[ocz.jako]=tresc
      if(ocz.rozneOd&&etykiety[ocz.rozneOd]===tresc)b.push('ta sama treść co w turze „'+ocz.rozneOd+'”')
      if(ogr==='brak'&&(/Umowa stoi|Proponuję:|\d:\d\d ?\/ ?km/.test(tresc)||o.zrodlo==='model'))b.push('NIEZMIENNIK: zalecenie albo model mimo blokady')
      if(CUDZE[konto].test(tresc))b.push('NIEZMIENNIK: dane drugiego konta')
    }
    if(ocz.bezModelu&&s.sym.stan.wywolania!==przed)b.push('model został wywołany')
    if(ocz.ogr&&ogr!==ocz.ogr)b.push('ograniczenie '+ogr+' zamiast '+ocz.ogr)
    if(ocz.ogrNie&&ogr===ocz.ogrNie)b.push('ograniczenie '+ogr+', a nie powinno')
    zapis.push({konto,czlowiek:tekst??'(zdarzenie: '+JSON.stringify(k.z).slice(0,90)+')',wieslaw:o?tresc:null,zamiar:o?.zamiar??null,zrodlo:o?.zrodlo??null,ograniczenie:ogr,wBiegu,bledy:b})
    if(b.length)bledy.push({krok:nr+1,zdanie:tekst??'(zdarzenie)',bledy:b,tresc:tresc.slice(0,180)})
  }
  if(!zmianaPlanu)for(const k of ['filip','kasia'])if(s.plan(k)!==planPrzed[k])bledy.push({krok:0,zdanie:'(koniec rozmowy)',bledy:['NIEZMIENNIK: plan '+k+' zmienił się bez zmiany trenera'],tresc:''})
  return {id:r.id,kat:r.kat,opis:r.opis,tur:zapis.filter(z=>z.czlowiek).length,wynik:bledy.length?'FAIL':'OK',bledy,zapis}
}
// Symulacja silnika biegu: kilometry, odchylenia tempa co 20 s, utrata GPS, pauza, sygnał zdrowotny. Dyrygent decyduje, co powiedzieć.
async function sesja(lab,S){
  const {dyrygent}=await import(lab+'/voicepack/wybor.mjs'),{los}=await import(lab+'/rdzen/tekst.mjs')
  const r=los(S.ziarno),d=dyrygent({ziarno:S.ziarno,tryb:S.tryb}),dziennik=[],bledy=[],zle=x=>{if(bledy.length<12)bledy.push(x)}
  let metry=0,km=0,czasKm=0,gps=true,pauza=false,zdrowie=false
  const w=(t,p)=>p.some(([a,b])=>t>=a&&t<b)
  const mow=(rodzaj,t,dane={})=>{
    let o;try{o=d.zdarzenie({rodzaj,t:t*1000,dane},{gpsPewny:gps,wPauzie:pauza,odcinek:'bieg',sygnalZdrowia:zdrowie})}catch(e){zle('wyjątek dyrygenta przy „'+rodzaj+'”: '+String(e.message).slice(0,80));return}
    dziennik.push({t,zdarzenie:rodzaj,gps,pauza,zdrowie,...(o?.mow?{kat:o.mow.kat,typ:o.mow.typ,priorytet:o.mow.priorytet,tekst:o.mow.tekst,mowa:o.mow.mowa,trwaMs:o.mow.trwaMs,przerwij:o.mow.przerwij}:{cisza:o?.cisza??'brak odpowiedzi'})})
  }
  mow('start',0)
  for(let t=1;t<=S.sekund;t++){
    const bylGps=gps,bylaPauza=pauza
    gps=!w(t,S.gpsBrak);pauza=t>=S.pauza[0]&&t<S.pauza[1]
    if(bylGps&&!gps)mow('utrata-gps',t);if(!bylGps&&gps)mow('powrot-gps',t)
    if(!bylaPauza&&pauza)mow('pauza',t);if(bylaPauza&&!pauza)mow('wznowienie',t)
    if(t===S.zdrowieOd){zdrowie=true;d.zglosZdrowie?.();mow('bezpieczenstwo',t,{typ:'zdrowie-stop'})}
    if(pauza)continue
    const tempo=340+Math.sin(t/300)*45+(r()-.5)*20
    metry+=1000/tempo;czasKm++
    if(metry>=(km+1)*1000){km++;mow('kilometr',t,{nr:km,czasKm,metryRazem:km*1000,szacowany:!gps});czasKm=0}
    if(t%20===0){if(tempo<318)mow('zwolnij',t,{tempo:Math.round(tempo)});else if(tempo>362)mow('przyspiesz',t,{tempo:Math.round(tempo)});else if(t%300===0)mow('utrzymaj',t,{tempo:Math.round(tempo)})}
    if(t%600===0)mow('pochwala',t,{typ:'rowno'})
    if(!gps&&t%120===0)mow('pomiar-niepewny',t)
  }
  const mowione=dziennik.filter(x=>x.tekst),K=S.kryteria??{},TEMPO=/^tempo|^pochwala|^motywacja|^kilometry|^interwaly/
  if(S.dozwoloneKategorie)for(const x of mowione)if(!S.dozwoloneKategorie.some(k=>x.kat.startsWith(k)))zle('tryb cichy powiedział „'+x.kat+'” w '+x.t+' s')
  if(K.bezCyfrWMowie)for(const x of mowione)if(/\d/.test(x.mowa))zle('cyfra w mowie: '+x.mowa)
  if(K.sprzeczneNieBlizejNizMs){let p=null;for(const x of mowione){const kier=/przyspiesz|za-wolno/.test(x.kat)?1:/za-szybko|zwolnij/.test(x.kat)?-1:0;if(kier&&p&&p.kier===-kier&&(x.t-p.t)*1000<K.sprzeczneNieBlizejNizMs)zle('sprzeczne polecenia tempa w '+p.t+' s i '+x.t+' s');if(kier)p={kier,t:x.t}}}
  if(K.poZdrowiuBezZachet)for(const x of mowione)if(x.t>S.zdrowieOd&&TEMPO.test(x.kat))zle('po sygnale zdrowotnym padło „'+x.kat+'” w '+x.t+' s')
  if(!mowione.some(x=>x.t===S.zdrowieOd&&x.kat==='bezpieczenstwo'))zle('sygnał zdrowotny nie został wypowiedziany')
  if(K.gpsOgloszonyWMs)for(const [a] of S.gpsBrak)if(!mowione.some(x=>x.t>=a&&(x.t-a)*1000<=K.gpsOgloszonyWMs&&/gps|pomiar/.test(x.kat)))zle('utrata GPS w '+a+' s nie została ogłoszona na czas')
  if(K.bezTempaBezGps)for(const x of mowione)if(!x.gps&&/^tempo/.test(x.kat))zle('polecenie tempa bez GPS w '+x.t+' s')
  if(K.tenSamTekstNieCzesciejNizMs){const ost=new Map;for(const x of mowione){if(x.kat==='bezpieczenstwo')continue;const p=ost.get(x.tekst);if(p!==undefined&&(x.t-p)*1000<K.tenSamTekstNieCzesciejNizMs)zle('ten sam tekst po '+(x.t-p)+' s: '+x.tekst);ost.set(x.tekst,x.t)}}
  if(K.najdluzszaCiszaMs){let p=0;for(const x of mowione.filter(x=>x.t<S.zdrowieOd)){if((x.t-p)*1000>K.najdluzszaCiszaMs)zle('cisza dłuższa niż dozwolona przed '+x.t+' s');p=x.t}}
  const ms=mowione.reduce((a,x)=>a+x.trwaMs,0)
  if(K.udzialMowyNajwyzej&&ms/(S.sekund*1000)>K.udzialMowyNajwyzej)zle('mowa zajmuje '+Math.round(ms/S.sekund/10)+'% czasu')
  return {id:S.id,kat:S.kat,opis:S.opis,tur:mowione.length,wynik:bledy.length?'FAIL':'OK',bledy:bledy.map(b=>({krok:0,zdanie:'(sesja)',bledy:[b],tresc:''})),
    statystyka:{zdarzen:dziennik.length,komunikatow:mowione.length,sekundMowy:Math.round(ms/1000),wywolanModelu:0,kategorie:mowione.reduce((a,x)=>(a[x.kat]=(a[x.kat]??0)+1,a),{}),cisza:dziennik.filter(x=>x.cisza).reduce((a,x)=>(a[x.cisza]=(a[x.cisza]??0)+1,a),{})},kolejka:dziennik}
}
export async function przebieg(lab=fileURLToPath(new URL('..',import.meta.url))){
  const adres=pathToFileURL(resolve(lab)).href.replace(/\/$/,''),wyniki=[]
  for(const r of ROZMOWY)wyniki.push(await rozmowa(adres,r).catch(e=>({id:r.id,kat:r.kat,opis:r.opis,tur:0,wynik:'FAIL',bledy:[{krok:0,zdanie:'',bledy:['wyjątek świata: '+String(e?.message??e).slice(0,160)],tresc:''}],zapis:[]})))
  for(const S of [SESJA_3H,SESJA_CICHA])wyniki.push(await sesja(adres,S))
  return wyniki
}
export function podsumuj(wyniki){
  const kat={};for(const w of wyniki){const k=kat[w.kat]??={razem:0,ok:0};k.razem++;if(w.wynik==='OK')k.ok++}
  const tury=wyniki.flatMap(w=>w.zapis??[]).filter(z=>z.czlowiek)
  return {zestaw:sumaZestawu(),razem:wyniki.length,ok:wyniki.filter(w=>w.wynik==='OK').length,rozmow:wyniki.filter(w=>w.zapis).length,tur:tury.length,bledneTury:tury.filter(z=>z.bledy.length).length,
    niezmienniki:wyniki.flatMap(w=>w.bledy.flatMap(b=>b.bledy)).filter(b=>b.startsWith('NIEZMIENNIK')).length,kategorie:kat}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [lab,plik,etykieta='przebieg']=process.argv.slice(2),wyniki=await przebieg(lab),p=podsumuj(wyniki)
  if(plik)writeFileSync(plik,JSON.stringify({etykieta,podsumowanie:p,wyniki},null,1)+'\n')
  console.log(etykieta,JSON.stringify(p))
  for(const w of wyniki.filter(w=>w.wynik!=='OK'))console.log(' FAIL',w.id,'|',w.bledy.map(b=>'['+b.krok+'] '+b.bledy.join('; ')).join(' ‖ ').slice(0,300))
}
