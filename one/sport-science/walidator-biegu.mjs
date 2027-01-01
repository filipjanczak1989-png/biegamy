// Kontrola wypowiedzi o biegu. Każda liczba z jednostką musi mieć źródło w faktach, które dostał mówiący, i stać we właściwym zdaniu.
// Czyta cyfry i słowa. Łapie: liczbę bez źródła, złą jednostkę, zły kontekst (pierwsza zamiast drugiej połowy), odwrócony kierunek różnicy, czas ruchu zamiast całkowitego.
// Nie łapie fałszywego zdania bez liczby. To ograniczenie jest opisane w kontrakcie.
import {czytelny} from './jednostki.mjs'
const L='(\\d+(?:[.,]\\d+)?)',n=s=>Number(String(s).replace(',','.')),kropki=s=>/[.,](\d+)$/.exec(s)?.[1].length??0
// [rodzaj, wzór, wartość w jednostce podstawowej, dokładność zapisu]. Kolejność od najdłuższych form.
const WZORY=[
  ['tempo',/(\d{1,2}):(\d{2}) ?(?:min ?)?(?:\/ ?km|na (?:km|kilometr)|min\/km)/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['tempo',/(\d{1,2}) ?min\w* (?:i )?(\d{1,2}) ?(?:s|sek\w*) (?:na (?:km|kilometr)|\/ ?km)/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['tempo',/(\d{1,2}) ?min\w* na (?:km|kilometr)/g,m=>+m[1]*60,()=>.51],
  ['roznica-tempa',new RegExp(L+' ?(?:s|sek\\w*) ?(?:\\/ ?km|na (?:km|kilometr\\w*))','g'),m=>n(m[1]),m=>kropki(m[1])?.051:.51],
  ['czas',/(\d{1,2}) ?(?:h|godz\w*\.?) (?:i )?(\d{1,2}) ?min\w*(?: (?:i )?(\d{1,2}) ?(?:s\b|sek\w*))?/g,m=>+m[1]*3600+ +m[2]*60+ +(m[3]??0),m=>m[3]?.51:30.1],
  ['czas',/(\d{1,2}):(\d{2}):(\d{2})/g,m=>+m[1]*3600+ +m[2]*60+ +m[3],()=>.51],
  ['czas',/(\d{1,3}) ?min\w* (?:i )?(\d{1,2}) ?(?:s\b|sek\w*)/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['czas',/(\d{1,3}):(\d{2})/g,m=>+m[1]*60+ +m[2],()=>.51],
  ['czas',/(\d{1,2}) ?(?:h\b|godz\w*)/g,m=>+m[1]*3600,()=>30.1],['czas',/(\d{1,4}) ?min(?:ut\w*)?\b/g,m=>+m[1]*60,()=>30.1],['czas',/(\d{1,5}) ?(?:s\b|sek\w*)/g,m=>+m[1],()=>.51],
  ['dystans',new RegExp(L+' ?(?:km|kilometr\\w*) (?:i )?(\\d{1,3}) ?m(?:etr\\w*)?\\b','g'),m=>n(m[1])*1000+ +m[2],()=>.51],
  ['predkosc',new RegExp(L+' ?km ?\\/ ?h','g'),m=>n(m[1]),m=>.5*10**-kropki(m[1])+1e-6],
  ['dystans',new RegExp(L+' ?(?:km|kilometr(?:y|ow|a)?)\\b(?! ?\\/)','g'),m=>n(m[1])*1000,m=>500*10**-kropki(m[1])+.01],
  ['tetno',new RegExp(L+' ?(?:ud(?:\\.|erze\\w*)?(?: ?(?:\\/ ?min|na min\\w*))?|bpm)','g'),m=>n(m[1]),m=>.5*10**-kropki(m[1])+1e-6],
  ['kadencja',new RegExp(L+' ?krok\\w*(?: ?\\/ ?min\\w*| na min\\w*)?','g'),m=>n(m[1]),()=>.51],
  ['procent',new RegExp(L+' ?(?:%|proc\\w*)','g'),m=>n(m[1]),m=>.5*10**-kropki(m[1])+1e-6],['moc',new RegExp(L+' ?(?:w\\b|wat\\w*)','g'),m=>n(m[1]),()=>.51],['temp',new RegExp(L+' ?(?:°c|stopni\\w*)','g'),m=>n(m[1]),()=>.51],
  ['krok',new RegExp(L+' ?cm\\b','g'),m=>n(m[1]),()=>.51],['krok-ms',new RegExp(L+' ?ms\\b','g'),m=>n(m[1]),()=>.51],['krok-mm',new RegExp(L+' ?mm\\b','g'),m=>n(m[1]),()=>.051],['dystans',new RegExp(L+' ?m(?:etr\\w*)?\\b','g'),m=>n(m[1]),()=>.51]]
const RODZAJ={'s/km':['tempo','roznica-tempa'],s:['czas'],m:['dystans'],mKrotko:['dystans'],'km/h':['predkosc'],'ud./min':['tetno'],'kroki/min':['kadencja'],'%':['procent'],W:['moc'],'°C':['temp'],cm:['krok'],mm:['krok-mm'],ms:['krok-ms'],'szt.':['liczba']}
// Słowa, które zmieniają znaczenie liczby. Para wyklucza się: liczba z jednej strony nie może stać w zdaniu o drugiej.
const PARY=[[/\bpierwsz\w* polow/,/\bdrug\w* polow/,'tempo-polowa-1','tempo-polowa-2'],[/\bpierwsz\w* cwiart|\bpoczat/,/\bostatni\w* cwiart|\bkoncow/,'tempo-cwiartka-1','tempo-cwiartka-4'],[/\bprzed\b/,/\bpotem\b|\bpozniej\b|\bpo zwoln/,'tempo-przed-zwolnieniem','tempo-po-zwolnieniu'],
  [/\bsredni\w*/,/\bnajwyzsz\w*|\bmaksymaln\w*/,'tetno-srednie','tetno-maks'],[/\bw gore\b|\bpodejs/,/\bw dol\b|\bzejs/,'w-gore','w-dol'],[/\bw tamta strone\b|\btam\b/,/\bpowr/,'tempo-tam','tempo-powrot'],[/\bteraz\b|\bostatnie 28 dni\b/,/\brok temu\b/,'teraz-tempo','rok-temu-tempo'],
  [/\bplan(u|ie|em)?\b/,/\bzrobion|\bwykona|\bprzebieg/,'plan-dystans','dystans'],[/\bz postoj/,/\bbez (nich|postoj)|\bw ruchu/,'tempo-calkowite','tempo'],[/\bruch/,/\bcalkowit|\bod startu/,'ruch','czas'],[/\bnajkrotsz|\bod\b/,/\bnajdluzsz|\bdo\b/,'przerwa-min','przerwa-maks']]
// Okresy historii: liczba z jednego okna nie może stać przy nazwie drugiego.
const OKRESY=[['7',/\b7 dni|\btydzien\b|\btygodniu\b/],['28',/\b28 dni/],['90',/\b90 dni/],['miesiac',/\bten miesiac|\btym miesiacu/],['miesiacTemu',/\bpoprzedni\w* miesia/],['rok',/\bten rok|\btym roku/],['rokTemu',/\bpoprzedni\w* rok/]]
const SZYBCIEJ=/\bszybs?z?\w*|\bszybc\w*|\bwczesniej o|\bkrocej|\bkrotsz/,WOLNIEJ=/\bwolni\w*|\bdluzej|\bdluzsz|\bslabs/,WYZEJ=/\bwyzs\w*|\bwyzej|\bwzros|\burosl|\bwiecej/,NIZEJ=/\bnizs\w*|\bnizej|\bspadl|\bmniej/
export function liczbyZTekstu(tekst){
  let t=czytelny(tekst).replace(/−/g,'-');const w=[],zajete=[]
  for(const [rodzaj,re,f,d] of WZORY)for(const m of t.matchAll(re)){const a=m.index,b=a+m[0].length;if(zajete.some(([x,y])=>a<y&&b>x))continue;zajete.push([a,b]);w.push({rodzaj,wartosc:f(m),tolerancja:d(m),zapis:m[0],od:a,do:b})}
  // Gołe liczby: numery kilometrów i powtórzeń, „6 z 8”. Daty pomijamy.
  t=t.replace(/\b\d{1,2} (?:stycz|lut|mar|kwie|maj|czerw|lip|sierp|wrze|pazdz|list|grud)\w*(?: \d{4})?|\b\d{4}-\d\d-\d\d\b/g,x=>' '.repeat(x.length))
  for(const m of t.matchAll(/(?<![\d:.,])\d{1,4}(?:[.,]\d+)?(?![\d:])/g)){const a=m.index,b=a+m[0].length;if(!zajete.some(([x,y])=>a<y&&b>x))w.push({rodzaj:'liczba',wartosc:n(m[0]),tolerancja:1e-9,zapis:m[0],od:a,do:b})}
  return {t,liczby:w.sort((a,b)=>a.od-b.od)}
}
// Zdanie albo człon, w którym stoi liczba. Przecinek dzieli człony, kropka między cyframi nie.
function czlon(t,a,b){const g=/(?<!\d)[.,;]|[.,;](?!\d)|\ba\b(?= )|\bi\b(?= )|\bzamiast\b/g;let od=0,ko=t.length;for(const m of t.matchAll(g)){if(m.index<a&&m.index+m[0].length<=a)od=m.index+m[0].length;if(m.index>=b){ko=m.index;break}}return t.slice(od,ko)}
const zdanie=(t,a,b)=>{let od=0,ko=t.length;for(const m of t.matchAll(/[.](?=\s|$)/g)){if(m.index<a)od=m.index+1;if(m.index>=b){ko=m.index;break}}return t.slice(od,ko)}
export function sprawdzOdpowiedz(tekst,fakty,{dozwolone=[]}={}){
  // Opis sposobu i powód braku są częścią faktu. Cytat z nich nie jest twierdzeniem o biegu.
  for(const f of fakty)for(const x of [f.metoda,f.powod,f.powod?.replace('nie liczę dryfu: ','')])if(typeof x==='string'&&/\d/.test(x))tekst=String(tekst).split(x).join(' ')
  const {t,liczby}=liczbyZTekstu(tekst),bledy=[],slady=[],jest=fakty.filter(f=>f.wartosc!==null)
  for(const x of liczby){
    const c=czlon(t,x.od,x.do),z=zdanie(t,x.od,x.do),pasuje=f=>Math.abs(Math.abs(f.wartosc)-x.wartosc)<=x.tolerancja+(f.jednostka==='m'&&Math.abs(f.wartosc)>=1000&&x.tolerancja>1?.5:0)
    const jed=f=>(RODZAJ[f.jednostka]??[]).includes(x.rodzaj)||x.rodzaj==='czas'&&f.jednostka==='s/km'&&/\b(tempo?\w*|szybc|wolni)\w*/.test(z),kand=jest.filter(f=>jed(f)&&pasuje(f))
    if(!kand.length){
      if(x.rodzaj==='liczba'&&(dozwolone.includes(x.wartosc)||jest.some(f=>new RegExp('(^|\\D)'+x.zapis.replace('.','\\.')+'(\\D|$)').test(czytelny(f.nazwa)))))continue
      const zla=jest.find(f=>!jed(f)&&pasuje(f)&&x.rodzaj!=='liczba');bledy.push({typ:zla?'zła jednostka':'liczba bez źródła',zapis:x.zapis,...(zla?{blisko:zla.id}:{})});continue
    }
    // Kierunek różnicy: gdy jedyne źródła to różnice, słowo w zdaniu musi zgadzać się ze znakiem.
    const roz=kand.filter(f=>f.kierunek!==undefined),nier=kand.filter(f=>f.kierunek===undefined);let dobre=kand
    const wsk=SZYBCIEJ.test(c)||WOLNIEJ.test(c)||WYZEJ.test(c)||NIZEJ.test(c)?c:z,S=SZYBCIEJ.test(wsk),W=WOLNIEJ.test(wsk),U=WYZEJ.test(wsk),D=NIZEJ.test(wsk)
    const kier=f=>f.kierunek===null?true:['szybciej','krócej'].includes(f.kierunek)?!(W&&!S):['wolniej','dłużej'].includes(f.kierunek)?!(S&&!W):['wyżej','więcej'].includes(f.kierunek)?!(D&&!U):!(U&&!D)
    if(roz.length){dobre=[...nier,...roz.filter(kier)];if(!dobre.length){bledy.push({typ:'odwrócony kierunek',zapis:x.zapis,fakt:roz[0].id});continue}}
    // Kontekst: numer kilometra i powtórzenia, potem pary przeciwnych określeń.
    const nr=c.match(/\b(\d{1,3})[.]? ?kilometr\b|\bkilometr (\d{1,3})\b/)??z.match(/\b(\d{1,3})[.] kilometr/),pw=c.match(/\bpowtorzeni\w* (\d{1,2})\b/)??z.match(/^\W*powtorzenie (\d{1,2})\b/)
    const zKontekstem=dobre.filter(f=>{
      const k=f.id.match(/^tempo-odcinek-(\d+)$/),q=f.id.match(/^powt-(?:tempo|czas|metry|tetno)-(\d+)$/)
      if(k&&nr&&+k[1]!==+(nr[1]??nr[2]))return false
      if(q&&pw&&+q[1]!==+pw[1])return false
      const o=f.id.match(/^okres-(\w+)-/);if(o){const w=OKRESY.filter(([,re])=>re.test(c)),s=w.length?w:OKRESY.filter(([,re])=>re.test(z));if(s.length&&!s.some(([i])=>o[1]===i||o[1]==='28rokTemu'))return false}
      for(const [a,b,ia,ib] of PARY){if(f.id===ia&&b.test(c)&&!a.test(c))return false;if(f.id===ib&&a.test(c)&&!b.test(c))return false}
      return true})
    if(!zKontekstem.length){bledy.push({typ:'liczba w złym kontekście',zapis:x.zapis,fakt:dobre[0].id});continue}
    slady.push({zapis:x.zapis,fakty:zKontekstem.map(f=>f.id)})
  }
  // „Zrobione 7 z 8” to dwie różne liczby. Każda ma swoje miejsce.
  const war=i=>jest.find(f=>f.id===i)?.wartosc,zz=t.match(/\bzrobion\w*:? (\d+) z (\d+)/);if(zz&&war('plan-zrobione')!==undefined&&(+zz[1]!==war('plan-zrobione')||war('plan-powtorzen')!==undefined&&+zz[2]!==war('plan-powtorzen')))bledy.push({typ:'liczba w złym kontekście',zapis:zz[0],fakt:'plan-zrobione'})
  return {zgodne:!bledy.length,bledy,slady}
}
