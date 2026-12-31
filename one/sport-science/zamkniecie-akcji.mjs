// Klasyfikacja akcji po zamknięciu: ogłoszony wynik na zawsze, każda korekta jako nowa wersja z przyczyną, datą i autorem. Specyfikacja: ZASADY-FAIR-PLAY.md, punkt 7.
// Czyste funkcje bez zapisu. Dotyczy kilometrów i miejsc; odznak, medali i kamieni akcji nie dotyka.
import {ranking,porownajRankingi} from './zasady-wysilku.mjs'
export const ODMOWY=Object.freeze({zamrozona:'wyniki tej akcji są zamrożone',zabrania:'regulamin akcji zabrania przeliczania',niesprawdzony:'najpierw trzeba sprawdzić regulamin akcji',wpis:'korekta wymaga przyczyny, daty i autora',kolejnosc:'data korekty jest wcześniejsza niż poprzednia',odwolanie:'nie ma takiego otwartego odwołania'})
const odmow=k=>{throw Object.assign(Error(ODMOWY[k]),{powod:k})},tekst=x=>typeof x==='string'&&x.trim().length>0
const wpis=(a,w)=>{if(!w||!tekst(w.przyczyna)||!tekst(w.autor)||!Number.isSafeInteger(w.data))odmow('wpis');if(w.data<a.dziennik.at(-1).data)odmow('kolejnosc');return {przyczyna:w.przyczyna.trim(),autor:w.autor.trim(),data:w.data}}
const kopia=x=>structuredClone(x)
// ogloszony: ranking w chwili zamknięcia. regulamin: 'pozwala' | 'zabrania' | 'niesprawdzony'.
export const zamknij=({nazwa,zamrozona=false,regulamin='niesprawdzony'},ogloszony,data)=>({nazwa,zamrozona,regulamin,wersje:[{nr:0,ranking:kopia(ogloszony)}],odwolania:[],dziennik:[{typ:'ogłoszenie',wersja:0,przyczyna:'zamknięcie akcji',autor:'organizator',data}]})
export const obowiazuje=a=>a.wersje.at(-1).ranking
export function czyPrzeliczac(a){return a.zamrozona?'zamrozona':a.regulamin!=='pozwala'?a.regulamin:null}
// wyniki: [{id,metry}] policzone od nowa, już bez pomiarów do wyjaśnienia. Zwraca nową akcję; bez różnicy zwraca tę samą.
export function przelicz(a,wyniki,w){
  const o=czyPrzeliczac(a);if(o)odmow(o)
  const kto=wpis(a,w),nowy=ranking(wyniki.map(({id,metry})=>({id,metry}))),r=porownajRankingi(obowiazuje(a),nowy);if(!r.zmiany.length)return a
  const nr=a.wersje.length;return {...a,wersje:[...a.wersje,{nr,ranking:nowy}],dziennik:[...a.dziennik,{typ:'przeliczenie',wersja:nr,...kto,zmiany:r.zmiany}]}
}
// Odwołanie składa uczestnik, rozpatruje organizator. Samo odwołanie nie zmienia wyniku. Uwzględnione pomiary zwraca zgody(a) i dopiero przelicz() daje nową wersję.
export function odwolaj(a,{osoba,pomiar},w){const kto=wpis(a,w),nr=a.odwolania.length+1;return {...a,odwolania:[...a.odwolania,{nr,osoba,pomiar,stan:'złożone'}],dziennik:[...a.dziennik,{typ:'odwołanie',nr,osoba,pomiar,...kto}]}}
export function rozpatrz(a,nr,uwzglednione,w){
  const o=a.odwolania.find(x=>x.nr===nr&&x.stan==='złożone');if(!o)odmow('odwolanie');if(uwzglednione&&czyPrzeliczac(a))odmow(czyPrzeliczac(a))
  const kto=wpis(a,w),stan=uwzglednione?'uwzględnione':'odrzucone';return {...a,odwolania:a.odwolania.map(x=>x===o?{...o,stan}:x),dziennik:[...a.dziennik,{typ:'decyzja',nr,osoba:o.osoba,pomiar:o.pomiar,stan,...kto}]}
}
export const zgody=a=>new Set(a.odwolania.filter(o=>o.stan==='uwzględnione').map(o=>o.pomiar))
export const kontraktZamkniecia=()=>({kontrakt:'biegamy-zamkniecie-akcji-v1',modul:'zamkniecie-akcji.mjs',kolejnosc:['1. zamknij(akcja, ogłoszony ranking, data): wersja 0, nigdy nie zmieniana.','2. Policz sumy od nowa: przeglad() i wkladAkcji() ze wszystkich pomiarów. Sporne nie wchodzą.','3. porownajRankingi(ogłoszony, nowy): pokaż różnice organizatorowi przed zatwierdzeniem.','4. przelicz(akcja, wyniki, {przyczyna, data, autor}): nowa wersja obok starej.','5. odwolaj() i rozpatrz(); po uwzględnieniu zgody() trafiają do zgodaOrganizatora i przelicza się ponownie.'],odmowy:ODMOWY,pierwszenstwo:['zamrożona akcja','regulamin akcji','te zasady'],
  wymagania:['Regulamin każdej dawnej akcji sprawdza człowiek. Domyślnie jest „niesprawdzony” i blokuje przeliczenie.','One (one/heritage/akcje.mjs) ma dziś dla zamkniętej akcji jedną sumę i kamienie, bez miejsc i bez historii wersji. Historia wymaga nowej tabeli.','Dawny pomiar bez zapisanego śladu nie może dostać powodu „slad”: wymaga ponownego odczytu pliku FIT albo zostaje dopuszczony.']})
