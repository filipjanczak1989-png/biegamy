// Okresy i podsumowania (Sports Brain III, etap I). Jedna definicja każdego okresu, z której korzystają analizy wieloletnie, i podsumowanie,
// które niezależny wzorzec (odbior/wzorzec-sb3-czas.py) liczy drugi raz co do metra i sekundy.
//   rok kalendarzowy   1 stycznia – 31 grudnia; rok przestępny ma 366 dni (podzielny przez 4, bez pełnych setek niepodzielnych przez 400)
//   sezon sportowy     1 listopada – 31 października następnego roku; nazwa „2025/2026” (reguła rekordów One)
//   tydzień ISO        poniedziałek – niedziela; należy do roku, w którym wypada jego czwartek; tydzień 1 zawiera 4 stycznia; rok ma 52 albo 53 tygodnie
//   ostatnie N dni     N dni kończących się dziś, razem z dniem dzisiejszym (N = 7, 28, 90, 365)
//   dzień biegu        lokalny dzień startu (Europe/Warsaw albo strefa zapisu); bieg zaczęty przed północą liczy się w całości do dnia startu
//   stan na chwilę     podsumowanie z tego, co było w dzienniku do danej chwili: wersja zapisu i sam zapis liczą się od pola zapisano
//                      (bez niego: od końca biegu); późny import i korekta zmieniają okres już zamknięty, a podsumowanie mówi o ile
// Zaokrąglenia: metry i sekundy sumuje się bez zaokrągleń; zapis kilometrów ma trzy miejsca, czas jest zaokrąglany do sekundy dopiero w zapisie,
// procent i średnie liczy się z wartości dokładnych.
import {aktywne,srodowisko,dodaj,dni,dzienLokalny,DOBA} from './dziennik.mjs'
import {przygotuj} from './sezon.mjs'
export const KONTRAKT_OKRESOW='biegamy-okresy-v1',OSTATNIE=[7,28,90,365]
export const przestepny=r=>r%4===0&&(r%100!==0||r%400===0)
export const dataOk=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d
const dzienTygodnia=d=>(new Date(d+'T12:00:00Z').getUTCDay()+6)%7
export const rokKalendarzowy=r=>({rodzaj:'rok',nazwa:String(r),od:r+'-01-01',do:r+'-12-31',dni:przestepny(+r)?366:365})
export function sezonSportowy(d){const r=+d.slice(0,4),p=d.slice(5)>='11-01'?r:r-1,od=p+'-11-01',dok=(p+1)+'-10-31';return {rodzaj:'sezon',nazwa:p+'/'+(p+1),od,do:dok,dni:dni(od,dok)+1}}
export function tydzienISO(d){
  const pon=dodaj(d,-dzienTygodnia(d)),czw=dodaj(pon,3),rok=+czw.slice(0,4),pierwszy=dodaj(rok+'-01-04',-dzienTygodnia(rok+'-01-04'))
  return {rodzaj:'tydzien',rok,numer:dni(pierwszy,pon)/7+1,nazwa:rok+'-W'+String(dni(pierwszy,pon)/7+1).padStart(2,'0'),od:pon,do:dodaj(pon,6),dni:7}
}
export const tygodniWRoku=r=>tydzienISO(r+'-12-28').numer
export const ostatnie=(dzis,n)=>({rodzaj:'ostatnie',nazwa:'ostatnie '+n+' dni',od:dodaj(dzis,1-n),do:dzis,dni:n})
export const miesiac=d=>{const od=d.slice(0,8)+'01',r=+d.slice(0,4),m=+d.slice(5,7),ile=[31,przestepny(r)?29:28,31,30,31,30,31,31,30,31,30,31][m-1];return {rodzaj:'miesiac',nazwa:d.slice(0,7),od,do:d.slice(0,8)+String(ile).padStart(2,'0'),dni:ile}}
// Okres z opisu: {rodzaj:'rok', rok} | {rodzaj:'sezon', dzien} | {rodzaj:'tydzien', dzien} | {rodzaj:'miesiac', dzien} | {rodzaj:'ostatnie', dni} | {od, do}
export function okresZ(o,dzis){
  const blad=t=>{const e=new Error(t);e.stan='błąd wywołania';e.co='okres';return e},d=o?.dzien??dzis
  if(o?.dzien!==undefined&&!dataOk(o.dzien))throw blad('okres: dzień musi mieć postać RRRR-MM-DD i istnieć w kalendarzu')
  if(!o||o.rodzaj==='rok'){const r=o?.rok??+dzis.slice(0,4);if(!Number.isInteger(r)||r<1900||r>2200)throw blad('okres: rok musi być liczbą od 1900 do 2200');return rokKalendarzowy(r)}
  if(o.rodzaj==='sezon')return sezonSportowy(d)
  if(o.rodzaj==='tydzien')return tydzienISO(d)
  if(o.rodzaj==='miesiac')return miesiac(d)
  if(o.rodzaj==='ostatnie'){if(!Number.isInteger(o.dni)||o.dni<1||o.dni>1100)throw blad('okres: liczba dni od 1 do 1100');return ostatnie(dzis,o.dni)}
  if(dataOk(o.od)&&dataOk(o.do)&&o.od<=o.do)return {rodzaj:'zakres',nazwa:o.od+' – '+o.do,od:o.od,do:o.do,dni:dni(o.od,o.do)+1}
  throw blad('okres: podaj rodzaj (rok, sezon, tydzien, miesiac, ostatnie) albo daty od i do')
}
// Chwila zamknięcia okresu: północ lokalna po ostatnim dniu. Liczona z lokalnego dnia, żeby zmiana czasu nie przesuwała granicy.
export function chwilaZamkniecia(dzien,strefa='Europe/Warsaw'){let t=Date.parse(dzien+'T22:00:00Z');while(dzienLokalny(t,strefa)===dzien)t+=900000;while(dzienLokalny(t-1000,strefa)!==dzien)t-=1000;return t}
const zapisanoO=z=>Number.isFinite(z.zapisano)?z.zapisano:(z.utc??0)+(z.czas>0?z.czas*1000:0)
// Dane w stanie na chwilę: tylko to, co było już zapisane. Zwraca też, ile zapisów i wersji przyszło później.
export function stanNa(dane,chwila){
  const z=(dane.zapisy??[]).filter(x=>zapisanoO(x)<=chwila);return {...dane,zapisy:z}
}
// Podsumowanie okresu z biegów wiarygodnych (reguły sezon.mjs). Wszystkie pola są liczbami całkowitymi albo dokładnymi sumami; brak pomiaru to null.
export function podsumowanieOkresu(dane,okres,{odbiorca='wlasciciel'}={}){
  const p=przygotuj(dane,{odbiorca}),b=p.biegi.filter(x=>x.dzien>=okres.od&&x.dzien<=okres.do),zr=b.filter(x=>x.ruch!==null),j=p.jednostki.filter(x=>x.data>=okres.od&&x.data<=okres.do&&x.typ!=='Start'),dniB=new Set(b.map(x=>x.dzien))
  const wszystkie=aktywne(dane.zapisy??[]).wpisy.filter(w=>w.dzien<=dane.dzis&&w.dzien>=okres.od&&w.dzien<=okres.do&&w.grupa==='bieg'&&srodowisko(w)!=='world')
  return {okres:{rodzaj:okres.rodzaj,nazwa:okres.nazwa,od:okres.od,do:okres.do,dni:okres.dni},biegi:b.length,metry:b.reduce((s,x)=>s+(x.metry??0),0),sekundy:b.reduce((s,x)=>s+(x.czas??0),0),biegowZRuchem:zr.length,ruchSekundy:zr.length?zr.reduce((s,x)=>s+x.ruch,0):null,
    dniAktywne:dniB.size,najdluzszy:b.length?Math.max(...b.map(x=>x.metry??0)):null,starty:b.filter(x=>x.start).length,przezPolnoc:b.filter(x=>x.czas&&Number.isFinite(x.utc)&&dzienLokalny(x.utc+x.czas*1000,x.strefa)!==x.dzien).length,
    bezProbek:b.filter(x=>x.tetno===null&&x.podejscia===null&&x.temperatura===null&&x.ruch===null).length,wykluczone:p.wykluczone.filter(x=>x.dzien>=okres.od&&x.dzien<=okres.do).length,
    wszystkieAktywne:{biegi:wszystkie.length,metry:wszystkie.reduce((s,w)=>s+(w.metry>0?w.metry:0),0),sekundy:wszystkie.reduce((s,w)=>s+(w.czas>0?w.czas:0),0)},
    plan:{jednostki:j.length,metry:j.reduce((s,x)=>s+(x.cel?.metry??0),0),zBiegiem:j.filter(x=>dniB.has(x.data)).length}}
}
// Okres zamknięty wobec stanu dzisiejszego: co doszło i co się zmieniło po północy kończącej okres.
export function poZamknieciu(dane,okres,opcje={}){
  const koniec=chwilaZamkniecia(okres.do),teraz=podsumowanieOkresu(dane,okres,opcje)
  if(koniec>chwilaZamkniecia(dane.dzis))return {zamkniety:false,teraz}
  const wtedy=podsumowanieOkresu(stanNa(dane,koniec),okres,opcje),dz=z=>z.dzien??(Number.isFinite(z.utc)?dzienLokalny(z.utc,z.strefa):''),wOkresie=(dane.zapisy??[]).filter(z=>z.grupa==='bieg'&&dz(z)>=okres.od&&dz(z)<=okres.do&&zapisanoO(z)>koniec)
  return {zamkniety:true,chwila:koniec,wtedy,teraz,roznicaMetry:teraz.metry-wtedy.metry,roznicaBiegi:teraz.biegi-wtedy.biegi,roznicaSekundy:teraz.sekundy-wtedy.sekundy,
    poznychWpisow:wOkresie.filter(z=>(z.wersja??1)===1).length,korekt:wOkresie.filter(z=>(z.wersja??1)>1).length}
}
// Najlepsze wyniki okresu na dystansach z listy rekordów (reguła One: dystans pełny w całych metrach albo do 2% dłuższy; cały bieg, nie fragment).
export const DYSTANSE_REKORDOW={'5 km':5000,'10 km':10000,'półmaraton':21097.5,'maraton':42195}
export function najlepszeOkresu(dane,okres,{odbiorca='wlasciciel'}={}){
  const p=przygotuj(dane,{odbiorca}),b=p.biegi.filter(x=>(!okres||x.dzien>=okres.od&&x.dzien<=okres.do)&&x.metry&&x.czas&&!x.bieznia&&!x.luzno)
  return Object.fromEntries(Object.entries(DYSTANSE_REKORDOW).map(([n,m])=>{
    const tu=b.filter(x=>x.metry>=Math.floor(m)&&x.metry<=m*1.02),naj=l=>l.reduce((a,x)=>!a||x.czas<a.czas||(x.czas===a.czas&&x.dzien<a.dzien)?x:a,null),f=x=>x?{dzien:x.dzien,czas:x.czas,metry:x.metry,nazwa:x.nazwa}:null
    return [n,{zawody:f(naj(tu.filter(x=>x.start))),trening:f(naj(tu.filter(x=>!x.start)))}]}))
}
export const REGULY_ZAOKRAGLEN={metry:'sumowane jako liczby całkowite z zapisów, bez zaokrągleń pośrednich',sekundy:'sumowane dokładnie (zapis może mieć dziesiąte); do pełnej sekundy zaokrągla dopiero zapis słowny, połówki w górę',
  kilometry:'zapis z trzema miejscami po przecinku; do obliczeń zawsze metry',procent:'liczony z wartości dokładnych; progi porównuje się przed zaokrągleniem',srednie:'suma ÷ liczba albo suma czasu ÷ suma dystansu; nigdy średnia ze średnich',
  rekord:'czas całego biegu w sekundach z zapisu; przy równych czasach wygrywa wcześniejszy dzień',tydzien:'tydzień ISO należy do roku swojego czwartku: 29–31 grudnia mogą należeć do tygodnia 1 następnego roku, a 1–3 stycznia do ostatniego tygodnia poprzedniego'}
