// Wspólne kontrakty Wiesława dla całego ekosystemu (etap 5): okno w One, Wiesław Next, Smart Mirror, recepcja, World, Studio OS,
// głos i animacja, przyszły robot. Każda powierzchnia dostaje tę samą odpowiedź silnika i te same zasady; różni się tylko tym,
// co wolno na niej pokazać i powiedzieć. Ten plik niczego nie rysuje, nie mówi i niczego nie zapisuje: to czyste funkcje,
// które każdy klient może uruchomić u siebie albo dostać ich wynik z serwera. Szczegóły dla zespołów: czeslaw/KONTRAKTY.md.
import {komentarzWorld} from './lokalne.mjs'

export const WERSJA=1
const RODZAJE=['fakt','hipoteza','brak','rekomendacja','uwaga','granica'],ZRODLA=['lokalna','model','brak']
const napis=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max
const tylko=(o,...pola)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>pola.includes(k))

// 1. Koperta odpowiedzi: to, co wraca z polecenia „czeslaw”. Zwraca listę błędów; pusta znaczy, że odpowiedź trzyma kontrakt.
export function sprawdzOdpowiedz(o){
  const b=[]
  if(!tylko(o,'tresc','zrodlo','czesci','puenta','wstep','zdrowie','pilne','propozycja','world','ai','osoba','rozmowa'))return ['nieznane pole albo zły kształt']
  if(!napis(o.tresc,8000))b.push('tresc')
  if(!ZRODLA.includes(o.zrodlo))b.push('zrodlo')
  if(o.czesci!==undefined&&!(Array.isArray(o.czesci)&&o.czesci.length>0&&o.czesci.every(c=>tylko(c,'rodzaj','tekst')&&RODZAJE.includes(c.rodzaj)&&napis(c.tekst,2000))
    &&o.czesci.every((c,i)=>!i||RODZAJE.indexOf(c.rodzaj)>=RODZAJE.indexOf(o.czesci[i-1].rodzaj))))b.push('czesci')
  if(o.puenta!==undefined&&(!napis(o.puenta,200)||/\d/.test(o.puenta)||o.zdrowie===true||o.zrodlo!=='lokalna'))b.push('puenta')
  // Wstęp: jedno krótkie zdanie na otwarcie, bez liczb, tylko przy odpowiedzi z danych i nigdy przy zdrowiu.
  if(o.wstep!==undefined&&(!napis(o.wstep,80)||/\d/.test(o.wstep)||o.zdrowie===true||o.zrodlo!=='lokalna'))b.push('wstep')
  if(o.zdrowie!==undefined&&o.zdrowie!==true)b.push('zdrowie')
  // pilne: trzeba się zatrzymać teraz. Zawsze razem ze zdrowiem.
  if(o.pilne!==undefined&&!(o.pilne===true&&o.zdrowie===true))b.push('pilne')
  if(o.propozycja!==undefined&&!(tylko(o.propozycja,'id','opis')&&/^[0-9a-f]{32}$/.test(o.propozycja.id)&&napis(o.propozycja.opis,700)))b.push('propozycja')
  if(o.world!==undefined&&!(tylko(o.world,'metry','tempo','zrodlo')&&Number.isSafeInteger(o.world.metry)&&o.world.metry>0&&(o.world.tempo===null||Number.isFinite(o.world.tempo)&&o.world.tempo>0)&&['plan','domyslny'].includes(o.world.zrodlo)))b.push('world')
  if(o.ai!==undefined&&o.zrodlo!=='model')b.push('ai')
  // rozmowa: te same fakty powiedziane przez model (rozmowca.mjs). Zawsze obok treści One, nigdy zamiast niej, i nigdy przy zdrowiu ani propozycji.
  if(o.rozmowa!==undefined&&(!tylko(o.rozmowa,'tekst','ai')||!napis(o.rozmowa.tekst,900)||o.rozmowa.ai?.wygenerowane!==true||o.zrodlo!=='lokalna'||o.zdrowie===true||o.propozycja!==undefined))b.push('rozmowa')
  // osoba: o kim jest odpowiedź, gdy trener wymienił kogoś po imieniu w rozmowie o zespole.
  if(o.osoba!==undefined&&!napis(o.osoba,200))b.push('osoba')
  return b
}

// 2. Powierzchnie. prywatna: ekran jednej, zalogowanej osoby. Na wspólnej (lustro, recepcja, robot, głośnik w sali) nie pada nic,
// co dotyczy zdrowia, i nie zatwierdza się zmian: ktoś obok słyszy i widzi. osobowosci: kto może tam mówić.
export const POWIERZCHNIE=Object.freeze({
  'one':Object.freeze({nazwa:'Okno Wiesława w One',prywatna:true,ekran:true,glos:false,zdrowie:true,propozycje:true,puenta:true,osobowosci:['asystent','trener','recepcjonista']}),
  'next':Object.freeze({nazwa:'Wiesław Next',prywatna:true,ekran:true,glos:true,zdrowie:true,propozycje:true,puenta:true,osobowosci:['asystent','trener']}),
  'world':Object.freeze({nazwa:'World',prywatna:true,ekran:true,glos:true,zdrowie:false,propozycje:false,puenta:true,osobowosci:['komentator','asystent']}),
  'studio-os':Object.freeze({nazwa:'Studio OS',prywatna:true,ekran:true,glos:false,zdrowie:false,propozycje:true,puenta:false,osobowosci:['recepcjonista']}),
  'lustro':Object.freeze({nazwa:'Smart Mirror',prywatna:false,ekran:true,glos:true,zdrowie:false,propozycje:false,puenta:true,osobowosci:['asystent','komentator']}),
  'recepcja':Object.freeze({nazwa:'Recepcja',prywatna:false,ekran:true,glos:true,zdrowie:false,propozycje:false,puenta:false,osobowosci:['recepcjonista']}),
  'robot':Object.freeze({nazwa:'Robot',prywatna:false,ekran:false,glos:true,zdrowie:false,propozycje:false,puenta:true,osobowosci:['asystent','komentator','recepcjonista']})
})
export const NA_SWOIM_EKRANIE='To powiem Ci na Twoim ekranie.'
// Przy objawie, który każe się zatrzymać, samo odesłanie do telefonu byłoby niebezpieczne. Wspólny ekran mówi więc, co zrobić, bez nazwy objawu.
export const ZATRZYMAJ_SIE='Zatrzymaj się teraz i poproś o pomoc kogoś obok. W nagłym wypadku dzwoń pod 112. Resztę powiem na Twoim ekranie.'
// Odpowiedź dopasowana do powierzchni. Nie dodaje treści: może tylko ująć. Odpowiedź z danymi o zdrowiu na powierzchni, która ich
// nie nosi, zamienia się w jedno zdanie bez żadnej liczby. Propozycja zostaje jako informacja, bez numeru do zatwierdzenia.
export function dlaPowierzchni(odpowiedz,powierzchnia){
  const p=Object.hasOwn(POWIERZCHNIE,powierzchnia)?POWIERZCHNIE[powierzchnia]:null
  if(!p||sprawdzOdpowiedz(odpowiedz).length)return null
  if(odpowiedz.zdrowie&&!p.zdrowie)return {tresc:odpowiedz.pilne?ZATRZYMAJ_SIE:NA_SWOIM_EKRANIE,zrodlo:'brak'}
  const {puenta,propozycja,ai,osoba,rozmowa,...reszta}=odpowiedz
  // Tekst modelu poza prywatnym ekranem nie wychodzi: oznaczenie „wygenerowane przez model” musi być widoczne, a głos go nie niesie.
  if(odpowiedz.zrodlo==='model'&&!p.prywatna)return {tresc:NA_SWOIM_EKRANIE,zrodlo:'brak'}
  return {...reszta,...(ai?{ai}:{}),...(rozmowa&&p.prywatna?{rozmowa}:{}),...(puenta&&p.puenta?{puenta}:{}),...(propozycja&&p.propozycje?{propozycja}:{}),...(osoba&&p.prywatna?{osoba}:{})}
}

// 3. Kontrakt wizualny (Astra Cloud II): stan postaci z zamkniętych list. Animacja i głos nie interpretują tekstu, tylko ten stan.
// Robot dostaje dokładnie to samo. Żaden stan nie uruchamia ruchu w stronę człowieka ani działania w świecie.
export const NASTROJE=Object.freeze(['neutralny','radosny','powazny','zamyslony']),GESTY=Object.freeze(['brak','kciuk','wskazanie','namysl','rozlozone-rece'])
// emocja: stan z kontraktu emocji (wieslaw.mjs, dla Klaudiusza V). Gdy odpowiedź została na tej powierzchni ukryta, postać jest neutralna:
// z samej miny nie może wynikać, że rozmowa dotyczyła zdrowia albo trudnej chwili.
const NEUTRALNA=Object.freeze({emotion:'neutral',intensity:.3,gesture:'none',speechStyle:'friendly',humor:false,pauseBeforeMs:200})
export function prezentacja(odpowiedz,powierzchnia='one',emocja=null){
  const o=dlaPowierzchni(odpowiedz,powierzchnia),p=POWIERZCHNIE[powierzchnia]
  if(!o)return null
  const ukryta=o.tresc!==odpowiedz.tresc
  const rodzaje=(o.czesci??[]).map(c=>c.rodzaj),powazna=odpowiedz.zdrowie===true||rodzaje.includes('hipoteza')&&rodzaje.includes('uwaga')
  const nastroj=o.zrodlo==='brak'?'zamyslony':powazna?'powazny':o.puenta?'radosny':'neutralny'
  const gest=o.zrodlo==='brak'?'rozlozone-rece':o.propozycja?'wskazanie':o.puenta?'kciuk':rodzaje.includes('hipoteza')?'namysl':'brak'
  // Co powiedzieć na głos: na wspólnej powierzchni tylko fakty i rekomendacje, bez hipotez o człowieku. Najwyżej 400 znaków.
  const doMowy=p.glos?(o.czesci?o.czesci.filter(c=>p.prywatna||c.rodzaj==='fakt'||c.rodzaj==='rekomendacja').map(c=>c.tekst).join(' '):o.tresc):null
  return {wersja:WERSJA,powierzchnia,nastroj,gest,akcent:rodzaje.includes('hipoteza')?'hipoteza':rodzaje[0]??null,
    etykiety:[...new Set(rodzaje)],zrodlo:o.zrodlo,...(emocja?{emocja:ukryta||!p.prywatna&&odpowiedz.zdrowie===true?NEUTRALNA:emocja}:{}),mowa:doMowy?{tekst:doMowy.slice(0,400),przerywalna:true}:null,
    ekran:p.ekran?{tresc:o.tresc,...(o.czesci?{czesci:o.czesci}:{}),...(o.wstep?{wstep:o.wstep}:{}),...(o.puenta?{puenta:o.puenta}:{}),...(o.propozycja?{propozycja:o.propozycja}:{})}:null}
}

// 4. Komunikacja podczas treningu (Astra Cloud I i III: World, bieżnia, sala). Klient wysyła zdarzenie z trasy, Wiesław odpowiada
// jednym krótkim zdaniem albo milczy. Żadnych danych osoby poza liczbami z tej sesji, żadnych ocen zdrowia, żadnych poleceń „przyspiesz”
// ponad cel, który ustawił człowiek. Odstęp między komunikatami pilnuje stan sesji trzymany przez klienta.
export const ZDARZENIA=Object.freeze(['start','postep','meta','stop']),MIN_ODSTEP=60,MAX_ZNAKOW=140
const TOLERANCJA=.03
export function komunikatTreningowy(z,stan={}){
  if(!tylko(z,'zrodlo','zdarzenie','metry','sekundy','cel')||!['world','bieznia','sala'].includes(z.zrodlo))return null
  if(z.cel!==undefined&&z.cel!==null&&!(tylko(z.cel,'metry','tempo')&&(z.cel.metry==null||Number.isFinite(z.cel.metry)&&z.cel.metry>0)&&(z.cel.tempo==null||Number.isFinite(z.cel.tempo)&&z.cel.tempo>0)))return null
  const tekst=komentarzWorld({zdarzenie:z.zdarzenie,metry:z.metry,sekundy:z.sekundy})
  if(!tekst)return null
  const ostatnio=Number.isFinite(stan.ostatnio)?stan.ostatnio:-Infinity
  // Start, meta i stop mówimy zawsze. Postęp najwyżej raz na minutę czasu sesji.
  if(z.zdarzenie==='postep'&&z.sekundy-ostatnio<MIN_ODSTEP)return {tekst:null,stan:{ostatnio}}
  let zdanie=tekst
  if(z.zdarzenie==='postep'&&z.cel?.tempo&&z.metry>=200&&z.sekundy>0){
    const tempo=z.sekundy*1000/z.metry,r=(tempo-z.cel.tempo)/z.cel.tempo,mmss=x=>{const s=Math.round(x);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
    zdanie='Tempo '+mmss(tempo)+', plan '+mmss(z.cel.tempo)+'. '+(Math.abs(r)<=TOLERANCJA?'Równo. Tak trzymaj.':r>0?'Jesteś wolniej od planu.':'Jesteś szybciej od planu. Pilnuj, żeby starczyło na koniec.')
  }
  if(z.zdarzenie==='postep'&&z.cel?.metry&&z.metry<z.cel.metry&&z.cel.metry-z.metry<=500)zdanie='Ostatnie '+Math.round(z.cel.metry-z.metry)+' metrów.'
  return {tekst:zdanie.slice(0,MAX_ZNAKOW),priorytet:z.zdarzenie==='postep'?'niski':'wysoki',przerywalny:z.zdarzenie==='postep',stan:{ostatnio:z.zdarzenie==='postep'?z.sekundy:ostatnio}}
}
