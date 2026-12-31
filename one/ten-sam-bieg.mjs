import {dataLokalna} from './dziennik.mjs'
import {isRunType} from '../supabase/functions/_shared/reguly-treningow.mjs'

// Czy dwa zapisy to ten sam trening. Jedna zasada dla dziennika, zegarka, przejścia ze starej aplikacji, licznika akcji i powrotu.
//   ten sam   oba znają start z urządzenia, ruszyły i trwały razem, a dystans mają ten sam. Nie da się biec dwóch biegów naraz
//   moze      jeden nie zna pewnej godziny startu, pokrywają się tylko częściowo, mierzą wyraźnie co innego albo wyglądają na jeden bieg
//             z zegarem przestawionym o równe godziny. Rozstrzyga zawodnik
//   inny      rozdzielne w czasie albo niepodobne
// Dzień i dystans niczego nie przesądzają: kto trenuje dwa razy dziennie, miewa dwa równe biegi.
// Zapis: {utc, czas, ruch, metry, strefa, start, rodzaj, bezStrefy}. Pasuje też wprost wpis dziennika One.
const MIN=60000,H=60*MIN,DOBA=24*H,WARSZAWA='Europe/Warsaw',MARSZ=['spacer','marsz','nordic walking','nordic','wędrówka']
export const rodzaj=typ=>isRunType(typ)?'bieg':MARSZ.includes(String(typ).trim().toLowerCase())?'marsz':String(typ).trim().toLowerCase()
// Skąd znamy start: urzadzenie, podany (godzina wpisana z pamięci) albo dzien (znamy tylko datę, bo stara aplikacja nie pytała o godzinę).
export const start=w=>w.start??(w.dostawca==='biegamy'&&w.zrodlo==='recznie'?'dzien':w.dostawca==='reczny'||w.dostawca==='intervals'&&w.zrodlo==='recznie'?'podany':'urzadzenie')
const jaki=w=>w.rodzaj??'bieg',koniec=w=>w.utc+(w.czas??0)*1000
const wGranicy=(a,b,m,udzial)=>a.metry>0&&b.metry>0&&Math.abs(a.metry-b.metry)<=Math.max(m,udzial*Math.max(a.metry,b.metry))
// Tyle potrafi dzielić dwa zegarki na tej samej trasie. Większa różnica przy tym samym starcie to już pytanie, który zapis jest prawidłowy.
export const tenSamDystans=(a,b)=>wGranicy(a,b,300,.05)
// Człowiek zaokrągla: „10 km” to czasem 10,4.
export const podobnyDystans=(a,b)=>wGranicy(a,b,500,.1)
// Czas w ruchu i czas z postojami to dwie miary jednego biegu. Na ultra dzielą je godziny, więc wystarczy zgoda którejkolwiek.
const miary=w=>[w.czas,w.ruch].filter(x=>x>0)
const zgodnyCzas=(a,b,min,udzial)=>miary(a).some(x=>miary(b).some(y=>Math.abs(x-y)<=Math.max(min,udzial*Math.max(x,y))))
// Dni, pod którymi człowiek mógł ten bieg zapisać: w strefie biegu i w Warszawie, od startu do mety, a na zawodach wielodniowych także pomiędzy.
// Zapas: zegary różnią się o chwilę, pamięć o więcej, a kto kończy przed północą, siada do wpisu godzinę później i zostawia już nową datę.
function dni(w,zapas=0){
  if(start(w)==='dzien')return new Set([dataLokalna(w.utc,WARSZAWA)])
  const wynik=new Set(),od=w.utc-(start(w)==='podany'?zapas:Math.min(zapas,2*MIN)),do_=Math.min(koniec(w)+zapas,w.utc+10*DOBA)
  for(let t=od;;t=Math.min(t+DOBA/2,do_)){
    for(const strefa of [w.strefa??WARSZAWA,WARSZAWA])wynik.add(dataLokalna(t,strefa))
    if(t>=do_)return wynik
  }
}
export function nakladanie(a,b){
  return Math.abs(a.utc-b.utc)<=2*MIN||a.utc<koniec(b)&&b.utc<koniec(a)
}
function poDniu(a,b){
  if(!podobnyDystans(a,b)||jaki(a)!==jaki(b))return 'inny'
  const drugi=dni(b,H)
  return [...dni(a,H)].some(d=>drugi.has(d))?'moze':'inny'
}
// Godzina zapisana bez strefy, odczytana jako polska, jest prawdziwa tylko wtedy, gdy drugi zapis też jest z miejsca o polskiej godzinie.
const czasMiejscowy=(ms,strefa)=>new Date(ms).toLocaleString('sv-SE',{timeZone:strefa})
const zgodnaGodzina=(a,b)=>!a.bezStrefy||!b.strefa||czasMiejscowy(b.utc,b.strefa)===czasMiejscowy(b.utc,WARSZAWA)
// W podróży zegarek bywa zostawiony przy godzinie z domu. Wtedy starty dzieli dokładnie różnica między strefą biegu a polską, na przykład 7 godzin w Tokio.
// bezStrefy: false to wpis ze starej aplikacji z godziną już poprawioną, więc pewną.
const odDomu=w=>w.strefa?Math.abs(Date.parse(czasMiejscowy(w.utc,w.strefa)+'Z')-Date.parse(czasMiejscowy(w.utc,WARSZAWA)+'Z'))/H:0
// Zegar przestawiony o równe godziny (zmiana czasu, zła strefa): ten sam rodzaj, dystans i czas, a starty dzieli 1, 2 albo 3 godziny, albo więcej, gdy to dokładnie różnica od polskiej godziny, co do dwóch minut.
// Wynik to liczba godzin albo 0. To powód, żeby zapytać, a nigdy dowód (decyzja Dyrektora): dwa równe biegi też się zdarzają.
// Aplikacja w telefonie nie nagra jednego biegu dwa razy, więc dwa jej zapisy to dwa biegi. Zegarka to nie dotyczy: jego plik bywa wysłany drugą drogą.
export function przestawionyZegar(a,b){
  const roznica=Math.abs(a.utc-b.utc),dalej=roznica>3*H+2*MIN,godziny=!dalej?Math.round(roznica/H):roznica<=14*H&&a.bezStrefy!==false&&b.bezStrefy!==false?[a,b].map(odDomu).find(h=>Math.abs(roznica-h*H)<=2*MIN)??0:0
  return !(a.dostawca==='telefon'&&b.dostawca==='telefon')&&start(a)==='urzadzenie'&&start(b)==='urzadzenie'&&jaki(a)===jaki(b)&&(dalej||godziny>=1&&godziny<=3)&&Math.abs(roznica-godziny*H)<=2*MIN&&tenSamDystans(a,b)&&zgodnyCzas(a,b,10,.01)?godziny:0
}
export function porownaj(a,b){
  if(a.utc-koniec(b)>2*DOBA||b.utc-koniec(a)>2*DOBA)return 'inny'
  const [x,y]=[start(a),start(b)]
  if(x==='dzien'||y==='dzien')return poDniu(a,b)
  if(nakladanie(a,b)){
    // Start obu zapisów musi być zbliżony. Zegarek niewyłączony po porannym biegu trwa do wieczora i pochłonąłby drugi trening.
    const [krotszy,dluzszy]=[a.czas??0,b.czas??0].sort((p,q)=>p-q).map(t=>t*1000),wspolne=Math.min(koniec(a),koniec(b))-Math.max(a.utc,b.utc)
    return x==='urzadzenie'&&y==='urzadzenie'&&zgodnaGodzina(a,b)&&zgodnaGodzina(b,a)&&tenSamDystans(a,b)&&krotszy>0&&wspolne>=krotszy/2&&Math.abs(a.utc-b.utc)<=Math.max(10*MIN,Math.min(dluzszy,2*krotszy)/10)?'ten sam':'moze'
  }
  // Kto wpisuje start z pamięci, myli się o kilkanaście minut. Godzina zapasu i podobny dystans to powód, żeby zapytać.
  if(x!==y&&podobnyDystans(a,b)&&Math.max(a.utc,b.utc)-Math.min(koniec(a),koniec(b))<=H)return 'moze'
  if(przestawionyZegar(a,b))return 'moze'
  // bezStrefy: do 1.12.2026 stara aplikacja zapisywała godzinę miejsca biegu tak, jakby to była Polska. Za granicą start jest przesunięty
  // o kilka godzin, więc przy drugim zapisie z innego źródła pewny jest tylko dzień.
  return !!a.bezStrefy!==!!b.bezStrefy?poDniu(a,b):'inny'
}
// Wyraźne powtórzenie: dystans i czas zgadzają się niemal co do joty. To nadal nie dowód, tylko podpowiedź odpowiedzi na pytanie.
export function wyrazne(a,b){
  const roznica=Math.abs(a.metry-b.metry),bezCzasu=!miary(a).length||!miary(b).length
  return a.metry>0&&b.metry>0&&(roznica<=150&&(bezCzasu||zgodnyCzas(a,b,120,.1))||podobnyDystans(a,b)&&zgodnyCzas(a,b,60,.02))
}
// Wpis z sąsiedniego dnia: zrobiony rano po wieczornym biegu bez zmiany daty albo bieg za granicą z pliku, który nie zna strefy.
// To słabsza poszlaka niż wspólny dzień, więc pytamy tylko wtedy, gdy zgadza się i dystans, i czas. Wyjątek to biegi od 30 km: dwóch
// takich dzień po dniu prawie nikt nie biega, a czas z postojami i w ruchu różni się na nich nawet o jedną trzecią.
export function sasiedniDzien(a,b){
  const samDzien=w=>start(w)==='dzien'||!!w.bezStrefy
  if(samDzien(a)===samDzien(b)||jaki(a)!==jaki(b)||!tenSamDystans(a,b)||Math.abs(a.utc-b.utc)>4*DOBA)return false
  const zCzasem=miary(a).length&&miary(b).length
  return (Math.min(a.metry,b.metry)>=30000||(zCzasem?zgodnyCzas(a,b,120,.2):Math.abs(a.metry-b.metry)<=300))&&[...dni(a)].some(x=>[...dni(b)].some(y=>Math.abs(Date.parse(x)-Date.parse(y))===DOBA))
}
