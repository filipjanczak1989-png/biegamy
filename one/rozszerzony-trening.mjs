// Wspólny kontrakt rozszerzonego treningu: co można zapisać przy treningu, gdzie to leży i kto to widzi. Dla formularza (Astra II), importu
// (Astra III), migracji i analizy. Opis i przykłady: dokumenty/KONTRAKT-TRENINGU.md. Same dane i sprawdzenia, bez bazy.
import {odcinki} from './wartosci-treningu.mjs'

// widzi: 'treningi' trener z tym zakresem zgody, 'odczucia' tylko z osobnym zakresem, null wyłącznie autor.
// stan: 'działa' albo 'czeka' (zapis zamknięty, powód stoi obok). Pola 'czeka' ekran i import pokazują jako niezapisane, a nie gubią po cichu.
export const POLA=Object.freeze({
  metry:{gdzie:'dziennik',widzi:'treningi',stan:'działa'},czas:{gdzie:'dziennik',widzi:'treningi',stan:'działa'},ruch:{gdzie:'dziennik',widzi:'treningi',stan:'działa'},utc:{gdzie:'dziennik',widzi:'treningi',stan:'działa'},
  rodzaj:{gdzie:'rodzajBiegu',widzi:'treningi',stan:'działa'},
  odcinkiReczne:{gdzie:'dziennik',widzi:'treningi',stan:'działa'},zrodloImportu:{gdzie:'dziennik',widzi:'treningi',stan:'działa'},
  teren:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},nawierzchnia:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},pogoda:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},
  temperatura:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},wGore:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},zawody:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},
  luzno:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},sprzet:{gdzie:'teczka/szczegoly',widzi:'treningi',stan:'działa'},
  link:{gdzie:'teczka/link',widzi:null,stan:'działa'},
  feel:{gdzie:'ocenaTreningu',widzi:'odczucia',zgoda:'odczucia',stan:'działa'},komentarz:{gdzie:'ocenaTreningu',widzi:'odczucia',zgoda:'odczucia',stan:'działa'},
  tetno:{widzi:null,zgoda:'tetno',stan:'czeka',powod:'zatwierdzona treść zgody nie obejmuje tętna wpisanego z ręki'},
  kalorie:{widzi:null,stan:'czeka',powod:'żadna zatwierdzona zgoda nie obejmuje kalorii treningu'},
  zalacznik:{widzi:null,stan:'czeka',powod:'prywatny plik osoby: brak decyzji o miejscu, czasie przechowywania i usuwaniu'},
  moc:{widzi:'treningi',stan:'czeka',powod:'tylko z otwartego pliku, bez zapisu'},kadencja:{widzi:'treningi',stan:'czeka',powod:'tylko z otwartego pliku, bez zapisu'}
})
// Wynik podglądu importu (skan/kontrakt.mjs, wersja 1) na polecenia One. Zwraca też pola, których One nie zapisze, żeby ekran powiedział o tym przed zatwierdzeniem.
const Z_IMPORTU={wznios:'wGore',casual_effort:'luzno',hr:'tetno',max:'tetno',kcal:'kalorie',zalacznikId:'zalacznik',komentarz:'komentarz',feel:'feel'}
export function podziel({metry,utc,czas,ruch,rodzaj,odcinkiReczne:lista,...reszta}){
  if(ruch!=null&&(!Number.isSafeInteger(czas)||!Number.isSafeInteger(ruch)||ruch<0||ruch>czas))throw Error('Sprawdź czas ruchu.')
  const wpis={utc,metry,czas,...(ruch!=null?{ruch}:{}),...(rodzaj?{rodzaj}:{}),...(lista?{odcinkiReczne:odcinki(lista,{metry,czas}).wiersze}:{})},szczegoly={},niezapisane=[],ocena={}
  let link=null
  for(const [k,v] of Object.entries(reszta)){
    if(v==null||v===false)continue
    const pole=Z_IMPORTU[k]??k,p=POLA[pole]
    if(!p||p.stan==='czeka')niezapisane.push({pole,powod:p?.powod??'One nie ma na to miejsca'})
    else if(p.gdzie==='teczka/szczegoly')szczegoly[pole]=v
    else if(p.gdzie==='teczka/link'){
      link=adresTreningu(v)
      if(!link)niezapisane.push({pole,powod:'odnośnik ma parametry albo nie jest zwykłym adresem https. Wklej krótszy, bez znaków „?” i „#”'})
    }
    else if(p.gdzie==='ocenaTreningu')ocena[pole]=v
  }
  return {wpis,...(Object.keys(szczegoly).length?{szczegoly}:{}),...(link?{link:{adres:link}}:{}),...(Object.keys(ocena).length?{ocena}:{}),niezapisane}
}
// Publiczny adres https bez danych logowania, parametrów i fragmentu, bo bywają w nich żetony dostępu.
export function adresTreningu(x){
  if(typeof x!=='string'||x.length>512||/[?#\s\\]/.test(x))return null
  try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')?u.href:null}catch{return null}
}
// Dawny trening (migracja/przeklad.mjs) na wpisy teczki.
export function zDawnegoTreningu({wznios,luzno,link}){
  const wGore=Math.round(wznios),szczegoly={...(wznios!=null&&wGore>=0&&wGore<=20000?{wGore}:{}),...(luzno===true?{luzno:true}:{})}
  return [...(Object.keys(szczegoly).length?[{rodzaj:'szczegoly',dane:szczegoly}]:[]),...(adresTreningu(link)?[{rodzaj:'link',dane:{adres:adresTreningu(link)}}]:[])]
}
