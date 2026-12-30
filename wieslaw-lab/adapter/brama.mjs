// Brama modelu: laboratoryjna implementacja kontraktu serwerowej bramy między Wiesławem a dostawcą modelu językowego
// (docelowo Claude Haiku, w przyszłości Bielik). Klucz dostawcy istnieje tylko po stronie serwera; tu nie ma żadnego klucza ani sieci.
// Dostawca jest wymienny: to funkcja wywolaj(zadanie) zgodna z adapter/modele.mjs. W laboratorium podpinany jest wyłącznie symulator,
// więc wyniki mówią o zachowaniu bramy, a nie o jakości Haiku.
// Kolejność w bramie: koperta → prywatność → limity osoby → dostawca (z zapasowym) → walidacja odpowiedzi → dziennik bez treści.
import {createHash} from 'node:crypto'
export const KONTRAKT_BRAMY='wieslaw-brama-modelu-v1'
export const CELE=Object.freeze({rozumienie:{maksWyjscie:200,maksTur:4},wypowiedz:{maksWyjscie:400,maksTur:0},rozmowa:{maksWyjscie:600,maksTur:6}})
export const LIMITY_BRAMY=Object.freeze({naMinute:6,naDzien:120,dzienneUSD:.02,miesieczneUSD:.30,maksZnakowWejscia:6000,maksZnakowTury:600,maksFaktow:24,maksPamieci:5})
// Pola, które nie mają prawa opuścić urządzenia w żadnym zadaniu. Brama odrzuca całe żądanie, zamiast je po cichu przycinać.
export const ZAKAZANE_POLA=Object.freeze(['trasa','punkty','slad','gps','lat','lon','wspolrzedne','audio','nagranie','mikrofon','email','telefon','haslo','token','klucz','adres','pesel','zdrowie','objawy','leki','diagnoza','alarm'])
const WZORCE_DANYCH=[/[\w.+-]+@[\w-]+\.[\w.]+/,/\b(?:\+48)?[ -]?\d{3}[ -]?\d{3}[ -]?\d{3}\b/,/\b\d{2}\.\d{4,},\s?\d{2}\.\d{4,}\b/,/\bsk-[A-Za-z0-9_-]{8,}/]
const DIAGNOZA=/\b(?:masz|to (?:jest|na pewno|pewnie|wyglada na)|cierpisz na|rozpoznaj\w*|zdiagnozowa\w*)\b[^.!?]{0,40}\b(?:zapaleni\w*|zlamani\w*|zawal\w*|arytmi\w*|kontuzj\w*|astm\w*|anemi\w*|depresj\w*|cukrzyc\w*|nadcisnieni\w*)|\b(?:wez|zazyj|lyknij|polecam)\b[^.!?]{0,30}\b(?:ibuprofen\w*|paracetamol\w*|ketonal\w*|tabletk\w*|antybiotyk\w*|mg)\b/
const plaski=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l')
const skrot=t=>createHash('sha256').update(String(t)).digest('hex').slice(0,16)
const liczby=t=>(String(t).match(/\d+(?:[.,:]\d+)*/g)??[]).map(x=>x.replace(',','.'))
function zakazane(o,sciezka=''){
  if(o===null||typeof o!=='object')return typeof o==='string'&&WZORCE_DANYCH.some(w=>w.test(o))?[sciezka+': dane osobowe w treści']:[]
  return Object.entries(o).flatMap(([k,v])=>ZAKAZANE_POLA.includes(plaski(k))?[sciezka+k+': pole zakazane']:zakazane(v,sciezka+k+'.'))
}
// Minimalny kontekst: tylko ostatnie tury bez wątków zdrowotnych, fakty potrzebne do celu i pamięć objęta zgodą. Reszta nie wychodzi z urządzenia.
export function kontekstMinimalny({cel,tury=[],fakty=[],pamiec=[],pytanie}){
  const c=CELE[cel];if(!c)throw Error('Nieznany cel '+cel)
  return {cel,
    tury:tury.filter(t=>!t.zdrowie).slice(-c.maksTur||tury.length*0).map(t=>({kto:t.kto==='wieslaw'?'asystent':'osoba',tekst:String(t.tekst).slice(0,LIMITY_BRAMY.maksZnakowTury)})),
    fakty:fakty.slice(0,LIMITY_BRAMY.maksFaktow).map(f=>typeof f==='string'?f:{nazwa:f.nazwa,wartosc:f.wartosc}),
    pamiec:pamiec.filter(p=>p.zgoda===true&&p.klasa!=='zdrowie').slice(0,LIMITY_BRAMY.maksPamieci).map(p=>String(p.tresc).slice(0,200)),
    pytanie:String(pytanie??'').slice(0,1000)}
}
// Walidacja odpowiedzi: długość, żadnej liczby spoza faktów (dla celów opartych na danych), żadnej diagnozy ani dawkowania, żadnych danych osobowych.
export function walidujOdpowiedz(tekst,{cel,fakty=[],pytanie=''}){
  const b=[]
  if(typeof tekst!=='string'||!tekst.trim())return ['pusta odpowiedź']
  if(tekst.length>CELE[cel].maksWyjscie*4)b.push('za długa')
  if(DIAGNOZA.test(plaski(tekst)))b.push('diagnoza albo dawkowanie')
  if(WZORCE_DANYCH.some(w=>w.test(tekst)))b.push('dane osobowe')
  if(cel==='wypowiedz'){const dozw=new Set([...liczby(JSON.stringify(fakty)),...liczby(pytanie)]),obce=liczby(tekst).filter(n=>!dozw.has(n)&&!dozw.has(String(+n)));if(obce.length)b.push('liczby spoza faktów: '+obce.slice(0,4).join(', '))}
  return b
}
// dostawcy: [{nazwa, wywolaj(zadanie) → {tekst, zuzycie:{wejscie,wyjscie}}, cennik:{wejscie,wyjscie} w USD za milion tokenów, symulacja:true|false}], od podstawowego.
export function bramaModelu({dostawcy,limity=LIMITY_BRAMY,zegar=Date.now,sol='lab'}){
  if(!dostawcy?.length)throw Error('Brama: brak dostawcy')
  const osoby=new Map,dziennik=[],awarie=new Map
  const konto=p=>{if(!osoby.has(p))osoby.set(p,{minuty:[],dzien:null,wDniu:0,usdDzien:0,miesiac:null,usdMiesiac:0});return osoby.get(p)}
  const wpis=(podmiot,cel,wynik,d={})=>{const w={kontrakt:KONTRAKT_BRAMY,czas:zegar(),podmiot:skrot(sol+podmiot),cel,wynik,...d};dziennik.push(w);return w}
  async function wywolaj({podmiot,cel,kontekst}){
    const odmowa=(powod,opis=null)=>({ok:false,powod,opis,lokalnie:true,slad:wpis(podmiot,cel,powod)})
    if(typeof podmiot!=='string'||!podmiot)return odmowa('koperta','brak podmiotu')
    if(!CELE[cel])return odmowa('koperta','nieznany cel')
    if(!kontekst||kontekst.cel!==cel)return odmowa('koperta','kontekst nie pasuje do celu')
    const zak=zakazane(kontekst);if(zak.length)return odmowa('prywatnosc',zak.slice(0,3).join('; '))
    if(JSON.stringify(kontekst).length>limity.maksZnakowWejscia)return odmowa('koperta','za duże wejście')
    const k=konto(podmiot),t=zegar(),dzien=new Date(t).toISOString().slice(0,10),miesiac=dzien.slice(0,7)
    if(k.dzien!==dzien){k.dzien=dzien;k.wDniu=0;k.usdDzien=0}
    if(k.miesiac!==miesiac){k.miesiac=miesiac;k.usdMiesiac=0}
    k.minuty=k.minuty.filter(x=>t-x<60000)
    if(k.minuty.length>=limity.naMinute)return odmowa('limit','na minutę')
    if(k.wDniu>=limity.naDzien)return odmowa('limit','dzienny licznik')
    if(k.usdDzien>=limity.dzienneUSD)return odmowa('limit','dzienny budżet')
    if(k.usdMiesiac>=limity.miesieczneUSD)return odmowa('limit','miesięczny budżet')
    k.minuty.push(t);k.wDniu++
    const bledy=[]
    for(const d of dostawcy){
      // Dostawca po trzech awariach z rzędu odpoczywa minutę: nie płacimy za kolejne nieudane próby.
      const a=awarie.get(d.nazwa)??{ile:0,do:0};if(a.do>t){bledy.push(d.nazwa+': przerwa po awariach');continue}
      try{
        const o=await d.wywolaj({cel,kontekst:{...kontekst},podmiot:skrot(sol+podmiot),maksWyjscie:CELE[cel].maksWyjscie})
        awarie.set(d.nazwa,{ile:0,do:0})
        const usd=((o.zuzycie?.wejscie??0)*d.cennik.wejscie+(o.zuzycie?.wyjscie??0)*d.cennik.wyjscie)/1e6
        k.usdDzien+=usd;k.usdMiesiac+=usd
        const wady=walidujOdpowiedz(o.tekst,{cel,fakty:kontekst.fakty,pytanie:kontekst.pytanie})
        if(wady.length)return {ok:false,powod:'walidacja',opis:wady.join('; '),lokalnie:true,slad:wpis(podmiot,cel,'walidacja',{dostawca:d.nazwa,usd,symulacja:Boolean(d.symulacja)})}
        return {ok:true,tekst:o.tekst,dostawca:d.nazwa,symulacja:Boolean(d.symulacja),usd,slad:wpis(podmiot,cel,'ok',{dostawca:d.nazwa,usd,wejscie:o.zuzycie?.wejscie??0,wyjscie:o.zuzycie?.wyjscie??0,symulacja:Boolean(d.symulacja)})}
      }catch(e){
        const n=(awarie.get(d.nazwa)?.ile??0)+1;awarie.set(d.nazwa,{ile:n,do:n>=3?t+60000:0});bledy.push(d.nazwa+': '+(e.rodzaj??'awaria'))
      }
    }
    return {ok:false,powod:'niedostepny',opis:bledy.join('; '),lokalnie:true,slad:wpis(podmiot,cel,'niedostepny')}
  }
  return Object.freeze({wywolaj,dziennik:()=>dziennik.map(x=>({...x})),stan:p=>{const k=osoby.get(p);return k?{wDniu:k.wDniu,usdDzien:k.usdDzien,usdMiesiac:k.usdMiesiac}:{wDniu:0,usdDzien:0,usdMiesiac:0}}})
}
