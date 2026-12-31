// Most do Sports Brain Cloud II (kontrakt biegamy-dane-wieslawa-v1, kopia tylko do odczytu w sports-brain-1.4.6, SHA w MANIFEST.json).
// Niczego nie liczy: każda liczba pochodzi z pola „zapis” wyniku kalkulatora. Tu powstaje tylko kształt danych konta i zdanie z gotowych zapisów.
// W One dane konta podaje gospodarz dla uprawnionej sesji; tutaj tę rolę pełni syntetyczne źródło laboratorium.
import {readFileSync} from 'node:fs'
import {kalkulatorOneButton} from '../sports-brain-1.4.6/one/sport-science/one-button.mjs'
import {KONTRAKT_DANYCH} from '../sports-brain-1.4.6/one/sport-science/dane-wieslawa.mjs'
export const SPORTS_BRAIN=Object.freeze({kontrakt:KONTRAKT_DANYCH,sha:JSON.parse(readFileSync(new URL('../sports-brain-1.4.6/MANIFEST.json',import.meta.url))).sha})
const TYP={'bieg spokojny':'Spokojny','interwały':'Interwały','długie wybieganie':'Długi','tempo':'Tempo'},PLAN={Spokojny:'Spokojny bieg',Długi:'Długi bieg',Tempo:'Bieg ciągły'}
const typ=r=>TYP[r]??r
// Kształt danych konta z kontraktu: dziennik (zapisy), plan (jednostki) i dzień. Jednostka z dnia, w którym jest trening, ma stan „wykonany”.
export function daneKonta(source,konto){
  const dzis=source.dzis,tr=source.treningi(konto,{od:'0000-00-00',do:dzis}),plan=source.plan(konto,{od:'0000-00-00',do:'9999-12-31'})
  return {dzis,treningi:[],
    zapisy:tr.map(t=>({dostawca:'biegamy',wersja:1,strefa:'Europe/Warsaw',id:String(t.id),zrodlo:'gps',utc:Date.parse(t.data+'T17:00:00Z'),dzien:t.data,metry:t.metry,czas:t.czas,ruch:t.ruch??null,grupa:t.grupa??'bieg',rodzaj:typ(t.rodzaj),szczegoly:{}})),
    jednostki:plan.map(j=>{const w=tr.find(t=>t.data===j.data),t=typ(j.rodzaj)
      return {id:'j-'+konto+'-'+j.data,data:j.data,typ:PLAN[t]??t,cel:{metry:j.metry??null,sekundy:null},stan:w?'wykonany':j.data<dzis?'niewykonany':'zaplanowany',...(typeof j.autor==='string'?{autor:j.autor}:{}),...(w?{wykonanie:{metry:w.metry,sekundy:w.ruch??w.czas}}:{})}})}
}
const DNI=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'],MIES=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
const dzienSlowem=(d,dzis)=>{const x=new Date(d+'T12:00:00Z'),r=Math.round((x-new Date(dzis+'T12:00:00Z'))/864e5);return (r===0?'dziś, ':r===1?'jutro, ':r===-1?'wczoraj, ':'')+DNI[x.getUTCDay()]+' '+x.getUTCDate()+' '+MIES[x.getUTCMonth()]}
const NAZWA={'Spokojny bieg':'bieg spokojny','Długi bieg':'długie wybieganie','Bieg ciągły':'bieg ciągły','Interwały':'interwały'}
const nazwa=t=>NAZWA[t]??String(t??'').toLowerCase()
// Zdanie z wyniku wyjasnij_jednostke. Każda liczba to dosłowny „zapis”; na końcu stoi to, czego One nie wie. Żadnego uzasadnienia trenera.
export function zdanieDlaczego(w){
  // „1 dni” z zapisu kalkulatora mówi się „dzień”; liczba zostaje ta sama.
  const z=n=>{const x=w.liczby.find(l=>l.nazwa===n)?.zapis??null;return x==='1 dni'?'dzień':x},j=w.wejscie.jednostka,k=w.kontekst,cz=[]
  cz.push(dzienSlowem(j.dzien,w.wejscie.dzis).replace(/^./,x=>x.toUpperCase())+': '+nazwa(j.typ)+(z('plan: dystans')?', w planie '+z('plan: dystans'):z('plan: czas')?', w planie '+z('plan: czas'):'')+'.')
  if(z('udział w planie tygodnia')&&z('plan tygodnia'))cz.push('To '+z('udział w planie tygodnia')+' planu tego tygodnia ('+z('plan tygodnia')+', jednostek biegowych: '+z('jednostki biegowe w tygodniu')+').')
  const obok=[k.poprzednia&&z('dni od poprzedniej jednostki')?'poprzednia jednostka ('+nazwa(k.poprzednia.typ)+') była '+z('dni od poprzedniej jednostki')+' wcześniej':null,k.nastepna&&z('dni do następnej jednostki')?'następna ('+nazwa(k.nastepna.typ)+') jest '+z('dni do następnej jednostki')+' później':null].filter(Boolean)
  if(obok.length)cz.push(obok.join(', ').replace(/^./,x=>x.toUpperCase())+'.')
  if(z('realizacja')&&k.ocena)cz.push('Wykonanie: '+z('realizacja')+' planu, w rozliczeniu „'+k.ocena.klasa+'”.')
  cz.push('Dlaczego autor planu wybrał akurat to, tego One nie przechowuje, więc nie będę zgadywał.')
  return cz.join(' ')
}
// Fakty dla modelu: te same zapisy, nazwane, plus granica wiedzy. Model nie dostaje wartości dokładnych, żeby nie miał z czego liczyć.
export function faktyDlaczego(w){
  const j=w.wejscie.jednostka,k=w.kontekst
  return ['Sports Brain o jednostce ('+dzienSlowem(j.dzien,w.wejscie.dzis)+'; '+nazwa(j.typ)+', stan: '+j.stan+'): '+w.liczby.filter(l=>l.zapis).map(l=>l.nazwa+' '+l.zapis).join('; ')+'.',
    ...(k.poprzednia||k.nastepna?['Sąsiednie jednostki: '+[k.poprzednia&&'poprzednia '+nazwa(k.poprzednia.typ)+' ('+k.poprzednia.stan+')',k.nastepna&&'następna '+nazwa(k.nastepna.typ)+' ('+k.nastepna.stan+')'].filter(Boolean).join(', ')+'.']:[]),
    'Czego One nie wie: '+w.nieWiadomo.join('; ')+'. Powiedz to wprost i nie dopowiadaj uzasadnienia trenera. Liczby przepisuj dokładnie w podanym zapisie, niczego nie licz.']
}
// ports(konto) dla lab(): calc (port tekstowy z wątkiem), why (fakty do „dlaczego akurat to?”), check (liczby w wypowiedzi tylko z wyniku).
export function portySportsBrain(source){
  const ports=konto=>{
    let watek=null
    const k=kalkulatorOneButton({dane:()=>daneKonta(source,konto)})
    return {
      calc(tekst){
        const o=k.odpowiedz(tekst,{watek})
        if(o.stan==='nie moje'||typeof o.tresc!=='string')return null
        watek=o.watek
        return {tresc:o.tresc,zrodlo:'Sports Brain Cloud II (1.4.6)',stan:o.stan}
      },
      // przesuniecie: dzień względem dzisiejszego dnia konta (−1 wczoraj, 0 dziś, 1 jutro). Bez dnia: najbliższa jednostka od dziś.
      // dzienTygodnia (0 = niedziela): najbliższy taki dzień od dziś, a gdy nie ma w nim jednostki, ostatni miniony.
      why({dzien,przesuniecie,dzienTygodnia}={}){
        const dz=Date.parse(source.dzis+'T12:00:00Z'),iso=n=>new Date(dz+n*864e5).toISOString().slice(0,10)
        let d=dzien??(Number.isInteger(przesuniecie)?iso(przesuniecie):null)
        if(!d&&Number.isInteger(dzienTygodnia)){
          const dzis=new Date(dz).getUTCDay(),naprzod=(dzienTygodnia-dzis+7)%7,plan=new Set(source.plan(konto,{od:iso(-7),do:iso(7)}).map(j=>j.data))
          d=plan.has(iso(naprzod))?iso(naprzod):plan.has(iso(naprzod-7))?iso(naprzod-7):iso(naprzod)
        }
        let w
        try{w=k.wywolaj('kalkulator_wyjasnij_jednostke',d?{dzien:d}:{})}catch{return null}
        return w?.stan==='policzone'&&w.wejscie?.jednostka?{wynik:w,zdanie:zdanieDlaczego(w),fakty:faktyDlaczego(w),dzien:w.wejscie.jednostka.dzien,zrodlo:'Sports Brain Cloud II (1.4.6) • wyjasnij_jednostke'}:null
      },
      check:(wypowiedz,wynik)=>k.sprawdzWypowiedz(wypowiedz,wynik)
    }
  }
  return {ports,kalkulator:true,kontrakt:SPORTS_BRAIN}
}
