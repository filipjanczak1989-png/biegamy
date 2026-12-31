// Wszystkie wyniki jednej osoby, które One liczy z dziennika, zebrane w jedną płaską listę: klucz → wartość. Same silniki One, bez własnych wzorów.
// Dwie takie listy, przed poprawką i po niej, mówią dokładnie, co poprawka zmieniła. Ich różnicę czyta wyjasnienie-zmiany.mjs.
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {podsumujImporty,rekordy,akcje,trendy,odznaki,doTrenera,doOdznak,doAkcji,SCIEZKA} from './dziesiec-lat-one.mjs'
import {ranking} from '../zasady-wysilku.mjs'
const z=n=>import(pathToFileURL(join(SCIEZKA,n)).href),[silnik,wspolne,{sprzetZPrzebiegiem},{celTygodnia},{procent=null}]=await Promise.all(['forma.mjs','heritage/postep.mjs','sprzet.mjs','cele.mjs','wykonanie.mjs'].map(z))
export const RODZINY=Object.freeze({
  dziennik:'wpis i sumy w dzienniku',okresy:'tydzień, miesiąc i rok u trenera',trend:'trend i bloki tygodni',cel:'cel tygodnia',rekord:'rekordy',prognoza:'prognozy czasów',forma:'forma i obciążenie',profil:'profil i sygnały',warunek:'warunki odznak',gablota:'gablota (zdobyte odznaki)',
  akcja:'trwająca akcja',kamien:'wspólne kamienie milowe',archiwum:'zakończona akcja',miejsce:'miejsca w klasyfikacji',pojedynek:'pojedynki',plan:'wykonanie planu',sprzet:'przebieg butów'})
// ctx: {teraz, dzis, ksiega, okno, zamkniete:{metry}, kamienie, celM, rywale:[{id,metry}], pojedynek:{start,koniec}, plan:{klucz,metry}, buty, cel}
export function wynikiOsoby(wszystkie,jazdy,c){
  const l=wszystkie.filter(w=>w.aktywny&&w.utc<=c.teraz),t=l.map(doTrenera),w=new Map(),d=(k,v)=>{if(v!==null&&v!==undefined)w.set(k,typeof v==='object'?JSON.stringify(v):v)},grupy=(n)=>{const m=new Map();for(const x of l){const k=n(x);(m.get(k)??m.set(k,[]).get(k)).push(x)}return m}
  for(const x of l){d('dziennik|wpis '+x.dostawca+'/'+x.id+'|metry',x.metry);d('dziennik|wpis '+x.dostawca+'/'+x.id+'|sekundy',x.czas)}
  for(const [nazwa,f] of [['dzień',x=>x.dzien],['tydzień od',x=>odznaki.poniedzialek(x.dzien)],['miesiąc',x=>x.dzien.slice(0,7)],['rok',x=>x.dzien.slice(0,4)]])for(const [k,g] of grupy(f)){const p=podsumujImporty(g);for(const [n,v] of [['metry',p.metry],['sekundy',p.czas],['treningi',p.liczba],['tempo',p.tempo===null?null:Math.round(p.tempo)]])d('dziennik|'+nazwa+' '+k+'|'+n,v)}
  const tyg=trendy.okresy({wpisy:t,dzis:c.dzis,skala:'tydzien'});for(const [s,o] of [['tydzien',tyg],['miesiac',trendy.okresy({wpisy:t,dzis:c.dzis,skala:'miesiac'})],['rok',trendy.okresy({wpisy:t,dzis:c.dzis,skala:'rok',ile:10})]])for(const x of o){d('okresy|'+s+' '+x.od+'|metry',x.bieg.metry);d('okresy|'+s+' '+x.od+'|sekundy',x.bieg.czas);d('okresy|'+s+' '+x.od+'|punkty',x.obciazenie.punkty);d('okresy|'+s+' '+x.od+'|tempo spokojnych',x.tempoSpokojne?.tempo)}
  d('trend|tygodnie',trendy.podsumowanie(tyg));const ten=tyg.at(-1);if(c.cel)d('cel|tydzień '+ten.od,celTygodnia({cel:c.cel,metry:l.filter(x=>x.dzien>=ten.od&&x.dzien<=ten.do).map(x=>x.metry)}))
  const wyn=l.filter(x=>x.metry>0).map(x=>({metry:x.metry,setne:x.czas*100,dzien:x.dzien,zrodlo:'trening'}));for(const x of rekordy.zestaw(wyn,c.dzis))for(const n of ['zyciowy','rok','sezon']){const r=x.klasy.trening?.[n];if(r)d('rekord|'+x.nazwa+' '+n,[r.setne/100,r.dzien])}
  for(const p of silnik.prognozy(rekordy.skrot(wyn).kandydaci,c.dzis))if(p.od)d('prognoza|'+p.dystans,[p.od,p.do])
  const f=silnik.forma(c.formaOd?t.filter(x=>x.dzien>=c.formaOd):t,[],c.dzis);d('forma|dziś',f.dzis??f.stan);d('profil|12 tygodni',silnik.profil(t,c.dzis));d('profil|sygnały',silnik.sygnaly({wpisy:t,forma:f,dzis:c.dzis}).map(x=>x.rodzaj))
  const spel=odznaki.osiagniecia(doOdznak(l,jazdy),{teraz:c.teraz});for(const x of spel)d('warunek|'+x.id,'spełniony')
  const ksiega=odznaki.dopisz(c.ksiega??[],spel,{zapisano:c.teraz}).ksiega;for(const x of ksiega)d('gablota|'+x.id,'w gablocie')
  const ak=doAkcji(l);if(c.okno){const r=akcje.rozlicz(c.okno,ak,c.teraz);d('akcja|'+c.okno.start+'|metry',r.metry);for(const k of akcje.kamienie(c.celM,(c.resztaM??0)+r.metry,c.kamienie??[]))d('kamien|'+k,'osiągnięty')
    if(c.rywale)for(const x of ranking([{id:'ja',metry:r.metry},...c.rywale]))d('miejsce|'+(x.id==='ja'?'Twoje':'osoby '+x.id),x.miejsce)}
  if(c.zamkniete)d('archiwum|ogłoszony wynik',akcje.rozlicz(c.zamkniete.okno,ak,c.teraz).metry===null?c.zamkniete.metry:'PRZELICZONY')
  if(c.pojedynek){const zm=ak.map((x,i)=>({...x,sekundy:l[i].czas}));for(const n of ['km','count','pace_5k'])d('pojedynek|'+n,wspolne.wynik(n,zm,c.pojedynek.start,c.pojedynek.koniec,c.teraz))}
  // Starsze One nie eksportuje procentu planu. Wtedy tej jednej rodziny nie ma w liście, zamiast własnego wzoru.
  if(c.plan&&procent){const x=l.find(x=>x.dostawca+'/'+x.id===c.plan.klucz);d('plan|jednostka',x?procent(x.metry,c.plan.metry):'brak wykonania')}
  if(c.buty){const s=sprzetZPrzebiegiem([c.buty],t)[0];d('sprzet|'+c.buty.nazwa,s.razem)}
  return w
}
export function roznice(a,b){const l=[];for(const k of new Set([...a.keys(),...b.keys()]))if(a.get(k)!==b.get(k))l.push({klucz:k,rodzina:k.split('|')[0],bylo:a.get(k)??null,jest:b.get(k)??null});return l}
