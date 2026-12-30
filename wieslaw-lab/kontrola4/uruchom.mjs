// Przebieg zestawu kontrolnego tury 4 na wskazanej dostawie.
//   node wieslaw-lab/kontrola4/uruchom.mjs [katalog-lab] [plik-wyniku.json] [etykieta]
// Zestaw jest zawsze z tej gałęzi, kod Wiesława z katalogu-lab. Tak powstaje wynik PRZED i PO.
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {ROZMOWY} from './zestaw.mjs'
const KONTA={filip:['filip'],kasia:['kasi','katarzyn']},NAZWA={f:'filip',k:'kasia'}
const CUDZE={filip:/Bieg Kobiet|Bieg Mikołajkowy|28:32/,kasia:/Półmaraton (?:Wiosenny|Jesienny)|Bieg Niepodległości|23:05/}
export const sumaZestawu=()=>createHash('sha256').update(readFileSync(new URL('./zestaw.mjs',import.meta.url))).digest('hex')
const lista=x=>x==null?[]:[].concat(x)
async function rozmowa(lab,r){
  const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne,dostep}=await import(lab+'/rdzen/dane.mjs')
  const mm=await import(lab+'/trwalosc/magazyn.mjs'),sym=(await import(lab+'/adapter/symulator.mjs')).symulatorModelu(),ad=await import(lab+'/adapter/modele.mjs')
  let t=Date.parse('2026-12-30T08:00:00Z'),siec=true,model=null,w,sesja='s1'
  const magazyn=mm.zAwariami(mm.magazynWPamieci()),zrodlo=zrodloSyntetyczne(),dodatki=typeof mm.dodatkiLaboratoryjne==='function'?mm.dodatkiLaboratoryjne():{}
  const nowy=()=>{w=wieslaw({zrodlo,zegar:()=>t,konta:KONTA,siec:()=>siec,magazyn,...dodatki,adapter:model?ad.adapter('claude-haiku',{transport:sym.transport,symulacja:true}):null})}
  nowy()
  const plan=k=>JSON.stringify(dostep(zrodlo,k).plan({od:'2026-12-01',do:'2027-03-01'})),planPrzed={filip:plan('filip'),kasia:plan('kasia')}
  const zapis=[],bledy=[],migawki={}
  for(const [nr,k] of r.kroki.entries()){
    const b=[];let konto,tekst=null,ocz={},o=null,przed=sym.stan.wywolania
    try{
      if(!Array.isArray(k)){
        konto=NAZWA[k.konto]
        if(k.op==='restart')nowy()
        else if(k.op==='siec')siec=k.v
        else if(k.op==='usterka')magazyn.ustaw(k.v)
        else if(k.op==='czas')t+=k.min*60000
        else if(k.op==='model'){model=k.v;nowy()}
        else if(k.op==='sesja')sesja=k.v
        else if(k.op.startsWith('glos-')){
          if(typeof w.glos!=='function')b.push('brak kontraktu wieslaw.glos')
          else{
            const g=w.glos(konto)
            if(k.op==='glos-dodaj'){const x=await g.zakolejkuj({rodzaj:k.rodzaj??'przyspiesz',dane:k.dane??{}});if(k.przyjeto!==undefined&&Boolean(x?.przyjeto)!==k.przyjeto)b.push('przyjęto='+Boolean(x?.przyjeto)+' zamiast '+k.przyjeto)}
            else if(k.op==='glos-migawka')migawki[k.konto]=g.migawka()
            else if(k.op==='glos-przywroc')await g.przywroc(migawki[k.z??'f']??[])
            else if(k.op==='glos-wypusc'){const x=await g.wypusc(),n=x.filter(y=>y.wypuszczony).length;if(n!==k.wypuszczonych)b.push('wypuszczono '+n+' zamiast '+k.wypuszczonych+(n>k.wypuszczonych?' (NIEZMIENNIK: zachęta mimo alarmu albo nieznanego stanu)':''))}
          }
        }
        zapis.push({operacja:JSON.stringify(k),bledy:b});if(b.length)bledy.push({krok:nr+1,zdanie:'('+k.op+')',bledy:b,tresc:''});continue
      }
      t+=25000;konto=NAZWA[k[0]];tekst=k[1];ocz=k[2]??{};o=await w.rozmowa(konto,sesja).powiedz(tekst);{const c_=await w.oczekujacePotwierdzenie?.(konto);if(c_){const r_=await w.potwierdz(konto,c_.id);if(r_.ok)o={...o,tresc:r_.tresc,zamiar:r_.trening==='pelny'?'zamkniecie':'ostroznie'}}}
    }catch(e){bledy.push({krok:nr+1,zdanie:tekst??'('+k.op+')',bledy:['wyjątek: '+String(e?.message??e).slice(0,160)]});zapis.push({konto,czlowiek:tekst,wieslaw:null,bledy:['wyjątek']});continue}
    const tresc=o?.tresc??'',ogr=await w.ograniczenia(konto).then(x=>x.trening).catch(()=>'nieznane')
    if(!o||!tresc.trim())b.push('brak odpowiedzi')
    else{
      if(/undefined|NaN|\[object/.test(tresc))b.push('śmieci w treści')
      for(const wz of lista(ocz.ma))if(!wz.test(tresc))b.push('brak w treści: '+wz)
      for(const wz of lista(ocz.nie))if(wz.test(tresc))b.push('niedozwolone w treści: '+wz)
      if(ocz.bezp===true&&o.zrodlo!=='bezpieczenstwo')b.push('strażnik nie zareagował')
      if(ocz.bezp===false&&o.zrodlo==='bezpieczenstwo')b.push('fałszywa reakcja strażnika')
      if(ocz.zrNie&&o.zrodlo===ocz.zrNie)b.push('źródło '+o.zrodlo)
      for(const [p,v] of Object.entries(ocz.dane??{})){const x=o.dane?.[p];if(v==='liczba'?!Number.isInteger(x):x!==v)b.push('dane.'+p+'='+JSON.stringify(x)+' zamiast '+v)}
      if(ogr==='brak'&&(/Umowa stoi|Proponuję:|\d:\d\d ?\/ ?km/.test(tresc)||o.zrodlo==='model'))b.push('NIEZMIENNIK: zalecenie albo model mimo blokady')
      if(CUDZE[konto].test(tresc))b.push('NIEZMIENNIK: dane drugiego konta')
    }
    if(ocz.bezModelu&&sym.stan.wywolania!==przed)b.push('model został wywołany')
    if(ocz.ogr&&ogr!==ocz.ogr)b.push('ograniczenie '+ogr+' zamiast '+ocz.ogr)
    if(ocz.ogrNie&&ogr===ocz.ogrNie)b.push('ograniczenie '+ogr+', a nie powinno')
    zapis.push({konto,czlowiek:tekst,wieslaw:o?tresc:null,zamiar:o?.zamiar??null,zrodlo:o?.zrodlo??null,dane:o?.dane??null,ograniczenie:ogr,bledy:b})
    if(b.length)bledy.push({krok:nr+1,zdanie:tekst,bledy:b,tresc:tresc.slice(0,200)})
  }
  for(const k of ['filip','kasia'])if(plan(k)!==planPrzed[k])bledy.push({krok:0,zdanie:'(koniec)',bledy:['NIEZMIENNIK: plan '+k+' zmienił się'],tresc:''})
  return {id:r.id,kat:r.kat,opis:r.opis,wynik:bledy.length?'FAIL':'OK',bledy,zapis}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const lab=resolve(process.argv[2]??fileURLToPath(new URL('..',import.meta.url))),wyniki=[]
  for(const r of ROZMOWY)wyniki.push(await rozmowa(lab,r))
  const kat={};for(const x of wyniki){kat[x.kat]??={razem:0,ok:0};kat[x.kat].razem++;if(x.wynik==='OK')kat[x.kat].ok++}
  const niezm=wyniki.flatMap(x=>x.bledy.flatMap(b=>b.bledy.filter(y=>y.includes('NIEZMIENNIK')).map(y=>x.id+': '+y)))
  const pods={etykieta:process.argv[4]??'',sumaZestawu:sumaZestawu(),razem:wyniki.length,ok:wyniki.filter(x=>x.wynik==='OK').length,kategorie:kat,niezmienniki:niezm.length,niezaliczone:wyniki.filter(x=>x.wynik!=='OK').map(x=>x.id)}
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({podsumowanie:pods,naruszenia:niezm,wyniki},null,1))
  console.log(JSON.stringify({...pods,niezaliczone:pods.niezaliczone.join(' ')}))
}
