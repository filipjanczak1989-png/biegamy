// Co z analizy jednego biegu może dostać model, na trzech poziomach. Bez zgody modelu nic nie wychodzi, a rozmowa działa na miejscu.
// Nigdy nie wychodzą: współrzędne, próbki, plik, trasa, numer biegu i cały dziennik. Zgody są te same co w pakiet.mjs; nowych nie ma.
import {odpowiedzBiegu} from './odpowiedzi-biegu.mjs'
// Szacunek jak w pakiet.mjs: polski tekst to około 2,2 znaku na token. Powtórzony tu, żeby ekran nie wczytywał całego silnika sezonu.
const rozmiar=x=>{const znaki=(typeof x==='string'?x:JSON.stringify(x)).length;return {znaki,tokeny:Math.round(znaki/2.2)}}
export const KONTRAKT_PAKIETU_BIEGU='biegamy-pakiet-biegu-v1'
const PODSTAWA=['dystans','czas','ruch','tempo'],DODATKI={szybki:0,standardowy:10,poglebiony:60}
// Standardowy poziom: liczby, po które sięga większość pytań. Kolejność jest ważnością.
const WAZNE=['tempo-calkowite','postoje','glowna-tempo','glowna-metry','roznica-glowna','strata-1','strata-1-od','strata-1-do','strata-wobec','tempo-polowa-1','tempo-polowa-2','roznica-polowy','zwolnienie-nr','tempo-przed-zwolnieniem','tempo-po-zwolnieniu','powtorzenia-ile','powt-tempo','powt-rozrzut','roznica-powt','przerwa','plan-dystans','plan-procent','plan-zrobione','plan-powtorzen','plan-w-tempie','tetno-srednie','tetno-maks','w-gore','kadencja','roznica-podobne','podobne-ile']
const NIGDY=/\b(lat|lon|probki|slad|wspolrzedne)\b/
export function pakietBiegu({raport:r,plan=null,historia=null},{poziom='szybki',zgody={},pytanie=null,watek=null}={}){
  if(zgody.model!==true)return {pakiet:null,powod:'brak zgody na model'}
  if(zgody.sport!==true)return {pakiet:null,powod:'brak zgody na przekazanie danych sportowych'}
  const wolno=f=>f.wartosc!==null&&(f.zgoda!=='zdrowie'||zgody.zdrowie===true)&&(f.kategoria!=='porownanie'||zgody.historia!==false)
  const wszystkie=[...r.fakty,...(plan?.fakty??[]),...(historia?.fakty??[])].filter(wolno),q=pytanie?odpowiedzBiegu({raport:r,plan,historia,pytanie,watek,zgody:{zdrowie:zgody.zdrowie===true}}):null,zQ=(q?.fakty??[]).filter(wolno)
  const po=new Map;for(const f of [...PODSTAWA.map(i=>wszystkie.find(x=>x.id===i)),...zQ,...WAZNE.slice(0,poziom==='szybki'?0:99).map(i=>wszystkie.find(x=>x.id===i)),...(poziom==='poglebiony'?wszystkie:[])])if(f&&!po.has(f.id))po.set(f.id,f)
  const limit=PODSTAWA.length+zQ.length+DODATKI[poziom],l=[...po.values()].slice(0,limit)
  const pakiet={k:KONTRAKT_PAKIETU_BIEGU,w:r.bieg.wersja,d:r.bieg.dzien,c:r.charakter.zdanie,l:l.map(f=>[f.id,f.nazwa,f.zapis,...(f.jakosc==='dobra'?[]:[f.jakosc])]),
    ...(q?.czesci.length?{o:q.czesci.map(x=>[x.rodzaj,x.tekst])}:{}),...(r.jakosc.dystans==='do wyjaśnienia'?{z:['dystans czeka na potwierdzenie osoby']}:{}),...(poziom==='szybki'?{}:{b:r.braki.filter(b=>zgody.zdrowie===true||!/tetn|stref|dryf/.test(b.id)).slice(0,6).map(b=>[b.nazwa,b.powod.slice(0,90)])})}
  // Kontrola niezależna od budowy: gdyby ktoś dołożył pole ze śladem, pakiet nie wyjdzie.
  const s=JSON.stringify(pakiet);if(NIGDY.test(s.replace(/ślad/g,''))||/\b\d{1,2}\.\d{5,}/.test(s))throw Error('Pakiet zawiera dane, których model nie dostaje.')
  return {pakiet,fakty:l,powod:null,rozmiar:rozmiar(s),temat:q?.temat??null}
}
export const INSTRUKCJA_BIEGU='Mówisz o jednym biegu. Liczby bierzesz wyłącznie z pola l, w tym samym zapisie, przy tej samej nazwie. Nie liczysz, nie przeliczasz i nie zaokrąglasz. Pole o to gotowa odpowiedź: część hipoteza zostaje przypuszczeniem, część brak zostaje brakiem. Nie mówisz o przyczynach, których tu nie ma, ani o zdrowiu.'
