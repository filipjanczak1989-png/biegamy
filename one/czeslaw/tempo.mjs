// Tempo całkowite i tempo w ruchu u Wiesława (RC8-01). Jedno miejsce na trzy decyzje: o którą podstawę człowiek pyta, z czego ją policzyć i jak ją nazwać.
// Tempo całkowite to cały czas biegu przez dystans, razem z postojami. Tempo w ruchu to czas w ruchu przez dystans i istnieje tylko wtedy, gdy wpis ma
// taki pomiar. Braku pomiaru nie zastępujemy po cichu całym czasem: odpowiedź mówi, że go nie ma. Tempo okresu to suma czasów przez sumę dystansów
// tych samych biegów (tempoOkresu w rodzaje.mjs), nigdy średnia temp. Zaokrąglenie dopiero przy wypisaniu.
import {czas,km,plaski,opisWpisu as opisBezPodstawy} from './lokalne.mjs'
import {dzienZTekstu} from './jezyk.mjs'

const POSTOJ='(?:postoj|przerw|zatrzym|stani|stop)'
const BEZ_ODLICZANIA=new RegExp('\\bbez (?:odlicz|odejmow|pomij|wycin)\\w* (?:\\w+ )?'+POSTOJ)
const RUCH=new RegExp('\\bw ruchu\\b|\\bczas\\w* ruchu\\b|\\bnetto\\b|\\bbez '+POSTOJ+'|\\bnie (?:licz|wlicz|uwzgledni)\\w* (?:\\w+ )?'+POSTOJ+'|\\b(?:odlicz|pomin|pomij|odejm)\\w* (?:\\w+ )?'+POSTOJ+'|\\bsam\\w* (?:bieg\\w*|ruch\\w*)|\\btylko (?:czas )?bieg\\w*')
const CALOSC=new RegExp('\\bcalkowit|\\bbrutto\\b|\\bod startu do mety\\b|\\bcal\\w+ czas\\w*|(?<!nie )\\b(?:licz|wlicz|uwzgledni)\\w* (?:\\w+ )?'+POSTOJ+'|\\b(?:razem|lacznie|wraz) z (?:\\w+ )?'+POSTOJ+'|\\bz (?:postojami|przerwami|zatrzymaniami)\\b|\\bze staniem')
const OBIE=/\bz \w+ i bez\b|\bbez \w+ i z\b|\boba tempa\b|\bobydwa\b|\bjedno i drugie\b/
// O którą podstawę pyta zdanie (tekst bez polskich znaków): 'ruch', 'calosc' albo null, gdy jej nie nazywa albo chce obu.
export function podstawaTempa(t){
  if(OBIE.test(t))return null
  if(BEZ_ODLICZANIA.test(t))return 'calosc'
  const ruch=RUCH.test(t),calosc=CALOSC.test(t)
  return ruch===calosc?null:ruch?'ruch':'calosc'
}
const g=r=>new RegExp(r.source,'g')
// Zdanie bez słów o postojach, do rozpoznania okresu i tematu.
export const bezPodstawy=t=>t.replace(g(BEZ_ODLICZANIA),' ').replace(g(RUCH),' ').replace(g(CALOSC),' ').replace(/\s+/g,' ').trim()
export const O_TEMPO=/\btemp(?:o|a|em|ie|u)\b|\bmin\w* na (?:kilometr|km)\b|\b(?:srednio|ile) na (?:kilometr|km)\b|\bmin\/km\b/
// „Ile naprawdę biegłam, a ile stałam?”: pytanie o czas w ruchu i postoje, bez słowa „tempo”.
export const O_POSTOJE=/\bile\b.*\b(?:stal(?:am|em)|postoj\w*|postoi\w*|przerw\w*)\b|\bile\b.*\bnaprawde bieg/

const naKm=s=>czas(Math.round(s))+'/km'
const dokladnie=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
// Jeden wpis słowami, z podstawą tempa. lokalne.mjs jest plikiem przypiętym (czyta go też World), więc jego opisWpisu zostaje bez zmian, a dopisek
// powstaje tutaj. Gdy wpis ma osobny czas w ruchu, tempo z opisu jest tempem w ruchu (reguła tempoBiegu) i obok stoi całkowite.
export const opisWpisu=w=>opisBezPodstawy(w)+(w?.grupa==='bieg'&&w.metry>0&&w.ruch>0&&w.ruch<w.czas?' w ruchu ('+czas(w.ruch)+'), z postojami '+naKm(w.czas*1000/w.metry):'')
// Oba tempa jednego wpisu w sekundach na kilometr. ruch: null, gdy pomiaru nie ma (brak albo zero) albo jest niemożliwy (dłuższy od całego czasu).
export const tempaWpisu=w=>w?.metry>0&&w.czas>0?{calosc:w.czas*1000/w.metry,ruch:w.ruch>0&&w.ruch<=w.czas?w.ruch*1000/w.metry:null}:null
// Dopisek do tempa liczonego regułą tempoBiegu: z czego jest liczba, gdy wpis ma dwa różne czasy.
export const zCzego=w=>w?.ruch>0&&w.ruch<w.czas?' w ruchu':''
// Tempo jednego biegu z nazwaną podstawą. podstawa: o co pytano. Bez niej pierwsze idzie tempo w ruchu (reguła RCII-03), a obok stoi całkowite.
export function zdanieOTempie(w,podstawa=null){
  const x=tempaWpisu(w)
  if(!x)return 'Tempa nie policzę: wpis nie ma dystansu albo czasu.'
  const calosc='tempo całkowite, z postojami: '+naKm(x.calosc)+' ('+dokladnie(w.metry)+' w '+czas(w.czas)+')',duza=s=>s[0].toUpperCase()+s.slice(1)
  if(x.ruch===null)return (podstawa==='ruch'?'Czasu w ruchu ten wpis nie ma, więc tempa w ruchu nie podam. ':'')+duza(calosc)+'.'+(podstawa==='ruch'?'':' Czasu w ruchu ten wpis nie ma.')
  if(w.ruch===w.czas)return 'Tempo '+naKm(x.calosc)+', bez postojów i z postojami tak samo ('+dokladnie(w.metry)+' w '+czas(w.czas)+', bez przerw).'
  const ruch='tempo w ruchu: '+naKm(x.ruch)+' ('+dokladnie(w.metry)+', '+czas(w.ruch)+' w ruchu)'
  return podstawa==='calosc'?duza(calosc)+'. W ruchu: '+naKm(x.ruch)+' ('+czas(w.ruch)+').':duza(ruch)+'. Z postojami: '+naKm(x.calosc)+' ('+czas(w.czas)+').'
}
export function zdanieOPostojach(w){
  if(!(w?.czas>0))return 'Czasu ten wpis nie ma.'
  if(!(w.ruch>0&&w.ruch<=w.czas))return 'Czasu w ruchu ten wpis nie ma, więc nie rozdzielę biegu i postojów. Cały czas: '+czas(w.czas)+'.'
  return 'W ruchu '+czas(w.ruch)+', postoje '+(w.czas===w.ruch?'0:00':czas(w.czas-w.ruch))+', razem '+czas(w.czas)+'.'
}
const NIE_TO=/\bplan|\bzaplan|\bodcin|\bpowtorz|\binterwal|\bseri[ai]|\brower|\bspokojn|\btrend|\bcel\w*\b|\brekord|\bzyciow|\bjutr|\bpojutrz|\bprognoz|\bpowin|\bmam (?:biec|biegac|pobiec)|\bbiec\b|\bworld\b|\bstart(?!u do mety)|\bzawod|\bmaraton|\bpolmaraton|\bkadenc|\btetn|\bile to\b|\d ?(?:km|min|kilometr)/
const O_BIEGU=/\bostatni\w*|\bwczoraj\w*|\bprzedwczoraj|\b(?:po|prze|wy)?bieg(?:l|al)\w*|\bmial(?:am|em)\b|\bwyszlo\b|\bbylo\b|\bbyl\b|\btrening\w*|\bbieg(?:u|iem)?\b/
// Pytanie o tempo jednego biegu: ostatniego, z nazwanego dnia albo tego, o którym była mowa. Zwraca zdanie albo null, gdy to nie to pytanie.
// daj: odczyty Wiesława. Okresy („w tym tygodniu”) mają własną drogę w okresy.mjs i tu nie trafiają.
// nazwana: tylko pytania, które same nazywają podstawę albo pytają o postoje. Pytanie bez podstawy („wczoraj jakie tempo?”) ma od dawna odpowiedź z opisem
// wpisu i zostaje przy niej. Bez tego ograniczenia reguła stoi na końcu kolejki i odpowiada tam, gdzie dotąd było „tego nie wiem”.
export async function tempoWpisu(t,daj,{nazwana=false}={}){
  const podstawa=podstawaTempa(t),postoje=O_POSTOJE.test(t),slow=t.split(/[^a-z0-9]+/).filter(Boolean).length
  if(nazwana&&podstawa===null&&!postoje)return null
  const pelne=O_TEMPO.test(t)&&(podstawa!==null||O_BIEGU.test(t)),dopytanie=slow<=6&&(podstawa!==null||postoje)&&(daj.watek?.co==='wpis'||!daj.watek)
  if(!pelne&&!postoje&&!dopytanie||NIE_TO.test(t)||slow>14)return null
  const l=(await daj('ostatnie-treningi'))?.treningi
  if(!Array.isArray(l))return null
  const biegi=l.filter(x=>x.grupa==='bieg'),d=dzienZTekstu(t,daj.dzis),dzien=d?d.dzien:/\bostatni/.test(t)?null:daj.watek?.co==='wpis'?daj.watek.dzien:null
  const w=dzien?biegi.filter(x=>x.dzien===dzien):biegi.slice(0,1),zdanie=postoje&&!O_TEMPO.test(t)?zdanieOPostojach:x=>zdanieOTempie(x,podstawa)
  if(!w.length)return biegi.length?dzien?'Z dnia '+dzien+' nie '+(daj.trener?'ma':'masz')+' biegu w dzienniku.':null:null
  return w.map((x,i)=>(w.length>1?(i?'Potem bieg ':'Bieg ')+(i+1)+' z '+x.dzien:'Bieg z '+x.dzien)+': '+zdanie(x).replace(/^./,z=>z.toLowerCase())).join(' ')
}
// Tempo okresu. o: raport okresu (pole tempo z analiza.mjs), n: ile biegów w okresie, gdzie: nazwa okresu, podstawa jak wyżej.
export function zdanieOTempieOkresu(o,gdzie,podstawa,ty=true){
  const x=o?.tempo
  if(!x?.biegow||x.metry<100)return null
  const odm=(n,a,b)=>n+' '+(n===1?a:b),zIlu=odm(x.biegow,'biegu','biegów'),r=x.wRuchu,jest=r?.biegow>0&&r.metry>=100,wszystkie=jest&&r.biegow===x.biegow
  const calosc=naKm(x.czas*1000/x.metry),ruch=jest?naKm(r.sekundy*1000/r.metry):null,rowne=wszystkie&&r.sekundy===x.czas
  const pomiar=wszystkie?'':' Pomiar czasu w ruchu '+(r?.biegow===1?'ma':'mają')+' '+(r?.biegow??0)+' z '+x.biegow+' biegów, więc tempo w ruchu liczę tylko z nich ('+dokladnie(r?.metry??0)+').'
  if(rowne)return gdzie+': średnie tempo '+calosc+', bez postojów i z postojami tak samo, z '+zIlu+', '+dokladnie(x.metry)+' w '+czas(x.czas)+'.'
  const C='tempo całkowite, z postojami: '+calosc+' z '+zIlu+', '+dokladnie(x.metry)+' w '+czas(x.czas),R=jest?'tempo w ruchu: '+ruch+' z '+odm(r.biegow,'biegu','biegów')+', '+dokladnie(r.metry)+', '+czas(r.sekundy)+' w ruchu':null
  if(!jest)return gdzie+': '+(podstawa==='ruch'?(x.biegow===1?'ten bieg nie ma':'te biegi nie mają')+' pomiaru czasu w ruchu, więc tempa w ruchu nie podam. Średnie '+C+'.':'średnie '+C+'. '+(x.biegow===1?'Ten bieg nie ma':'Te biegi nie mają')+' pomiaru czasu w ruchu.')
  if(podstawa==='calosc')return gdzie+': średnie '+C+'. W ruchu: '+ruch+'.'+pomiar
  if(podstawa==='ruch'||wszystkie)return gdzie+': średnie '+R+'.'+pomiar+' Z postojami: '+calosc+(wszystkie?'':' ze wszystkich '+x.biegow+' biegów')+'.'
  return gdzie+': średnie '+C+'. W ruchu: '+ruch+'.'+pomiar
}
// Czas w ruchu i postoje w okresie, ze stanem wiedzy z kontraktu pomiaru (pomiarTempa w rodzaje.mjs). Liczą się też biegi bez dystansu.
// „Bez postojów” pada tylko wtedy, gdy każdy bieg ma pomiar. W pozostałych przypadkach zdanie mówi, czego nie wiadomo.
export function zdanieOPostojachOkresu(o,gdzie){
  const p=o?.postoje
  if(!p||p.stan==='brak biegów')return null
  const wszystkich=p.zPomiarem+p.bezPomiaru
  if(p.stan==='brak pomiaru')return gdzie+': '+(wszystkich===1?'ten bieg nie ma':'te biegi nie mają')+' pomiaru czasu w ruchu, więc nie rozdzielę biegu i postojów.'+(o.bieg?.czas>0?' Cały czas: '+czas(o.bieg.czas)+'.':'')
  if(p.stan==='bez postojów')return gdzie+': bez postojów. Cały czas w ruchu: '+czas(p.razem)+' ('+odmB(p.zPomiarem)+').'
  const suma='w ruchu '+czas(p.wRuchu)+', postoje '+czas(p.sekundy)+', razem '+czas(p.razem)
  if(p.stan==='postoje')return gdzie+': '+suma+' ('+odmB(p.zPomiarem)+').'
  return gdzie+': pomiar czasu w ruchu '+(p.zPomiarem===1?'ma':'mają')+' '+p.zPomiarem+' z '+wszystkich+' biegów. '+(p.sekundy>0?'Na nich: '+suma:'Na nich postojów nie widać')+'. O '+(p.bezPomiaru===1?'pozostałym biegu':'pozostałych')+' tego nie wiem.'
}
const odmB=n=>n+' '+(n===1?'bieg':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'biegi':'biegów')
