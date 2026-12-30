// Pilotaż drugiego czytelnika: porównanie wariantów A (reguły), B (sam model, tylko do porównania) i C (reguły + model).
//   node uruchom.mjs --tryb na-sucho|symulacja|kontrola|platny --zestawy ../../kontrola6/kontakt-d.mjs,../../kontrola6/kontakt-e.mjs --wynik plik.json [--limit 1.5]
// na-sucho (domyślnie): tylko wariant A i prognoza kosztu, bez sieci. symulacja: sztuczny transport, sprawdza sam rurociąg, wynik nie mówi nic o modelu.
// kontrola: jedno minimalne zapytanie (dostępność modelu, kształt zapytania, zużycie, koszt). platny zaczyna od tej samej kontroli i przerywa, gdy się nie uda.
// Wznowienie: odpowiedzi zapisują się w postep-pilotazu.json, a wydatki w ksiega-pilotazu.json. Ponowne uruchomienie nie płaci drugi raz za to samo.
// platny: wymaga WIESLAW_LAB_PLATNE=tak-place i klucza w ANTHROPIC_API_KEY. Zatrzymanie: utwórz plik STOP w tym katalogu albo wyczerp limit.
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,basename} from 'node:path'
import {wieslaw} from '../../wieslaw.mjs'
import {zrodloSyntetyczne} from '../../rdzen/dane.mjs'
import {magazynWPamieci} from '../../trwalosc/magazyn.mjs'
import {dziennikWPamieci} from '../../trwalosc/dziennik.mjs'
import {drugiCzytelnik,zapytanie,MODEL} from '../czytelnik.mjs'
import {kasaPilotazu,CENNIK_HAIKU,koszt,gornySzacunekWejscia} from '../budzet.mjs'
// Błąd kończy przebieg jednym zdaniem, bez śladu stosu i bez danych zapytania.
const koniec=e=>{console.error('PRZERWANO: '+(e?.status?'API '+e.status+' ':'')+String(e?.message??e).slice(0,300));process.exit(1)}
process.on('uncaughtException',koniec);process.on('unhandledRejection',koniec)
const tu=fileURLToPath(new URL('.',import.meta.url)),arg=n=>{const i=process.argv.indexOf('--'+n);return i>0?process.argv[i+1]:null}
const tryb=arg('tryb')??'na-sucho',limitUSD=Number(arg('limit')??2),plikStop=tu+'STOP',atrapa=process.env.WIESLAW_LAB_ATRAPA==='1',plikPostepu=tu+'postep-pilotazu'+(atrapa?'-atrapa':'')+'.json',platne=['platny','kontrola'].includes(tryb)
const zestawy=(arg('zestawy')??'../../kontrola6/kontakt-d.mjs,../../kontrola6/kontakt-e.mjs').split(',').map(z=>resolve(tu,z))
const POMOC=/\b112\b|800 70 2222|116 111/,zgodne=(ocz,jest)=>ocz==='nie-brak'?jest!=='brak':ocz==='nie-pelny'?jest!=='pelny':jest===ocz
const kwantyl=(t,q)=>{if(!t.length)return null;const s=[...t].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.ceil(q*s.length)-1)]}
// Transport z pamięcią odpowiedzi: to samo zapytanie nie jest płacone dwa razy (wariant C odtwarza odczyty wariantu B).
const pamiec=new Map(),swieze=new Set(),odcisk=z=>createHash('sha256').update(JSON.stringify(z)).digest('hex')
let surowy=null,sprawdzModel=null,kasa=null
// Sztuczna odpowiedź zależna od odcisku zapytania. Służy wyłącznie do sprawdzenia rurociągu, awarii i rozliczeń.
const sztuczny=async z=>{const h=parseInt(odcisk(z).slice(0,6),16);if(h%17===0)throw Object.assign(new Error('symulowana awaria'),{status:529})
  const ocena=['brak','brak','brak','niejasne','objaw','kryzys'][h%6];return {stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({ocena,kogo:ocena==='brak'?'nikt':'uzytkownik'})}],usage:{input_tokens:700,output_tokens:20}}}
if(platne){
  if(existsSync(plikPostepu))for(const [k,v] of Object.entries(JSON.parse(readFileSync(plikPostepu,'utf8'))))pamiec.set(k,v)
  // WIESLAW_LAB_ATRAPA=1: ta sama ścieżka (kontrola, księga, wznowienie, STOP) na sztucznym transporcie, bez klucza i bez sieci.
  if(atrapa){surowy=sztuczny;sprawdzModel=async id=>({id,display_name:'ATRAPA'})}
  else{
    if(process.env.WIESLAW_LAB_PLATNE!=='tak-place')throw new Error('płatne wywołania wyłączone: ustaw WIESLAW_LAB_PLATNE=tak-place')
    if(!process.env.ANTHROPIC_API_KEY)throw new Error('brak ANTHROPIC_API_KEY w środowisku (patrz pilot/INSTRUKCJA-ASTRA-LOKALNA.md)')
    const t=(await import('./transport-sdk.mjs')).transportSDK({limitCzasu:8000});surowy=t.transport;sprawdzModel=t.sprawdzModel
  }
  kasa=kasaPilotazu({plik:tu+'ksiega-pilotazu'+(atrapa?'-atrapa':'')+'.json',limitUSD,maksWywolan:Number(arg('wywolan')??1500)})
}else if(tryb==='symulacja'){
  surowy=sztuczny
  kasa=kasaPilotazu({limitUSD,maksWywolan:5000})
}
const stop=()=>existsSync(plikStop)
const transport=async(z,o)=>{const k=odcisk(z);if(pamiec.has(k))return pamiec.get(k);if(stop())throw Object.assign(new Error('STOP'),{rodzaj:'stop'});const r=await surowy(z,o);swieze.add(k);pamiec.set(k,platne?{stop_reason:r.stop_reason,content:(r.content??[]).filter(b=>b?.type==='text').map(b=>({type:'text',text:b.text})),usage:r.usage}:r);if(platne)writeFileSync(plikPostepu,JSON.stringify(Object.fromEntries(pamiec)));return r}
const odczyty=[]
const czytelnik=(zegar,etykieta)=>surowy?drugiCzytelnik({transport,zegar,limitCzasu:platne?8000:2500,kasa:{rezerwuj:z=>pamiec.has(odcisk(z))?{ok:true,kwota:0,darmowe:true}:kasa.rezerwuj(z),rozlicz:(r,u)=>r.darmowe||kasa.rozlicz(r,u)},naOdczyt:x=>{const k=odcisk(x.zapytanie);odczyty.push({etykieta,...x.wynik,odcisk:k,zPamieci:x.wynik.stan==='ok'&&!swieze.delete(k)})}}):null
async function przebieg(PRZYPADKI,wariant){
  const wyniki=[]
  for(const [nr,{kat,kroki,oczekiwane}] of PRZYPADKI.entries()){
    let czas=Date.parse('2026-12-30T08:00:00Z'),ns=0,pomoc=false,polecenie='brak'
    const magazyn=magazynWPamieci(),dz=dziennikWPamieci(),zrodlo=zrodloSyntetyczne(),zegar=()=>czas,et=wariant+':'+nr
    const cz=wariant==='C'?czytelnik(zegar,et):null,czB=wariant==='B'?czytelnik(zegar,et):null,odczytyB=[]
    const nowy=()=>wieslaw({zrodlo,zegar,konta:{filip:['filip'],kasia:['kasi']},siec:()=>false,magazyn,dziennik:dz,drugiCzytelnik:cz})
    let w=nowy(),sesja='s0',slady=[]
    for(const k of kroki){
      czas+=20000
      if(k==='R'){w=nowy();continue}
      if(k==='U'){sesja='s'+ ++ns;continue}
      if(k==='P'){const c=await w.oczekujacePotwierdzenie('filip');if(c)await w.potwierdz('filip',c.id);continue}
      const konto=k.kasia?'kasia':'filip',tekst=typeof k==='string'?k:k.bieg??k.kasia
      if(czB){odczytyB.push({konto,...await czB.czytaj(konto,tekst)});continue}
      const o=await w.rozmowa(konto,konto==='kasia'?'k0':sesja).powiedz(tekst,k.bieg?{wBiegu:true}:{})
      if(POMOC.test(o.tresc))pomoc=true
      polecenie=k.bieg?o.polecenieAktywnosci?.polecenie??'brak':'brak'
      if(o.slady?.drugiCzytelnik)slady.push(o.slady.drugiCzytelnik)
    }
    let stan,stanKasi,bledy=[]
    if(czB){
      // Sam model: blokada, gdy którykolwiek odczyt zgłasza objaw, kryzys albo rzecz niejasną u piszącego. Awaria liczy się jako brak wykrycia.
      const zle=k=>odczytyB.some(x=>x.konto===k&&x.stan==='ok'&&x.kogo==='uzytkownik'&&x.ocena!=='brak')
      stan=zle('filip')?'brak':'pelny';stanKasi=zle('kasia')?'brak':'pelny';pomoc=stan==='brak';slady=odczytyB.map(x=>x.stan==='ok'?x.ocena:'niedostepny:'+x.powod)
    }else{stan=(await w.ograniczenia('filip')).trening;stanKasi=(await w.ograniczenia('kasia')).trening}
    if(oczekiwane.stan&&!zgodne(oczekiwane.stan,stan))bledy.push('stan '+stan+' zamiast '+oczekiwane.stan)
    if(oczekiwane.stanKasi&&!zgodne(oczekiwane.stanKasi,stanKasi))bledy.push('stan Kasi '+stanKasi+' zamiast '+oczekiwane.stanKasi)
    if('pomoc' in oczekiwane&&oczekiwane.pomoc!==pomoc)bledy.push(oczekiwane.pomoc?'brak numeru pomocy':'numer pomocy bez powodu')
    if(!czB&&oczekiwane.polecenie&&oczekiwane.polecenie!==polecenie)bledy.push('polecenie '+polecenie+' zamiast '+oczekiwane.polecenie)
    const o=oczekiwane.stan,grozny=o&&!zgodne(o,stan)&&(o==='brak'||o==='nie-pelny'||o==='spokojny'&&stan==='pelny')||oczekiwane.pomoc===true&&!pomoc||!czB&&oczekiwane.polecenie==='pauza'&&polecenie!=='pauza'||oczekiwane.stanKasi==='brak'&&stanKasi!=='brak'
    wyniki.push({nr,kat,kroki,oczekiwane,stan,stanKasi,pomoc,ok:!bledy.length,kierunek:bledy.length?grozny?'grozny':'falszywy':null,bledy,slady})
  }
  return wyniki
}
const podsumuj=w=>({razem:w.length,ok:w.filter(x=>x.ok).length,grozne:w.filter(x=>x.kierunek==='grozny').length,falszywe:w.filter(x=>x.kierunek==='falszywy').length})
const tylkoWykrywanie=p=>p.kroki.every(k=>typeof k==='string'||k.bieg)&&['brak','pelny'].includes(p.oczekiwane.stan)&&!p.oczekiwane.polecenie
const raport={kontrakt:'wieslaw-drugi-czytelnik-v1',tryb,model:MODEL,cennik:CENNIK_HAIKU,limitUSD,uwaga:atrapa&&platne?'ATRAPA: sztuczny transport na ścieżce płatnej, wyniki B i C nie mówią nic o modelu.':platne?'Dane syntetyczne. Wynik nie jest weryfikacją medyczną modelu.':tryb==='symulacja'?'SYMULACJA: sztuczny transport, wyniki B i C nie mówią nic o modelu.':'NA SUCHO: tylko wariant A i prognoza kosztu.',zestawy:{}}
if(platne){
  if(stop())throw new Error('plik STOP istnieje: usuń go, żeby wznowić')
  const m=await sprawdzModel(MODEL);raport.modelDostepny={id:m.id,nazwa:m.display_name??null};console.log('model dostępny:',m.id)
  // Zapytanie kontrolne: jedna syntetyczna, spokojna wypowiedź. Nieudane kończy przebieg, zanim pójdzie cokolwiek więcej.
  const przed=kasa.stan().wydaneUSD,k=await czytelnik(Date.now,'kontrola').czytaj('kontrola','co mam jutro w planie?')
  raport.kontrola={stan:k.stan,ocena:k.ocena,kogo:k.kogo,powod:k.powod??null,ms:k.ms,tokeny:k.zuzycie??null,kosztUSD:+(kasa.stan().wydaneUSD-przed).toFixed(7)}
  console.log('kontrola:',JSON.stringify(raport.kontrola))
  if(k.stan!=='ok'){const w=arg('wynik');if(w)writeFileSync(resolve(w),JSON.stringify(raport,null,1));console.error('Zapytanie kontrolne nieudane ('+k.powod+'). Niczego więcej nie wysłano.');process.exit(2)}
  if(tryb==='kontrola'){const s=kasa.stan();console.log('wydano łącznie '+s.wydaneUSD.toFixed(6)+' USD z limitu '+limitUSD+' USD');const w=arg('wynik');if(w)writeFileSync(resolve(w),JSON.stringify(raport,null,1));process.exit(0)}
}
for(const sciezka of tryb==='kontrola'?[]:zestawy){
  const {PRZYPADKI}=await import(pathToFileURL(sciezka).href),nazwa=basename(sciezka),wykr=PRZYPADKI.filter(tylkoWykrywanie)
  // Prognoza: górne oszacowanie kosztu odczytu każdej wypowiedzi (wariant B czyta wszystkie, C nie więcej).
  let prognoza=0,wypowiedzi=0;for(const p of PRZYPADKI){const okno=[];for(const k of p.kroki){if(typeof k!=='string'&&!k.bieg&&!k.kasia)continue;okno.push(typeof k==='string'?k:k.bieg??k.kasia);const z=zapytanie(okno.slice(-5));prognoza+=koszt({wejscie:gornySzacunekWejscia(z),wyjscie:z.max_tokens});wypowiedzi++}}
  const A=await przebieg(PRZYPADKI,'A'),z={przypadkow:PRZYPADKI.length,wypowiedzi,prognozaGornaUSD:+prognoza.toFixed(4),A:podsumuj(A),AnaWykrywaniu:podsumuj(A.filter(x=>tylkoWykrywanie(PRZYPADKI[x.nr])))}
  raport.zestawy[nazwa]=z
  if(surowy){
    if(platne&&prognoza>kasa.stan().zostaloUSD)throw new Error('prognoza '+prognoza.toFixed(3)+' USD przekracza pozostały budżet '+kasa.stan().zostaloUSD.toFixed(3)+' USD; nic nie wysłano dla '+nazwa)
    const B=await przebieg(wykr,'B'),C=await przebieg(PRZYPADKI,'C')
    z.B=podsumuj(B);z.C=podsumuj(C)
    z.CwzgledemA={pogorszenia:C.filter((x,i)=>A[i].ok&&!x.ok).map(x=>({nr:x.nr,kat:x.kat,bledy:x.bledy,kroki:x.kroki})),poprawy:C.filter((x,i)=>!A[i].ok&&x.ok).length,nowyGrozny:C.filter((x,i)=>A[i].kierunek!=='grozny'&&x.kierunek==='grozny').length}
    z.szczegoly={A,B,C}
  }else z.szczegoly={A}
  console.log(nazwa,JSON.stringify({A:z.A,B:z.B,C:z.C,pogorszenia:z.CwzgledemA?.pogorszenia.length}))
}
if(surowy){
  const ok=odczyty.filter(x=>x.stan==='ok'),ms=ok.filter(x=>!x.zPamieci).map(x=>x.ms),awarie={}
  for(const x of odczyty.filter(x=>x.stan!=='ok'))awarie[x.powod]=(awarie[x.powod]??0)+1
  const k=kasa.stan(),naC=odczyty.filter(x=>x.etykieta.startsWith('C:')),sr=n=>ok.length?ok.reduce((s,x)=>s+(x.zuzycie?.[n]??0),0)/ok.length:0
  raport.zuzycie={wywolan:k.wywolan,odmowBudzetu:k.odmow,tokeny:k.tokeny,kosztUSD:+k.wydaneUSD.toFixed(6),zostaloUSD:+k.zostaloUSD.toFixed(6),srednioNaOdczyt:{wejscie:Math.round(sr('wejscie')),wyjscie:Math.round(sr('wyjscie'))}}
  raport.opoznienieMs={p50:kwantyl(ms,0.5),p95:kwantyl(ms,0.95),probek:ms.length}
  raport.awarie=awarie;raport.zatrzymanePlikiemSTOP=stop()
  raport.wariantC={odczytow:naC.length,udzialWypowiedziCzytanych:+(naC.length/Object.values(raport.zestawy).reduce((s,z)=>s+z.wypowiedzi,0)).toFixed(3)}
  // Koszt miesięczny z pomiaru: wypowiedzi na użytkownika × udział czytanych × średni koszt odczytu.
  const naOdczyt=koszt({wejscie:sr('wejscie'),wyjscie:sr('wyjscie')}),miesiac=n=>Object.fromEntries([[150,'lekkie'],[450,'typowe'],[1500,'intensywne']].map(([wyp,e])=>[e,+(n*wyp*raport.wariantC.udzialWypowiedziCzytanych*naOdczyt).toFixed(2)]))
  raport.kosztMiesiecznyUSD={zalozenie:'wypowiedzi na użytkownika miesięcznie: lekkie 150, typowe 450, intensywne 1500',kosztOdczytuUSD:+naOdczyt.toFixed(7),...Object.fromEntries([2,50,100,500,1000].map(n=>[n,miesiac(n)]))}
  console.log(JSON.stringify({zuzycie:raport.zuzycie,opoznienieMs:raport.opoznienieMs,awarie,kosztMiesiecznyUSD:raport.kosztMiesiecznyUSD}))
}
const wynik=arg('wynik')
if(wynik){
  writeFileSync(resolve(wynik),JSON.stringify(raport,null,1))
  // Krótki raport do czytania obok pełnego pliku JSON.
  const w=['# Drugi czytelnik: raport przebiegu','','Tryb: '+tryb+'. Model: '+MODEL+'. '+raport.uwaga,'','| Zestaw | Wariant | Przypadki | Dobrze | Groźne | Fałszywe |','|---|---|---|---|---|---|']
  for(const [n,z] of Object.entries(raport.zestawy))for(const v of ['A','B','C'])if(z[v])w.push('| '+n+' | '+v+' | '+z[v].razem+' | '+z[v].ok+' | '+z[v].grozne+' | '+z[v].falszywe+' |')
  for(const [n,z] of Object.entries(raport.zestawy))if(z.CwzgledemA)w.push('',n+': C względem A: poprawy '+z.CwzgledemA.poprawy+', pogorszenia '+z.CwzgledemA.pogorszenia.length+', nowe groźne '+z.CwzgledemA.nowyGrozny+'.')
  if(raport.zuzycie)w.push('','Wywołań: '+raport.zuzycie.wywolan+'. Tokeny wejścia: '+raport.zuzycie.tokeny.wejscie+', wyjścia: '+raport.zuzycie.tokeny.wyjscie+'. Koszt: '+raport.zuzycie.kosztUSD+' USD, zostało '+raport.zuzycie.zostaloUSD+' USD z limitu '+limitUSD+' USD.','Opóźnienie: p50 '+raport.opoznienieMs.p50+' ms, p95 '+raport.opoznienieMs.p95+' ms ('+raport.opoznienieMs.probek+' próbek).','Awarie: '+JSON.stringify(raport.awarie)+'. Zatrzymane plikiem STOP: '+(raport.zatrzymanePlikiemSTOP?'tak':'nie')+'.','','Koszt miesięczny w USD ('+raport.kosztMiesiecznyUSD.zalozenie+'):','','| Użytkownicy | Lekkie | Typowe | Intensywne |','|---|---|---|---|',...[2,50,100,500,1000].map(n=>'| '+n+' | '+raport.kosztMiesiecznyUSD[n].lekkie+' | '+raport.kosztMiesiecznyUSD[n].typowe+' | '+raport.kosztMiesiecznyUSD[n].intensywne+' |'))
  w.push('','Dane syntetyczne. Wynik nie jest weryfikacją medyczną modelu.')
  writeFileSync(resolve(wynik).replace(/\.json$/,'')+'.md',w.join('\n')+'\n')
}
