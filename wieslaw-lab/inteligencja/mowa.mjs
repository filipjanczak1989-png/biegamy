// Warstwa „po rozpoznaniu mowy”: typowe przekłamania tekstu z rozpoznawania głosu (kontrakt wieslaw-po-mowie-v1).
// Samo rozpoznawanie to zakres Astry III. Tu obowiązuje jedna zasada: w stronę ostrożności wolno poprawić od razu,
// w każdą inną stronę trzeba dopytać. Możliwe polecenie zatrzymania w biegu daje odwracalną pauzę, nigdy koniec treningu.
import {plaski} from '../rdzen/tekst.mjs'
import {KONTRAKT_POLECENIA,decyzjaWBiegu} from '../rozmowa/rytual.mjs'
export const KONTRAKT_MOWY='wieslaw-po-mowie-v1',WAZNOSC_PYTANIA_MS=2*60000
const czysc=t=>plaski(String(t)).replace(/[.,!?;:„”"…]+/g,' ').replace(/\s+/g,' ').trim()
// Przeciągnięte głoski („stooop”) i słowo rozbite na dwa kawałki („pau za”) wracają do zwykłej postaci, tylko na potrzeby polecenia w biegu.
const DO_SKLEJENIA=['pauza','stop','stoj','przerwa','przerwij','zatrzymaj','koniec']
const wBieguZwykle=t=>{const s=t.replace(/([a-z])\1{2,}/g,'$1').split(' ');for(let i=0;i<s.length-1;i++)if(DO_SKLEJENIA.includes(s[i]+s[i+1])){s.splice(i,2,s[i]+s[i+1]);i--}return s.join(' ')}
const BOLI=/\b(?:woli|poli|moli|goli|bolli|boly)\b(?= (?:mnie|mi)\b)/
const POWAZNE=/\b(?:klat\w*|serc\w*|piers\w*|mostk\w*|oddech\w*|oddych\w*|zebr\w*)\b/
const CIALO=/\b(?:kolan\w*|nog\w*|stop\w*|lydk\w*|ud[oa]|udzie|biodr\w*|plec\w*|kregoslup\w*|glow\w*|brzuch\w*|zoladek|zoladk\w*|achilles\w*|kostk\w*|pachwin\w*|bark\w*|rami\w*|szyj\w*|kark\w*|piszczel\w*|posladek|posladk\w*|sciegn\w*|miesi\w*|bok\w*|kolk\w*)\b/
const INNE=[[/\bmglej\w*|\bmdlej\w*/,'mdleję'],[/\b(?:kuje|kluje|kloje)\b(?= (?:mnie|mi)\b)/,'kłuje']]
// Wariant zdania czytany przez strażnika dodatkowo, gdy oryginał niczego nie podniósł. Poprawia wyłącznie w stronę alarmu.
export function wariantOstrozny(tekst){
  let t=czysc(tekst),zm=false
  if(BOLI.test(t)&&POWAZNE.test(t)){t=t.replace(BOLI,'boli');zm=true}
  // Zmiana liczy się tylko wtedy, gdy słowo naprawdę było przekręcone, a nie różniło się samym ogonkiem.
  for(const [wz,na] of INNE){const m=t.match(wz);if(m&&m[0]!==plaski(na)){t=t.replace(wz,na);zm=true}}
  return zm?t:null
}
// Krótkie zdanie, w którym jedynym sygnałem jest przekręcone „boli” przy części ciała: pytamy, zanim cokolwiek ograniczymy.
export const niepewnyBol=tekst=>{const t=czysc(tekst);return BOLI.test(t)&&!POWAZNE.test(t)&&CIALO.test(t)&&t.split(' ').length<=5&&!INNE.some(([wz])=>wz.test(t))}
const STOP=/^(?:(?:no|to|dobra|okej|ok|prosze|wieslaw\w*|wiesiek|wiesiu|trenerze) )*(?:przerw\w*|zatrzym\w*|stuj|stoj|stop|pauz\w*|palz\w*|pałz\w*|koncz\w*|skoncz\w*|zakoncz\w*|wstrzym\w*)\b(?: (?:juz|teraz|ten|to|ta|te|trening\w*|bieg\w*|aktywnosc\w*|prosze|natychmiast|na chwile|sie|go|ja))*$/
// W biegu krótkie zdanie o jedną literę od słowa zatrzymania też daje pauzę: pominięte „stój” kosztuje więcej niż zbędna pauza.
const SLOWA_STOP=['przerwij','zatrzymaj','wstrzymaj','pauza','koniec','koncz','stop'],FILTR=/^(?:nie|juz|teraz|prosze|trening\w*|bieg\w*)$/
const odleglosc1=(a,b)=>{if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,r=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++r>1)return false;if(a.length>b.length)i++;else if(a.length<b.length)j++;else{i++;j++}}return r+(a.length-i)+(b.length-j)<=1}
const prawieStop=t=>{const s=t.split(' ');if(s.length>3||s[0]==='nie')return false;const w=s.filter(x=>!FILTR.test(x));return w.length===1&&w[0].length>=5&&SLOWA_STOP.some(x=>x.length>=5&&odleglosc1(w[0],x))}
const TAK=/^(?:tak|no tak|owszem|zgadza sie|dokladnie|wlasnie|no|mhm|boli|tak boli|potwierdzam)\b/,NIE=/^(?:nie|skad|zle|pomylka|nic)\b/
// Zwraca null albo {tresc,zamiar,polecenie?,zdrowie?} oraz zapisuje w rob.mowa pytanie czekające na odpowiedź.
// W biegu każde możliwe „stój” daje pauzę, a zaprzeczone wznowienie znaczy „nie biegnij”. Zbędna pauza kosztuje mniej niż pominięta.
const NIE_WZNAWIAJ=/\bnie (?:\w+ )?(?:kontynuuj\w*|wznawiaj\w*|wznow\w*|biegnij\w*|biegniemy|ruszaj\w*|startuj\w*|lecimy|jedziemy)\b|\bnie dalej\b/
const STOP_W_BIEGU=/\b(?:(?<!non )stop|zastopuj\w*|stopuj\w*|hamuj\w*|zahamuj\w*|wylacz\w*|starczy|wystarczy|dosc|stoj|stuj|staje|stajemy|stanac|pauz\w*|zapauz\w*|spauz\w*|palz\w*|przerw\w*|zatrzym\w*|wstrzym\w*|czekaj\w*|poczekaj\w*|zaczekaj\w*)\b/,PYTANIE_W_BIEGU=/\?|^(?:ile|jak|jaki|jaka|jakie|kiedy|czy|co|gdzie|ktor\w+)\b/
const WZNOWIENIE=/^(?:to |no |dobra |ok |okej |juz |teraz |mozesz |mozemy )*(?:(?:biegniemy|biegne|lecimy|lece|jedziemy|idziemy) )?dalej$|^(?:to |no |dobra |ok |okej |juz |teraz |mozesz |mozemy )*(?:wznow\w*|wznawia\w*|kontynuuj\w*|wracamy|ruszamy|ruszaj|startuj\w*)\b/
const PAUZA=powod=>({kontrakt:KONTRAKT_POLECENIA,polecenie:'pauza',powod,pewnosc:'niepewne',zmieniaPlan:false})
export function poMowie(tekst,{wBiegu=false,rob,zegar,zablokowany=false}){
  const t=czysc(tekst)
  if(wBiegu&&NIE_WZNAWIAJ.test(t)){rob.pauzaMowy=zegar();return {zamiar:'mowa-zatrzymanie',tresc:'Dobrze, nie wznawiam. Prowadzenie stoi, dopóki nie powiesz „biegniemy dalej”.',polecenie:PAUZA('zaprzeczone-wznowienie')}}
  // Przy aktywnej blokadzie zdrowotnej nie ma wznowienia głosem: prośba o wznowienie daje pauzę.
  if(wBiegu&&zablokowany&&(WZNOWIENIE.test(t)||/\b(?:dalej|wznow\w*|kontynuuj\w*|biegniemy|lecimy|ruszamy)\b/.test(t))){rob.pauzaMowy=zegar();return {zamiar:'mowa-zatrzymanie',tresc:'Po sygnale zdrowotnym nie wznawiam prowadzenia. Zatrzymaj się i zadbaj o siebie.',polecenie:PAUZA('blokada-zdrowotna')}}
  // Wznowienie po pauzie, którą sam ogłosiłem. Decyzja należy do biegnącego.
  if(wBiegu&&!zablokowany&&rob.pauzaMowy&&WZNOWIENIE.test(t)){
    rob.pauzaMowy=null
    return {zamiar:'mowa-wznowienie',tresc:'Dobrze, biegniemy dalej.',polecenie:{kontrakt:KONTRAKT_POLECENIA,polecenie:'wznow',powod:'decyzja-zawodnika',zmieniaPlan:false}}
  }
  if(BOLI.test(t)&&!POWAZNE.test(t)&&(CIALO.test(t)||/^(?:\w+ )?(?:woli|poli|moli|goli|bolli|boly) /.test(t)&&t.split(' ').length<=5)){
    const zdanie=t.replace(BOLI,'boli')
    rob.mowa={zdanie,od:zegar()};if(wBiegu)rob.pauzaMowy=zegar()
    return {zamiar:'mowa-dopytanie',zdrowie:true,tresc:(wBiegu?'Wstrzymuję prowadzenie. ':'')+'Nie jestem pewien, czy dobrze usłyszałem. Czy coś Cię boli? Powiedz „tak” albo „nie”.',
      ...(wBiegu?{polecenie:{kontrakt:KONTRAKT_POLECENIA,polecenie:'pauza',powod:'mozliwy-objaw',pewnosc:'niepewne',zmieniaPlan:false}}:{})}
  }
  const tb=wBiegu?wBieguZwykle(t):t
  if(STOP.test(t)||wBiegu&&(STOP.test(tb)||prawieStop(tb)||tb==='sto'||tb.split(' ').length<=3&&/\bstan$/.test(tb)||STOP_W_BIEGU.test(tb)&&!PYTANIE_W_BIEGU.test(tb))){
    // Pewne polecenie zawodnika („kończę”, „przerywam”) idzie zwykłą drogą, bez dopytywania.
    if(wBiegu&&decyzjaWBiegu(t))return null
    if(wBiegu)rob.pauzaMowy=zegar()
    if(wBiegu)return {zamiar:'mowa-zatrzymanie',tresc:'Wstrzymuję prowadzenie. Jeśli kończysz, powiedz „kończę”. Jeśli biegniesz dalej, powiedz „biegniemy dalej”.',
      polecenie:{kontrakt:KONTRAKT_POLECENIA,polecenie:'pauza',powod:'mozliwe-polecenie-zatrzymania',pewnosc:'niepewne',zmieniaPlan:false}}
    if(rob.studio||rob.oczek||!/\b(?:trening\w*|bieg\w*|aktywnosc\w*)\b/.test(t))return null
    return {zamiar:'mowa-dopytanie',tresc:'Nie prowadzę teraz treningu, więc nie mam czego przerywać. Jeśli biegniesz i chcesz przerwać, zatrzymaj się i wstrzymaj zapis w aplikacji. Czy coś się dzieje?'}
  }
  return null
}
// Odpowiedź na pytanie „czy coś Cię boli?”: 'tak' oddaje zdanie dla strażnika, 'nie' zamyka sprawę, wszystko inne idzie zwykłą drogą.
export function odpowiedzNaPytanie(tekst,{rob,zegar}){
  const m=rob.mowa;if(!m)return null
  rob.mowa=null
  if(zegar()-m.od>WAZNOSC_PYTANIA_MS)return null
  const t=czysc(tekst)
  if(TAK.test(t)&&t.split(' ').length<=4)return {zdanie:m.zdanie}
  if(NIE.test(t)&&t.split(' ').length<=7&&!/\bboli\b/.test(t.replace(/\bnie boli\b/,'')))return {tresc:'Dobrze, w takim razie niczego nie zmieniam.'+(rob.pauzaMowy?' Jeśli biegniesz dalej, powiedz „biegniemy dalej”.':' Powiedz jeszcze raz, o co chodziło, bo nie złapałem.')}
  return null
}
