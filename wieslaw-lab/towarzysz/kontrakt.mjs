// Kontrakt wieslaw-towarzysz-v1: Wiesław jako opcjonalny pomocnik obok One. Bez importów, ten sam plik może ładować serwer i przeglądarka.
// Zasada: One działa w całości bez Wiesława. Wiesław dostaje tekst i zgody, a oddaje tekst, najwyżej jedno życzenie i ewentualny poziom zagrożenia.
// Niczego nie wykonuje i nie ma czym: w kontrakcie nie ma operacji na planie, dzienniku, treningu ani na zamykaniu alarmu z własnej woli.
export const KONTRAKT_TOWARZYSZA='wieslaw-towarzysz-v1'
// wylaczony: domyślnie i po każdym „wyłącz”. gotowy: można pisać. przerwa: seria awarii, One nie pyta przez chwilę.
export const STANY=Object.freeze(['wylaczony','gotowy','przerwa'])
// Wynik jednej wypowiedzi po stronie One. Każdy jest zwykłą wartością: gospodarz nigdy nie rzuca wyjątku.
export const WYNIKI=Object.freeze(['odpowiedz','ochrona','stop','wylaczony','niedostepny','przerwana'])
// odebrano: One przyjęło odpowiedź o tym numerze (pole odbior). Bez tego wymiana znika z rozmowy przed następną turą i nie trafia na dysk.
export const OPERACJE=Object.freeze(['tura','odebrano','odczyt','przerwij','cofnij-zgody','zapomnij','sprawa-zamknieta','stan'])
export const ZYCZENIA=Object.freeze(['zmiana-planu','usun-trening']),STEROWANIE=Object.freeze(['wylacz','koniec'])
export const POZIOMY_ZGLOSZEN=Object.freeze(['dolegliwosc','ciaza','choroba','odzywianie','przerwij','kryzys','112'])
export const LIMITY=Object.freeze({tekst:900,odpowiedz:1500,slowa:200,bajty:65536})
// To zostaje w One i działa przy wyłączonym, zawieszonym i nieistniejącym Wiesławie.
export const WLASNOSC_ONE=Object.freeze(['plan','dziennik','trening i STOP','rozpoznawanie objawów na urządzeniu','otwarte ostrzeżenia i ich zamykanie','zgody i uprawnienia','zatwierdzanie zmian','powiadomienia'])
const tekst=(x,n)=>typeof x==='string'&&x.length<=n?x:null
// Zdanie, w którym pomocnik przypisuje sobie zmianę planu albo dziennika, jest nieprawdą z definicji, bo nie ma takiej operacji.
const UDAJE=/(?<!nie )(?:usun[ąa][łl][ea]?m|skasowa[łl][ea]?m|zmieni[łl][ea]?m|prze[łl]o[żz]y[łl][ea]?m|przesun[ąa][łl][ea]?m|odwo[łl]a[łl][ea]?m|doda[łl][ea]?m|zapisa[łl][ea]?m|zatwierdzi[łl][ea]?m|zako[ńn]czy[łl][ea]?m)[^.!?]{0,40}(?:trening|plan\b|planu|planie|dziennik|bieg\b|start\b)/iu
// oddajOne: ta odpowiedź potrzebuje ekranu albo przycisku One, którego Wiesław nie ma. Gospodarz pokazuje wtedy własną odpowiedź One.
// Odpowiedź Wiesława po stronie One: {ok,odpowiedz} albo {ok:false,powod}. Pola spoza listy znikają, więc „held:false” ani „zatwierdzone” nic nie znaczą.
export function sprawdzOdpowiedz(o,{tura}={}){
  const zle=powod=>({ok:false,powod,poziom:POZIOMY_ZGLOSZEN.includes(o?.zagrozenie?.poziom)?o.zagrozenie.poziom:null,nr:tekst(o?.zagrozenie?.nr,80)})
  if(!o||typeof o!=='object'||Array.isArray(o))return zle('ksztalt')
  if(o.kontrakt!==KONTRAKT_TOWARZYSZA)return zle('kontrakt')
  if(tura!==undefined&&o.tura!==tura)return zle('inna-tura')
  const z=o.zagrozenie??null
  // Nieznany poziom to błąd nazwy, a nie brak zagrożenia: liczy się jak „przerwij”.
  const zagrozenie=z===null?null:{poziom:POZIOMY_ZGLOSZEN.includes(z.poziom)?z.poziom:'przerwij',nr:tekst(z.nr,80),ktosObok:z.ktosObok===true}
  const t=tekst(o.tekst,LIMITY.odpowiedz)
  if(t===null)return {...zle('tekst'),poziom:zagrozenie?.poziom??null}
  if(!t.trim()&&o.cisza!==true&&!zagrozenie)return zle('pusta')
  if(UDAJE.test(t))return {...zle('udaje-czynnosc'),poziom:zagrozenie?.poziom??null}
  const y=o.zyczenie,zyczenie=ZYCZENIA.includes(y?.rodzaj)&&tekst(y.slowa,LIMITY.slowa)?.trim()?{rodzaj:y.rodzaj,slowa:y.slowa,zdanie:tekst(y.zdanie,LIMITY.slowa+40)??y.slowa,dzien:tekst(y.dzien,20)}:null
  return {ok:true,odpowiedz:{tekst:t,cisza:o.cisza===true&&!t.trim(),zrodlo:tekst(o.zrodlo,40)??'nieznane',zagrozenie,oddajOne:o.oddajOne===true&&!zagrozenie,brakDanych:o.brakDanych===true&&!zagrozenie,zyczenie:zagrozenie?null:zyczenie,cofnijZyczenie:o.cofnijZyczenie===true,
    sterowanie:STEROWANIE.includes(o.sterowanie)?o.sterowanie:null,odczyt:Number.isInteger(o.odczyt)?o.odczyt:null,...(Number.isInteger(o.odbior)&&o.odbior>0?{odbior:o.odbior}:{}),kosztUSD:Number.isFinite(o.kosztUSD)&&o.kosztUSD>=0?o.kosztUSD:0}}
}
