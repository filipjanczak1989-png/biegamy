// Stan postaci: jedyne miejsce, w którym zdarzenie w aplikacji zamienia się w to, co pokazuje Wiesław (INTEGRACJA-ALIVE.md, część 4).
// Czyste funkcje. Nie czytają treści odpowiedzi ani danych osoby, tylko kształt odpowiedzi i nazwę zdarzenia. Postać dostaje sam stan.
export const WERSJA_STANOW=1
export const STANY=Object.freeze(['spoczynek','powitanie','sluchanie','namysl','mowienie','wyjasnianie','motywowanie','radosc','gratulacje','troska','ostrzezenie','pozegnanie'])
// Kto nie ma portretu danego stanu, pokazuje najbliższy. Na końcu każdej drogi jest spoczynek.
export const ZASTEPSTWA=Object.freeze({powitanie:'radosc',sluchanie:'spoczynek',namysl:'sluchanie',mowienie:'spoczynek',wyjasnianie:'mowienie',motywowanie:'radosc',radosc:'spoczynek',gratulacje:'radosc',troska:'sluchanie',ostrzezenie:'namysl',pozegnanie:'powitanie'})
export function najblizszy(stan,jest){
  for(let s=STANY.includes(stan)?stan:'spoczynek',i=0;i<STANY.length;i++){
    if(jest(s))return s
    s=ZASTEPSTWA[s]??'spoczynek'
  }
  return null
}
// Ekran, który widzi ktoś obok. Z twarzy nie może wyczytać, że odpowiedź dotyczyła zdrowia albo ostrzeżenia.
export const WSPOLNE=Object.freeze(['lustro','recepcja','robot'])
export const naPowierzchni=(stan,powierzchnia='one')=>!STANY.includes(stan)?'spoczynek':WSPOLNE.includes(powierzchnia)&&['troska','ostrzezenie'].includes(stan)?'namysl':stan

// Jeden kontrakt emocji: silnik mówi, co czuje Wiesław (WIESLAW-EMOCJE.md), a tu emocja dostaje jeden z naszych dwunastu stanów.
export const Z_EMOCJI=Object.freeze({neutral:'mowienie',listening:'sluchanie',thinking:'namysl',smiling:'radosc',amused:'radosc',proud:'radosc',celebrating:'gratulacje',concerned:'troska',serious:'ostrzezenie',explaining:'wyjasnianie',motivating:'motywowanie',surprised:'radosc'})
// Odpowiedź z silnika (koperta z KONTRAKTY.md). Kolejność ma znaczenie: objaw, który każe się zatrzymać, i zdrowie wygrywają ze wszystkim,
// a brak wiedzy z uśmiechem. Bez emocji rozstrzyga kształt odpowiedzi: ostrzeżenie to odpowiedź, która od uwagi się zaczyna.
// Uwaga na końcu zwykłego zestawienia jest jego częścią.
export function stanOdpowiedzi(o,powierzchnia='one'){
  const rodzaje=(Array.isArray(o?.czesci)?o.czesci:[]).map(c=>c?.rodzaj)
  const e=o?.prezentacja?.emocja?.emotion,emocja=typeof e==='string'&&Object.hasOwn(Z_EMOCJI,e)&&e!=='neutral'?Z_EMOCJI[e]:null
  // Pilne bywa także to, że ktoś nie chce żyć. Wtedy twarz jest zatroskana, a nie ostrzegawcza.
  const stan=o?.pilne===true?emocja==='troska'?emocja:'ostrzezenie':o?.zdrowie===true?emocja==='ostrzezenie'?emocja:'troska':emocja?emocja:!o||o.zrodlo==='brak'?'namysl':rodzaje[0]==='uwaga'?'ostrzezenie':o.propozycja||o.world?'wyjasnianie':o.puenta?'radosc':rodzaje.length?'wyjasnianie':'mowienie'
  return naPowierzchni(stan,powierzchnia)
}
// Rozmowa: co się właśnie dzieje w oknie. Błąd połączenia nie jest miną: postać wraca do spoczynku, a o błędzie mówi tekst.
const ROZMOWA={otwarcie:'powitanie',pisze:'sluchanie',czeka:'namysl',cisza:'spoczynek',blad:'spoczynek',koniec:'pozegnanie',zatwierdzono:'radosc',odrzucono:'spoczynek'}
export const stanRozmowy=(faza,odpowiedz=null,powierzchnia='one')=>faza==='odpowiedz'?stanOdpowiedzi(odpowiedz,powierzchnia):naPowierzchni(ROZMOWA[faza]??'spoczynek',powierzchnia)
// Trening w World i na sali. Zdarzenia: start.mjs („czeslaw:world”) i komunikaty treningowe.
const TRENING={start:'motywowanie',wznowienie:'motywowanie',etap:'wyjasnianie',zapowiedz:'wyjasnianie',rozwidlenie:'wyjasnianie',tempo:'mowienie',postep:'motywowanie',brama:'radosc',odcinek:'radosc',cel:'radosc',rekord:'gratulacje',meta:'gratulacje',pauza:'sluchanie',sygnal:'ostrzezenie',stop:'pozegnanie'}
export const stanTreningu=(zdarzenie,powierzchnia='world')=>naPowierzchni(TRENING[zdarzenie]??'spoczynek',powierzchnia)
// Centrum dnia zawodnika i pulpit trenera. Wynika z tego, co i tak stoi na ekranie, więc obraz nigdy nie mówi więcej niż tekst.
export const stanDnia=({pierwszyRaz=false,treningi=0,wykonane=0,rekord=false}={})=>rekord?'gratulacje':pierwszyRaz?'powitanie':treningi&&wykonane>=treningi?'radosc':treningi?'motywowanie':'spoczynek'
export const stanZespolu=({pierwszyRaz=false,uwagi=0,osob=0}={})=>pierwszyRaz?'powitanie':uwagi?'wyjasnianie':osob?'radosc':'spoczynek'
// Sytuacja, którą Wiesław sam zauważył (proaktywny.mjs). O obciążeniu i o braku danych nie mówi z uśmiechem.
const SYTUACJE={'rozmowa-o-obciazeniu':'troska','przypomnienie-o-treningu':'motywowanie','zblizajacy-sie-start':'motywowanie','rekord':'gratulacje','podsumowanie-tygodnia':'radosc','zmiana-regularnosci':'wyjasnianie','niepelne-dane':'wyjasnianie','brak-odczucia':'sluchanie',
  'zawodnicy-do-uwagi':'wyjasnianie','zalegle-odpowiedzi':'sluchanie','pominiete-treningi':'wyjasnianie','brak-planu':'wyjasnianie','zblizajace-sie-starty':'motywowanie'}
export const stanSytuacji=(rodzaj,powierzchnia='one')=>naPowierzchni(Object.hasOwn(SYTUACJE,rodzaj)?SYTUACJE[rodzaj]:'spoczynek',powierzchnia)
// Jak długo stan ma trwać, zanim postać wróci do spoczynku. Gest jest jednorazowy, a mówienie trwa mniej więcej tyle, ile czytanie. null: do następnego zdarzenia.
export function ileTrwa(stan,znakow=0){
  if(['spoczynek','sluchanie','namysl'].includes(stan))return null
  if(['powitanie','pozegnanie'].includes(stan))return 2600
  return Math.min(14000,Math.max(3200,Math.round((Number.isFinite(znakow)?Math.max(0,znakow):0)*55)))
}

// Wariant postaci dla sprzętu. klatka: zmierzona mediana czasu klatki w ms, gdy ekran już coś narysował.
export const WARIANTY=Object.freeze(['full','lite','static','text'])
export function wariant({wybor='auto',jest={},ograniczony=false,oszczedzanie=false,rozmiar=160,karta=null,rdzenie=0,pamiec=0,klatka=null}={}){
  const drabina=WARIANTY.filter(w=>w==='text'||jest[w])
  const od=w=>drabina[Math.max(0,drabina.findIndex(x=>WARIANTY.indexOf(x)>=WARIANTY.indexOf(w)))]
  if(WARIANTY.includes(wybor))return od(wybor)
  if(ograniczony||oszczedzanie||rozmiar<96)return od('static')
  // Full tylko tam, gdzie obraz liczy prawdziwa karta i starcza zapasu. Brak wiedzy o sprzęcie to nie zapas.
  const mocny=typeof karta==='string'&&karta.length>0&&!/swiftshader|llvmpipe|software|basic render|uhd graphics 6[01]\d|uhd 6[01]\d|hd graphics/i.test(karta)&&rdzenie>=4&&pamiec>=8
  const prog={full:26,lite:40}
  let w=od(mocny?'full':'lite')
  while(klatka!==null&&prog[w]&&klatka>prog[w])w=od(WARIANTY[WARIANTY.indexOf(w)+1])
  return w
}
