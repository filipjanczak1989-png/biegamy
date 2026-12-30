// Interfejsy przyszłych funkcji: analiza treningu głosem, podsumowania tygodnia i miesiąca, krótkie prezentacje, współpraca z mapami
// i statystykami, narracja BiegaMy Replay. Wspólny kształt: scenariusz, czyli lista segmentów {rodzaj, tekst, mowa, zrodlo, t?}.
// Liczby wchodzą wyłącznie z danych podanych przez porty zespołu. Tu nie ma silnika sportowego: jest wybór faktów i ich kolejność.
import {km,czas,naKm,suma,tempoWpisu,biegi} from '../rdzen/sport.mjs'
import {opisDnia} from '../rdzen/czas.mjs'
import {doMowy} from '../rdzen/mowa.mjs'
import {liczby} from '../../one/czeslaw/rozmowca.mjs'

export const KONTRAKT_NARRACJI=1
export const RODZAJE_SEGMENTOW=Object.freeze(['wstep','fakt','porownanie','miejsce','wniosek','zakonczenie'])
const seg=(rodzaj,tekst,zrodlo='dane',t=undefined)=>({rodzaj,tekst,mowa:doMowy(tekst),zrodlo,...(t===undefined?{}:{t})})
const scenariusz=(rodzaj,segmenty,zrodla)=>({kontrakt:KONTRAKT_NARRACJI,rodzaj,segmenty,zrodla})

// Każda liczba w segmencie musi pochodzić z podanych faktów. Pusta lista znaczy, że scenariusz wolno wypowiedzieć.
export function sprawdzScenariusz(s,fakty){
  const b=[],dozwolone=new Set(fakty.flatMap(f=>[...liczby(f)]))
  if(s?.kontrakt!==KONTRAKT_NARRACJI||!Array.isArray(s.segmenty)||!s.segmenty.length)return ['kształt']
  s.segmenty.forEach((x,i)=>{
    if(!RODZAJE_SEGMENTOW.includes(x.rodzaj)||typeof x.tekst!=='string'||!x.tekst||typeof x.mowa!=='string')b.push('segment '+i)
    else if(x.zrodlo==='styl'&&/\d/.test(x.tekst))b.push('liczba w segmencie stylu '+i)
    else for(const l of liczby(x.tekst))if(!dozwolone.has(l))b.push('obca liczba '+l+' w segmencie '+i)
  })
  return b
}

// Port map (Klaudiusz Cloud II): {opisTrasy(idTreningu) → {nazwa, miejsca:[{metr, nazwa}]} | null}. Trasa nie opuszcza urządzenia bez zgody, więc port może oddać null.
// Port statystyk: {seria(nazwa, okres) → [{etykieta, wartosc, jednostka}]}.
export const sprawdzPortMap=p=>typeof p?.opisTrasy==='function'?[]:['brak opisTrasy']
export const sprawdzPortStatystyk=p=>typeof p?.seria==='function'?[]:['brak seria']

// 1. Analiza jednego treningu głosem. odcinki: [{nr, metry, czas}] z kontraktu sportowego, opcjonalnie.
export function analizaTreninguGlosem({trening,dzis,odcinki=[],poprzedniTakiSam=null,trasa=null}){
  const f=[],s=[]
  const glowny=opisDnia(trening.data,dzis)[0].toUpperCase()+opisDnia(trening.data,dzis).slice(1)+': '+trening.rodzaj+', '+km(trening.metry)+' w '+czas(trening.ruch>0?trening.ruch:trening.czas)+', średnio '+naKm(tempoWpisu(trening))+'.'
  f.push(glowny);s.push(seg('wstep','Przejdźmy przez ten trening.','styl'),seg('fakt',glowny))
  if(trening.czas>trening.ruch+30){const p='Z postojami wyszło '+czas(trening.czas)+'.';f.push(p);s.push(seg('fakt',p))}
  if(trasa?.nazwa){const p='Trasa: '+trasa.nazwa+'.';f.push(p);s.push(seg('miejsce',p))}
  const pelne=odcinki.filter(o=>o.metry>=950&&o.czas>0)
  if(pelne.length>=3){
    const t=o=>o.czas*1000/o.metry,naj=pelne.reduce((a,b)=>t(b)<t(a)?b:a),wol=pelne.reduce((a,b)=>t(b)>t(a)?b:a)
    const p='Najszybszy kilometr to '+naj.nr+', w '+czas(Math.round(naj.czas))+'. Najwolniejszy to '+wol.nr+', w '+czas(Math.round(wol.czas))+'.'
    f.push(p);s.push(seg('fakt',p))
  }
  if(poprzedniTakiSam){
    const a=tempoWpisu(trening),b=tempoWpisu(poprzedniTakiSam),p='Poprzedni taki trening, '+opisDnia(poprzedniTakiSam.data,dzis)+': '+naKm(b)+'. Teraz '+naKm(a)+'.'
    f.push(p);s.push(seg('porownanie',p))
  }
  s.push(seg('zakonczenie','To tyle z liczb. Jak się po nim czujesz, wiesz tylko Ty.','styl'))
  return {...scenariusz('analiza-treningu',s,f),fakty:f}
}

// 2. Podsumowanie tygodnia albo miesiąca. treningi i poprzednie: wpisy z portu danych dla okresu i okresu wcześniej.
export function podsumowanieOkresu({okres,treningi,poprzednie=null,plan=null,dzis}){
  const f=[],s=[],a=suma(treningi)
  if(!a.ile){const p='W dzienniku nie ma biegów '+okres.nazwa+'.';return {...scenariusz('podsumowanie',[seg('fakt',p)],[p]),fakty:[p]}}
  const g=okres.nazwa[0].toUpperCase()+okres.nazwa.slice(1)+': '+biegi(a.ile)+', '+km(a.metry)+', '+czas(a.czas)+', średnio '+naKm(a.tempo)+'.'
  f.push(g);s.push(seg('wstep','Czas na podsumowanie.','styl'),seg('fakt',g))
  const n='Najdłuższy bieg: '+km(a.najdluzszy.metry)+', '+opisDnia(a.najdluzszy.data,dzis)+'.'
  f.push(n);s.push(seg('fakt',n))
  if(plan?.length){const p='W planie było '+km(plan.reduce((x,j)=>x+j.metry,0))+', w dzienniku jest '+km(a.metry)+'.';f.push(p);s.push(seg('porownanie',p))}
  if(poprzednie){
    const b=suma(poprzednie),r=a.metry-b.metry,p='Okres wcześniej: '+km(b.metry)+'. '+(r===0?'Tyle samo.':'To o '+km(Math.abs(r))+' '+(r>0?'więcej':'mniej')+'.')
    f.push(p);s.push(seg('porownanie',p))
  }
  s.push(seg('zakonczenie','Tak wygląda ten okres w liczbach.','styl'))
  return {...scenariusz('podsumowanie',s,f),fakty:f}
}

// 3. Krótka prezentacja sportowa: slajdy z nagłówkiem i najwyżej trzema faktami, każdy z gotową narracją.
export function prezentacjaSportowa({tytul,slajdy}){
  const f=slajdy.flatMap(x=>x.fakty)
  return {kontrakt:KONTRAKT_NARRACJI,rodzaj:'prezentacja',tytul,zrodla:f,
    slajdy:slajdy.map(x=>({naglowek:x.naglowek,punkty:x.fakty.slice(0,3),narracja:x.fakty.slice(0,3).map(t=>seg('fakt',t))})),
    segmenty:[seg('wstep',tytul+'.','styl'),...slajdy.flatMap(x=>x.fakty.slice(0,3).map(t=>seg('fakt',t)))]}
}

// 4. Narracja Replay: z zakończonej osi zdarzeń treningu (zdarzenia semantyczne Native Run) powstają kwestie z czasem t na osi odtwarzania.
// Czas przeszły i bez poleceń: to opowieść o biegu, nie prowadzenie biegu. Zdarzenia o tempie wstrzymane przez filtr bezpieczeństwa nie wracają.
const REPLAY={
  start:()=>'Start.',
  kilometr:d=>'Kilometr '+d.nr+(Number.isFinite(d.czasKm)?', czas '+czas(Math.round(d.czasKm)):'')+(d.szacowany?', częściowo szacowany':'')+'.',
  'poczatek-interwalu':d=>'Początek szybkiego odcinka'+(d.nr?' numer '+d.nr:'')+'.',
  'koniec-interwalu':()=>'Koniec szybkiego odcinka.',
  'powyzej-celu':d=>'Tu tempo było szybsze niż plan'+(d.tempo?': '+naKm(d.tempo):'')+'.',
  'ponizej-celu':d=>'Tu tempo było wolniejsze niż plan'+(d.tempo?': '+naKm(d.tempo):'')+'.',
  'w-celu':()=>'Tempo wróciło do planu.',
  'utrata-gps':()=>'W tym miejscu zniknął sygnał GPS.','powrot-gps':()=>'Sygnał GPS wrócił.',
  pauza:()=>'Pauza.',wznowienie:()=>'Dalszy ciąg biegu.','koniec-planu':()=>'Plan wykonany.',
  koniec:d=>'Koniec'+(Number.isFinite(d.metryRazem)?': '+km(d.metryRazem)+(Number.isFinite(d.czas)?' w '+czas(Math.round(d.czas)):''):'')+'.'
}
export function narracjaReplay({zdarzenia,miejsca=[],odstepMs=4000}){
  const s=[],f=[]
  let ost=-Infinity
  for(const z of zdarzenia){
    const u=REPLAY[z.zdarzenie]
    if(!u||z.t-ost<odstepMs&&z.zdarzenie!=='koniec')continue
    const t=u(z.dane??{});f.push(t);s.push(seg('fakt',t,'dane',z.t));ost=z.t
  }
  for(const m of miejsca){const t='Mijasz: '+m.nazwa+'.';f.push(t);s.push(seg('miejsce',t,'dane',m.t))}
  s.sort((a,b)=>a.t-b.t)
  return {...scenariusz('replay',s,f),fakty:f}
}
