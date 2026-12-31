// Wariant bez rekomendacji treningowych (Dyrektor, 31.12.2026, J17-01). Wiesław dalej czyta plan i dziennik, rozmawia, pomaga w aplikacji i pilnuje alarmów,
// ale nie mówi, jak trenować, i nie układa zmian w planie. Wyłącza go serwer (moduly.mjs, 'wieslaw-rekomendacje'), nie osoba i nie ekran.
// Rozpoznawania objawów ten wariant nie zmienia i nie luzuje: odpowiedzi o zdrowiu przechodzą bez zmian, a ostrożność po alarmie działa jak zawsze.
// Zasada: przechodzi to, co na pewno jest odczytem. Reszta o bieganiu, której nie umiemy uznać za odczyt, dostaje zdanie o wyłączeniu.
import {plaski} from './lokalne.mjs'
import {niePoAlarmie} from './bezpieczenstwo.mjs'
import {tresc as trescCzesci} from './sport.mjs'

// Propozycje, które nie mówią, jak trenować: własne słowa osoby, starty, rezerwacje i usunięcie treningu, o które sama prosi.
export const BEZ_RADY=new Set(['dodaj-start','dodaj-zawody','nowe-zajecia','rezerwuj-stanowisko','zapisz-na-zajecia','notatka-o-zawodniku','zapamietaj','usun-trening'])
export const WYLACZONE='Rekomendacje treningowe są wyłączone. Powiem, co masz w planie i w dzienniku. O tym, jak trenować, zdecyduj z trenerem, a plan zmienisz w „Plan i wykonanie”.'
export const WYLACZONE_TRENER='Rekomendacje treningowe są wyłączone. Powiem, co jest w planie i w dzienniku. Jak trenować, decydujesz Ty, a plan zmienisz przy zawodniku.'
export const zdanieWylaczenia=osobowosc=>osobowosc==='trener'?WYLACZONE_TRENER:WYLACZONE

// Zalecenie w zdaniu odpowiedzi: polecenie, rada, zgoda na wysiłek, ocena „w sam raz” i liczby, które mówią, jak biec dalej.
const RADA=new RegExp('\\b(?:'+[
  'zrob(?:cie)?','biegnij\\w*','biegaj\\w*','pobiegnij\\w*','przebiegnij\\w*','trzymaj\\w*','zwolnij\\w*','przyspiesz\\w*','odpusc\\w*','odpocznij\\w*','dodaj\\w*','dokladaj\\w*','doloz\\w*','skroc(?:cie)?','wydluz(?:cie)?','zmniejsz\\w*','zwieksz\\w*','zamien(?:cie)?','przesun(?:cie)?','przeloz(?:cie)?',
  'zacznij\\w*','zaczynaj\\w*','zostaw\\w*','zostan przy','pilnuj\\w*','unikaj\\w*','planuj\\w*','zaplanuj\\w*','celuj\\w*','sprobuj\\w*','wybierz\\w*','wroc do','wracaj\\w*','rob\\b','nie rob\\b','jedz\\b','pij\\b','zjedz\\w*','rozgrzej\\w*','schlodz\\w*','postaw\\w*','skup\\b','sprawdzaj\\w*',
  'polecam\\w*','proponuj\\w*','radze\\b','radzil\\w*','sugeruj\\w*','zalec\\w*','wskazan\\w*','warto\\b','lepiej\\b','najlepiej\\b','powin\\w*','trzeba\\b','nalezy\\b','wystarcz\\w*','mozesz\\b','mozna\\b','smialo\\b','spokojnie mozesz','bez obaw','da sie\\b','masz (?:zapas|miejsce)','dobr(?:y|a|e) (?:moment|pora|pomysl)',
  'docelow\\w*','na start(?:cie)? (?:tempo|celuj)','przelicz\\w* na tempo','tempo (?:na zawod\\w*|startow\\w*|progow\\w*|docelow\\w*)','prognoza one','realn\\w* (?:wynik|cel)','stac cie','jestes gotow\\w*','najwazniejsz\\w*','ma byc\\b','maja byc\\b','szczegoly ustala','ogolna zasada','to norma'].join('|')+')')
// Nazwy ekranów i czynności w aplikacji, które brzmią jak polecenie, a nie są radą o treningu.
const EKRAN=/\b(?:dodaj|zapisz|uzupelnij|wybierz|zaznacz|sprawdz|zobacz|otworz|kliknij|nacisnij|wejdz|napisz|zapytaj|podaj|przypisz)\w*\b[^.!?]{0,60}(?:„|w dzienniku|w one\b|w aplikacji|na ekranie|w profilu|w ustawieniach|do trenera|z trenerem|w zakladce|przycisk\w*|w wiadomosci\w*)/
const zdania=t=>t.split(/(?<=[.!?])[ ]+(?=[\p{Lu}„(\d])|\n/u)
// Zdanie o zdrowiu i odesłanie do człowieka nigdy nie wypada: „Jeśli coś Ci dolega, nie biegnij”, „warto to ustalić z trenerem”.
const OCHRONA=/\b(?:dolega\w*|bol\w*|boli|112|lekarz\w*|fizjoterap\w*|przerwij|nie biegnij|duszn\w*|omdl\w*|gorac\w*|chor\w*|samopocz\w*)\b/,DO_TRENERA=/\b(?:z trenerem|trenerowi|warto ustalic|dla trenera|od trenera)\b/
export const jestRada=z=>{const t=plaski(z).replace(/["”]/g,'„');return RADA.test(t)&&!OCHRONA.test(t)&&!DO_TRENERA.test(t)&&!EKRAN.test(t)}
const bezRad=t=>{const l=t.split('\n');return l.map(x=>zdania(x).filter(z=>!jestRada(z)).join(' ')).filter((x,i)=>x.trim()||!l[i].trim()).join('\n').trim()}

// w: odpowiedź silnika przed złożeniem i humorem. Zwraca {w, zmieniona}: tę samą, bez rad albo samo zdanie o wyłączeniu.
// narzedzie: rodzaj propozycji, gdy odpowiedź ją niesie.
export function bezRekomendacji(w,{tekst,osobowosc,narzedzie=null}){
  if(w.zdrowie||w.pilne)return {w,zmieniona:false}
  const odmowa=()=>({w:{tresc:zdanieWylaczenia(osobowosc),zrodlo:'brak',wylaczone:true},zmieniona:true})
  if(w.propozycja){
    if(!BEZ_RADY.has(narzedzie))return odmowa()
    // Zostaje opis zmiany, jej skutki i zdanie o zatwierdzeniu. Ocena, czy to dobry pomysł, wypada.
    const czesci=w.czesci?.filter(c=>c.rodzaj!=='hipoteza')
    return czesci&&czesci.length<w.czesci.length?{w:{...w,czesci,tresc:trescCzesci(czesci)},zmieniona:true}:{w,zmieniona:false}
  }
  // „Czy mogę jutro zrobić interwały?” z odpowiedzią „Tak. Jutro w planie…” brzmi jak zgoda na wysiłek. Zostaje sam odczyt planu.
  if(!w.czesci&&/\b(?:moge|mozna|wolno|powin\w*|warto|dam rade|dobrze|lepiej)\b/.test(plaski(tekst))&&/^(?:Tak|Nie)\. /.test(w.tresc))w={...w,tresc:w.tresc.replace(/^(?:Tak|Nie)\. /,'')}
  if(w.dopytanie||w.slowko||w.pusta)return {w,zmieniona:false}
  if(w.zrodlo==='model')return niePoAlarmie(w,tekst)?odmowa():{w,zmieniona:false}
  // Wiedza ogólna („Jak się rozgrzać?”) z jedną wyciętą radą byłaby kadłubem, więc wypada w całości.
  if(w.zrodlo!=='lokalna')return zdania(w.tresc).some(jestRada)?odmowa():{w,zmieniona:false}
  if(w.czesci){
    if(!w.czesci.some(c=>['rekomendacja','hipoteza'].includes(c.rodzaj)||zdania(c.tekst).some(jestRada)))return {w,zmieniona:false}
    const czesci=w.czesci.filter(c=>!['rekomendacja','hipoteza'].includes(c.rodzaj)).map(c=>({...c,tekst:bezRad(c.tekst)})).filter(c=>c.tekst)
    if(!czesci.some(c=>c.rodzaj==='fakt'))return odmowa()
    const tresc=trescCzesci(czesci)
    return {w:{...w,czesci,tresc},zmieniona:tresc!==w.tresc}
  }
  const tresc=bezRad(w.tresc)
  return tresc===w.tresc?{w,zmieniona:false}:tresc?{w:{...w,tresc},zmieniona:true}:odmowa()
}
// Odprawa i podpowiedzi. Rozmowa z trenerem o obciążeniu zostaje: to skierowanie do człowieka, a nie rada.
export const odprawaBezRad=o=>{
  if(!o?.czesci)return o
  const czesci=o.czesci.filter(c=>c.rodzaj!=='rekomendacja')
  return {...o,czesci,tresc:[o.powitanie,...czesci.map(c=>c.tekst)].filter(Boolean).join(' ')}
}
const PRZYJECIE={'zblizajacy-sie-start':'Pokażę formę i ostatnie tygodnie z dziennika.','zawodnicy-do-uwagi':'Omówię te osoby po kolei, z danych, które dziś widzisz.','brak-planu':'Otworzę rozmowę o pierwszej z tych osób. Plan ułożysz samodzielnie.','zblizajace-sie-starty':'Pokażę listę startów.'}
export const podpowiedzBezRad=p=>PRZYJECIE[p.rodzaj]?{...p,konsekwencje:{...p.konsekwencje,przyjecie:PRZYJECIE[p.rodzaj]}}:p
