// Adapter danych Cloud II (Science of Running): Wiesław rozumie pytanie, wybiera potrzebne gotowe dane i opowiada o nich po ludzku.
// Niczego tu nie liczymy: żadnych średnich, różnic ani ocen formy. Każda liczba w zdaniu pochodzi wprost z faktu albo ekranu Cloud II,
// a zdanie przechodzi kontrolę „żadnej liczby spoza danych”. Obsługiwane kształty (tylko odczyt):
//   biegamy-prezentacja-v1  one/mapy/kontrakty.mjs       plansze z faktami {miara,wartosc,jednostka,zrodlo,kompletnosc}
//   biegamy-pokaz-v1        one/sports-story/prezentacje  ekrany {id,tytul,liczby}, komentarz Wiesława do 280 znaków na ekran
//   momenty                 one/sports-story/momenty      {momenty:[{id,tytul,opis,od,do}],brak:[]} do komentarza Replay
import {plaski as plaskiOne} from '../../one/czeslaw/lokalne.mjs'
export const KONTRAKT_ADAPTERA='wieslaw-adapter-cloud2-v1',OBSLUGIWANE=Object.freeze({prezentacja:'biegamy-prezentacja-v1',pokaz:'biegamy-pokaz-v1'}),MAKS_KOMENTARZ=280
const czysty=t=>plaskiOne(String(t)).replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim()
const s2=n=>String(n).padStart(2,'0'),zegar=s=>{s=Math.round(s);return s>=3600?Math.floor(s/3600)+':'+s2(Math.floor(s%3600/60))+':'+s2(s%60):Math.floor(s/60)+':'+s2(s%60)}
// Pytanie → które gotowe dane poprosić u Cloud II. Wiesław prosi o najmniejszy zestaw, który wystarcza do odpowiedzi.
export const POTRZEBY=Object.freeze([
  ['replay',/\breplay\w*|\bodtworz\w* (?:mi )?(?:ten |ostatni )?bieg|\bpokaz\w* (?:mi )?(?:ten |ostatni )?bieg na mapie|\bprzelec\w* tras\w*/,{dane:['animacja','momenty'],rodzaj:null}],
  ['interwaly',/\binterwal\w*|\bpowtorzen\w*|\bodcink\w* szybk\w*/,{dane:['prezentacja'],plansze:['interwaly','tempo']}],
  ['tetno',/\btetn\w*|\bpuls\w*|\bstref\w*/,{dane:['prezentacja'],plansze:['tetno','wiarygodnosc']}],
  ['teren',/\bpodbieg\w*|\bprzewyzszen\w*|\bgor\w*|\bzbieg\w*|\bwysokosc\w*/,{dane:['prezentacja'],plansze:['teren','tempo']}],
  ['tydzien',/\b(?:moj|ten|ostatni) tydzien\b|\bpodsumowani\w* tygodnia\b/,{dane:['pokaz'],rodzaj:'tydzien'}],
  ['miesiac',/\b30 dni\b|\bmiesiac\w*/,{dane:['pokaz'],rodzaj:'dni30'}],
  ['zawody',/\bprzygotowani\w* do (?:zawodow|startu)|\bjak ida przygotowania\b/,{dane:['pokaz'],rodzaj:'zawody'}],
  ['forma',/\bform\w*\b|\bpostep\w*|\bczy (?:sie )?poprawi\w*/,{dane:['pokaz'],rodzaj:'forma'}],
  ['sezon',/\bsezon\w*|\bcaly rok\b|\brok w liczbach\b/,{dane:['pokaz'],rodzaj:'sezon'}],
  ['bieg',/\b(?:ostatni|dzisiejszy|wczorajszy|ten) (?:bieg|trening)\b|\bjak (?:mi )?poszlo\b|\banaliz\w* biegu\b|\bomow\w* (?:mi )?(?:ten |ostatni )?(?:bieg|trening)/,{dane:['prezentacja'],plansze:['podsumowanie','tempo','wiarygodnosc']}]])
export function potrzebneDane(pytanie){
  const p=czysty(pytanie),t=POTRZEBY.find(([,wz])=>wz.test(p))
  return t?Object.freeze({kontrakt:KONTRAKT_ADAPTERA,temat:t[0],...t[2]}):null
}
const NAZWY={dystans:'dystans',czasRuchu:'czas w ruchu',czasCalkowity:'czas całkowity',tempoSrednie:'średnie tempo',tempoCalkowite:'tempo z postojami',tempoSkorygowane:'tempo po korekcie na teren',tetnoSrednie:'średnie tętno',tetnoMaks:'najwyższe tętno',podejscia:'podejścia',zejscia:'zejścia',wysokoscMin:'najniższy punkt',wysokoscMaks:'najwyższy punkt',polozenie:'ślad GPS'}
// Wartość faktu słowami One. Jednostki bierzemy z faktu; nieznana jednostka zostaje dosłownie, bez zgadywania.
export function wartosc(f){
  const w=f.wartosc,j=f.jednostka
  if(w===null||w===undefined)return null
  if(j==='m'&&/dystans/.test(f.miara??''))return (Math.round(w/10)/100).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
  if(j==='s')return zegar(w)
  if(j==='s/km')return zegar(w)+'/km'
  if(j==='bpm'||j==='ud/min')return Math.round(w)+' uderzeń na minutę'
  if(j==='m')return Math.round(w)+' m'
  if(j==='%')return Math.round(w)+'%'
  return String(typeof w==='number'?Math.round(w*10)/10:w).replace('.',',')+(j?' '+j:'')
}
// Kompletność: Cloud II podaje ją przy każdym fakcie. Niepełny pomiar zawsze jest nazwany, nigdy przemilczany.
const zastrzezenie=f=>{const k=f.kompletnosc;if(!k)return '';const u=typeof k==='number'?k:typeof k?.udzial==='number'?k.udzial:null;if(u!==null&&u<1)return ' (z '+Math.round(u*100)+'% biegu)';return k?.stan&&!['pelna','pełna','policzone','ok'].includes(k.stan)?' ('+(k.powod??k.stan)+')':''}
const fakt=f=>(NAZWY[f.miara]??f.miara)+' '+wartosc(f)+zastrzezenie(f)
const przytnij=t=>t.length<=MAKS_KOMENTARZ?t:t.slice(0,t.lastIndexOf(' ',MAKS_KOMENTARZ-1))+'…'
export function sprawdz(p,rodzaj){return p?.wersja===OBSLUGIWANE[rodzaj]?[]:['nieobsługiwana wersja: '+(p?.wersja??'brak')+', oczekiwana '+OBSLUGIWANE[rodzaj]]}

// Komentarz do jednej planszy analizy biegu. Zwraca null, gdy plansza nie ma nic do powiedzenia.
function oPlanszy(pl){
  const f=(pl.fakty??[]).filter(x=>x.wartosc!==null&&x.wartosc!==undefined)
  if(pl.id==='podsumowanie'&&f.length)return 'W skrócie: '+f.map(fakt).join(', ')+'.'
  if(pl.id==='tempo'){
    const km=(pl.kilometry??[]).filter(k=>!k.niepelny&&k.tempo),naj=km.length>=2?km.reduce((a,b)=>b.tempo<a.tempo?b:a):null,wol=km.length>=2?km.reduce((a,b)=>b.tempo>a.tempo?b:a):null
    return [f.length?wielka(f.map(fakt).join(', '))+'.':null,naj?'Najszybszy był kilometr '+naj.nr+' ('+zegar(naj.tempo)+'/km), najwolniejszy kilometr '+wol.nr+' ('+zegar(wol.tempo)+'/km).':null].filter(Boolean).join(' ')||null
  }
  if(pl.id==='tetno')return f.length?wielka(f.map(fakt).join(', '))+'.'+(pl.strefy?.length?' Rozkład stref widać na wykresie obok.':' Stref nie omawiam, bo nie zostały policzone.'):null
  if(pl.id==='teren')return f.length?'Teren: '+f.map(fakt).join(', ')+'.':null
  if(pl.id==='najlepsze'&&pl.odcinki?.length)return 'Najlepsze odcinki: '+pl.odcinki.slice(0,3).map(o=>(o.metry>=1000?(o.metry/1000).toLocaleString('pl-PL')+' km':o.metry+' m')+' w '+zegar(o.czas)).join(', ')+'.'
  if(pl.id==='interwaly'&&pl.powtorzenia?.length){const p=pl.powtorzenia,naj=p.reduce((a,b)=>b.tempo<a.tempo?b:a),wol=p.reduce((a,b)=>b.tempo>a.tempo?b:a);return 'Powtórzeń: '+p.length+'. Najszybsze numer '+naj.nr+' ('+zegar(naj.tempo)+'/km), najwolniejsze numer '+wol.nr+' ('+zegar(wol.tempo)+'/km).'}
  if(pl.id==='wiarygodnosc'){const l=pl.luki?.length??0,po=pl.postoje?.length??0;return l||po?'Uwaga do pomiaru: '+[l?'luk w śladzie GPS: '+l:null,po?'postojów: '+po:null].filter(Boolean).join(', ')+'. W tych miejscach liczby są mniej pewne.':'Pomiar bez luk i postojów, liczbom z tego biegu można ufać.'}
  return null
}
const wielka=t=>t?t[0].toUpperCase()+t.slice(1):t
// Komentarze Wiesława do prezentacji jednego biegu: {idPlanszy: zdanie do 280 znaków}. Plansze, których Cloud II nie zbudował, są nazwane w „braki”.
export function komentarzePlansz(p){
  const b=sprawdz(p,'prezentacja');if(b.length)return {komentarze:{},braki:b}
  const komentarze={}
  for(const pl of p.plansze){const k=oPlanszy(pl);if(k)komentarze[pl.id]=przytnij(k)}
  return {komentarze,braki:(p.brakuje??[]).map(x=>'brak danych do planszy „'+x+'”')}
}
// Komentarze do pokazu (tydzień, 30 dni, zawody, forma, sezon): Wiesław czyta liczby z ekranu i mówi je zdaniem. Wynik pasuje do zbuduj(rodzaj,dane,{komentarze}).
export function komentarzePokazu(pk){
  const b=sprawdz(pk,'pokaz');if(b.length)return {komentarze:{},braki:b}
  const komentarze={}
  for(const e of pk.ekrany??[]){const l=(e.liczby??[]).filter(x=>x&&x.wartosc!==null&&x.wartosc!==undefined&&x.wartosc!=='');if(l.length)komentarze[e.id]=przytnij(e.tytul+': '+l.map(x=>(x.etykieta??x.nazwa??'').toLowerCase()+' '+x.wartosc+(x.jednostka?' '+x.jednostka:'')).join(', ')+'.')}
  return {komentarze,braki:pk.stan==='gotowa'?[]:[pk.powod??'za mało danych na pokaz']}
}
// Narracja prezentacji na głos: wstęp, po jednym zdaniu na planszę, zakończenie z brakami. Krótkie frazy, żadnych ocen.
export function narracja(p,{nazwa=p?.nazwa}={}){
  const {komentarze,braki}=komentarzePlansz(p),ids=Object.keys(komentarze)
  if(!ids.length)return {frazy:['Do tego biegu nie mam jeszcze gotowej analizy.'],braki}
  return {frazy:[(nazwa?nazwa+'. ':'')+'Przejdźmy przez ten bieg po kolei.',...ids.map(i=>komentarze[i]),braki.length?'Czego nie pokażę: '+braki.map(x=>x.replace('brak danych do planszy ','')).join(', ')+'.':'To wszystko, co widać w danych.'],braki}
}
// Komentarz do Replay: zdanie na moment, w kolejności czasu biegu i z odstępem, żeby głos nie gonił animacji.
export function komentarzReplay({momenty=[],brak=[]}={},{odstep=20}={}){
  const w=[];let ost=-Infinity
  for(const m of [...momenty].sort((a,b)=>a.od-b.od)){if(m.od-ost<odstep)continue;w.push({t:m.od,do:m.do,id:m.id,tekst:przytnij(m.tytul+': '+m.opis+'.'),ostrzezenie:Boolean(m.ostrzezenie)});ost=m.od}
  return {kwestie:w,pominiete:momenty.length-w.length,zastrzezenia:[...brak]}
}
// Odpowiedź na pytanie o bieg z gotowej prezentacji. Bez danych Wiesław mówi, czego potrzebuje, zamiast zgadywać.
export function odpowiedz(pytanie,{prezentacja=null}={}){
  const po=potrzebneDane(pytanie)
  if(!po)return null
  if(!po.dane.includes('prezentacja'))return {tresc:null,potrzeby:po}
  if(!prezentacja)return {tresc:'Do tego potrzebuję analizy biegu, a jeszcze jej nie mam. Gdy trening się zsynchronizuje, omówię go.',potrzeby:po}
  const {komentarze,braki}=komentarzePlansz(prezentacja),z=po.plansze.map(i=>komentarze[i]).filter(Boolean),brakujace=po.plansze.filter(i=>!komentarze[i])
  const NAZWA_PLANSZY={tetno:'tętna',teren:'wysokości',interwaly:'interwałów',tempo:'tempa',podsumowanie:'podstawowych liczb'}
  if(!komentarze[po.plansze[0]])return {tresc:'W danych tego biegu nie ma '+(NAZWA_PLANSZY[po.plansze[0]]??po.plansze[0])+', więc nie będę zgadywać.'+(z.length?' Mogę powiedzieć tyle: '+z.join(' '):''),potrzeby:po,braki}
  return {tresc:z.length?z.join(' ')+(brakujace.length&&brakujace.some(i=>(prezentacja.brakuje??[]).includes(i))?' Reszty nie omówię, bo w pliku nie było tych danych.':''):'W danych tego biegu nie ma tego, o co pytasz'+(braki.length?' ('+braki[0]+')':'')+'. Nie będę zgadywać.',potrzeby:po,braki}
}
// Kontrola: każda liczba w zdaniu musi występować w danych Cloud II (po sprowadzeniu do cyfr). Zwraca listę liczb, których w danych nie ma.
export function liczbySpozaDanych(tekst,dane){
  const zrodlo=new Set(JSON.stringify(dane).match(/\d+/g)??[]),dozw=new Set
  const dodaj=n=>{dozw.add(String(n))}
  for(const x of zrodlo){dodaj(+x)}
  const pary=t=>{for(const m of t.matchAll(/(\d+):(\d\d)(?::(\d\d))?/g)){const s=m[3]!==undefined?+m[1]*3600+ +m[2]*60+ +m[3]:+m[1]*60+ +m[2];if(![...JSON.stringify(dane).matchAll(/-?\d+(?:\.\d+)?/g)].some(x=>Math.round(+x[0])===s))return false}return true}
  const bezCzasow=tekst.replace(/\d+:\d\d(?::\d\d)?/g,' ').replace(/(\d+),(\d+) km/g,(c,a,b)=>{const m=Math.round(parseFloat(a+'.'+b)*1000);return [...JSON.stringify(dane).matchAll(/-?\d+(?:\.\d+)?/g)].some(x=>Math.abs(+x[0]-m)<=10)?' ':c}).replace(/(\d+)%/g,(c,a)=>[...JSON.stringify(dane).matchAll(/0\.\d+/g)].some(x=>Math.round(+x[0]*100)===+a)?' ':c)
  const zle=(bezCzasow.match(/\d+/g)??[]).filter(n=>!dozw.has(String(+n))&&![...JSON.stringify(dane).matchAll(/-?\d+(?:\.\d+)?/g)].some(x=>Math.round(+x[0])===+n))
  return pary(tekst)?zle:[...zle,'czas']
}
