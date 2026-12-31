// Od zamiaru do faktów i od faktów do zdania. Fakty powstają wyłącznie z portu danych i portu sportu.
// Model językowy może najwyżej powiedzieć te same fakty innymi słowami, a jego zdanie przechodzi kontrolę liczb (rozmowca.mjs z One).
import {km,czas,naKm,suma,tempoWpisu,biegi,dniSlowem,przelicz,odmiana} from './sport.mjs'
import {opisDnia,przesun,poniedzialek,MIESIACA,W_MIESIACU,W_DZIEN,dzienTygodnia} from './czas.mjs'
import {WSTEPY,PUENTY,POGAWEDKA,NIE_WIEM,wybierz} from './osobowosc.mjs'
import {haslo} from './wiedza.mjs'

const duza=t=>t[0].toUpperCase()+t.slice(1)
const data=d=>{const [r,m,dd]=d.split('-').map(Number);return dd+' '+MIESIACA[m-1]+' '+r}
const wpis=t=>t.rodzaj+', '+km(t.metry)+' w '+czas(t.ruch>0?t.ruch:t.czas)+', tempo '+naKm(tempoWpisu(t))
const jednostka=j=>j.rodzaj+(j.metry?', '+km(j.metry):'')+(j.opis?' ('+j.opis+')':'')
const tenTydzien=dzis=>({od:poniedzialek(dzis),do:przesun(poniedzialek(dzis),6),nazwa:'w tym tygodniu'})
const GRUPA={plan:'plan',trening:'dziennik',suma:'dziennik',tempo:'dziennik',porownanie:'dziennik',rekord:'rekord',start:'start',przelicz:'rachunek'}

// Zwraca {fakty:[zdania], fokus, grupa, brak?, propozycja?, potrzebnyModel?}. Pierwszy fakt jest odpowiedzią, kolejne to szczegóły.
// Okres wcześniejszy tej samej miary: dla pełnego miesiąca kalendarzowego poprzedni miesiąc, a nie „tyle samo dni wstecz”.
function poprzedniOkres(a,dni){
  const [r,m,d]=a.od.split('-').map(Number),koniec=przesun(a.od,-1)
  if(d===1&&przesun(a.do,1).endsWith('-01')&&a.do.slice(0,7)===a.od.slice(0,7)){
    const pm=(m+10)%12
    return {od:koniec.slice(0,8)+'01',do:koniec,nazwa:W_MIESIACU[pm]+(m===1?' '+(r-1):'')}
  }
  return {od:przesun(a.od,-dni),do:koniec,nazwa:dni===7?'tydzień wcześniej':null}
}
export function ulozFakty(zamiar,param,cz){
  const dzis=cz.dzis
  if(zamiar==='plan'){
    if(param.okres){
      const j=cz.plan(param.okres)
      if(!j.length)return {fakty:['W planie '+param.okres.nazwa.replace(/^w /,'na ')+' nie ma treningów.'],fokus:{okres:param.okres},grupa:'plan',brak:true}
      return {fakty:[duza(param.okres.nazwa)+' w planie: '+biegi(j.length).replace('bieg','trening').replace('treningów','treningów')+', razem '+km(j.reduce((s,x)=>s+x.metry,0))+'.',
        ...j.map(x=>duza(opisDnia(x.data,dzis))+': '+jednostka(x)+'.')],fokus:{okres:param.okres},grupa:'plan'}
    }
    const d=param.dzien??dzis,j=cz.plan({od:d,do:d})
    if(j.length)return {fakty:[duza(opisDnia(d,dzis))+' w planie: '+j.map(jednostka).join(' oraz ')+'.'],fokus:{dzien:d},grupa:'plan'}
    const dalej=cz.plan({od:przesun(d,1),do:przesun(d,10)})[0]
    return {fakty:[duza(opisDnia(d,dzis))+' nie masz treningu w planie.',...(dalej?['Najbliższy: '+opisDnia(dalej.data,dzis)+', '+jednostka(dalej)+'.']:[])],fokus:{dzien:d},grupa:'plan',brak:true}
  }
  if(zamiar==='trening'||zamiar==='tempo'&&!param.okres){
    let t
    if(param.dzien){
      t=cz.treningi({od:param.dzien,do:param.dzien})
      if(!t.length)return {fakty:['W dzienniku nie ma treningu z dnia: '+opisDnia(param.dzien,dzis)+'.'],fokus:{dzien:param.dzien},grupa:'dziennik',brak:true}
    }else{
      const o=cz.ostatni()
      if(!o)return {fakty:['W dzienniku nie ma jeszcze żadnego treningu.'],fokus:{},grupa:'dziennik',brak:true}
      t=[o]
    }
    const x=t.at(-1),kiedy=duza(opisDnia(x.data,dzis))
    if(zamiar==='tempo')return {fakty:[kiedy+' średnie tempo: '+naKm(tempoWpisu(x))+' ('+x.rodzaj+', '+km(x.metry)+').'],fokus:{dzien:x.data},grupa:'dziennik'}
    return {fakty:[kiedy+': '+wpis(x)+'.',...(x.czas>x.ruch+30?['Z postojami '+czas(x.czas)+'.']:[])],fokus:{dzien:x.data},grupa:'dziennik'}
  }
  if(zamiar==='suma'||zamiar==='tempo'){
    const o=param.okres??(param.dzien?{od:param.dzien,do:param.dzien,nazwa:opisDnia(param.dzien,dzis)}:tenTydzien(dzis)),s=suma(cz.treningi(o))
    const dane={metry:Math.round(s.metry),biegi:s.ile,sekundy:Math.round(s.czas),od:o.od,do:o.do}
    if(!s.ile)return {fakty:['W dzienniku nie ma biegów '+o.nazwa+'.'],fokus:{okres:o},grupa:'dziennik',brak:true,dane}
    if(zamiar==='tempo')return {fakty:[duza(o.nazwa)+' średnie tempo: '+naKm(s.tempo)+' ('+biegi(s.ile)+', '+km(s.metry)+').'],fokus:{okres:o},grupa:'dziennik'}
    return {fakty:[duza(o.nazwa)+': '+biegi(s.ile)+', '+km(s.metry)+', '+czas(s.czas)+'.','Średnie tempo '+naKm(s.tempo)+'.',
      ...(s.ile>1?['Najdłuższy bieg: '+km(s.najdluzszy.metry)+', '+opisDnia(s.najdluzszy.data,dzis)+'.']:[])],fokus:{okres:o},grupa:'dziennik',dane}
  }
  if(zamiar==='porownanie'){
    const a=param.okres??tenTydzien(dzis),dni=Math.round((Date.parse(a.do)-Date.parse(a.od))/86400000)+1,b=param.okres2??poprzedniOkres(a,dni)
    const sa=suma(cz.treningi(a)),sb=suma(cz.treningi(b)),r=sa.metry-sb.metry
    return {fakty:[duza(a.nazwa)+': '+km(sa.metry)+' ('+biegi(sa.ile)+'), '+(b.nazwa??'okres wcześniej')+': '+km(sb.metry)+' ('+biegi(sb.ile)+').',
      r===0?'Wychodzi tyle samo.':'To o '+km(Math.abs(r))+' '+(r>0?'więcej':'mniej')+'.',
      ...(a.do>=dzis&&a.od<=dzis?['Bieżący okres jeszcze trwa.']:[])],fokus:{okres:a},grupa:'porownanie'}
  }
  if(zamiar==='rekord'){
    const r=cz.rekordy(),jeden=param.metry?r.find(x=>Math.abs(x.metry-param.metry)<=Math.max(100,param.metry*.01)):null
    if(param.metry&&!jeden)return {fakty:['Nie mam zapisanego rekordu na '+km(param.metry)+'.'],fokus:{metry:param.metry},grupa:'rekord',brak:true}
    const z=x=>'Rekord na '+x.dystans+': '+czas(x.czas)+' z dnia '+data(x.data)+'.'
    if(!r.length)return {fakty:['Nie mam jeszcze zapisanych rekordów.'],fokus:{},grupa:'rekord',brak:true}
    return {fakty:jeden?[z(jeden),'To tempo '+naKm(jeden.czas*1000/jeden.metry)+'.']:r.map(z),fokus:jeden?{metry:jeden.metry}:{},grupa:'rekord'}
  }
  if(zamiar==='start'){
    const s=cz.starty().filter(x=>x.data>=dzis).sort((a,b)=>a.data<b.data?-1:1)[0]
    if(!s)return {fakty:['Nie masz zapisanego żadnego startu.'],fokus:{},grupa:'start',brak:true}
    const n=Math.round((Date.parse(s.data)-Date.parse(dzis))/86400000)
    // Pytanie „ile do startu” dostaje liczbę dni w pierwszym zdaniu, bo w krótkim trybie pada tylko ono.
    if(/\bile\b|\bzostal\w*|\bza ile\b/.test(param.kanon??''))return {fakty:[n===0?'Start jest dzisiaj: '+s.nazwa+'.':'Do startu zostało '+dniSlowem(n)+'.','To '+s.nazwa+', '+data(s.data)+'.'],fokus:{},grupa:'start'}
    return {fakty:['Najbliższy start: '+s.nazwa+', '+data(s.data)+'.',n===0?'To dzisiaj.':'Zostało '+dniSlowem(n)+'.'],fokus:{},grupa:'start'}
  }
  if(zamiar==='przelicz'){
    const w=przelicz(param)
    if(!w)return {fakty:['Do przeliczenia potrzebuję dystansu i czasu albo dystansu i tempa.'],fokus:{},grupa:'rachunek',brak:true}
    return {fakty:[w.tempo?km(param.metry)+' w '+czas(param.sekundy)+' to tempo '+naKm(w.tempo)+'.':km(param.metry)+' w tempie '+naKm(param.tempoS)+' to '+czas(w.czas)+'.'],fokus:{},grupa:'rachunek'}
  }
  if(zamiar==='wiedza'){
    const h=haslo(param.kanon??'')
    return h?{fakty:[h],fokus:{},grupa:'wiedza',publiczne:true}:{fakty:[],fokus:{},grupa:'wiedza',potrzebnyModel:true}
  }
  return {fakty:[],fokus:{},grupa:null}
}

// Ubiera fakty w zdanie według stylu. styl: {osobowosc, gadatliwosc, zwrot?}. ostroznie: po sygnale zdrowotnym bez wstępów i point.
export function ubierz(wynik,{styl,sesja,losuj,ostroznie=false,wBiegu=false}){
  const g=wBiegu?0:styl.gadatliwosc,o=ostroznie?0:styl.osobowosc,f=wynik.fakty
  if(!f.length)return ''
  const czesci=[]
  if(g===0)return f[0]
  const uzyte=sesja.uzyte()
  if(o>=1&&g>=2&&!wynik.brak&&losuj()<.45){const w=wybierz(WSTEPY,uzyte,losuj,'w');sesja.oznacz(w.id);czesci.push(w.t)}
  czesci.push(...(g===1?f.slice(0,1):g===2?f.slice(0,3):f))
  const pula=PUENTY[wynik.grupa]?.[o]
  if(pula&&g>=2&&!wynik.brak&&losuj()<(o===2?.75:.4)){const p=wybierz(pula,uzyte,losuj,'p'+wynik.grupa+o);sesja.oznacz(p.id);czesci.push(p.t)}
  return czesci.join(' ')
}
export function pogawedka(zamiar,{styl,sesja,losuj,ostroznie=false}){
  const o=ostroznie?0:styl.osobowosc,pula=POGAWEDKA[zamiar]?.[zamiar==='zart'&&ostroznie?0:o]
  if(!pula)return null
  const w=wybierz(pula,sesja.uzyte(),losuj,zamiar+o)
  sesja.oznacz(w.id)
  return (styl.zwrot&&zamiar==='powitanie'&&o>=1?styl.zwrot+', ':'')+(styl.zwrot&&zamiar==='powitanie'&&o>=1?w.t[0].toLowerCase()+w.t.slice(1):w.t)
}
export const nieWiem=(sesja,losuj)=>{const w=wybierz(NIE_WIEM,sesja.uzyte(),losuj,'nw');sesja.oznacz(w.id);return w.t}
export {GRUPA,W_DZIEN,dzienTygodnia,odmiana}
