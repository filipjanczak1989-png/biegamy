// Dane o zdrowiu w One: tętno, odczucia i żywienie. One przyjmuje każdy z tych rodzajów dopiero po osobnej zgodzie osoby. Zgodę i jej
// historię trzyma Genesis, treść jest w one/dokumenty/ZGODY-ZDROWIE.md, a tutaj stoi bramka: co dane polecenie niesie i czy wolno je przyjąć.
import {ZDROWIE,wymagaj} from '../genesis/zdarzenia.mjs'
import {bezTetna} from '../lapy.mjs'

// Polecenia zawodnika, które przekazują One dane o zdrowiu. Decyduje treść żądania, a nie sama nazwa: pokazanie trenerowi samych okrążeń,
// odczyt kuchni i generator bez pytania o ból niczego o zdrowiu nie mówią. Własne zapisane dane osoba czyta, pobiera i usuwa zawsze.
export const NIESIE=Object.freeze({
  ocenaBiegu:q=>q?.feel===null&&q.comment===''?null:'odczucia',
  ocenaTreningu:q=>q?.feel===null&&q.comment===''?null:'odczucia',
  ocenaSerii:()=>'odczucia',
  generator:q=>q?.bol===null?null:'odczucia',
  podgladPlanu:q=>q?.bol===null?null:'odczucia',
  zapiszPlan:q=>q?.bol===null?null:'odczucia',
  posilek:()=>'zywienie',
  porcja:()=>'zywienie',
  wpisPosilku:()=>'zywienie',
  zapiszWJadlospisie:()=>'zywienie',
  kopiujJadlospis:()=>'zywienie',
  odhaczZakup:()=>'zywienie',
  zapiszZakupy:()=>'zywienie',
  zapiszTeczke:q=>q?.rodzaj==='nawodnienie'&&q.dane!==null?'zywienie':null,
  // Kategoria „regeneracja” jest w Genesis, ale jej tekst nie jest zatwierdzony. Tam, gdzie obowiązują zgody, zapis jest zamknięty, dopóki nie powstanie jej rozdział.
  zapiszRegeneracje:()=>'regeneracja',
  // Tak samo „bol”. Zgłoszenie bólu ma własną zgodę i własny zakres, bo to dane o innym ciężarze niż ocena treningu.
  zapiszBol:()=>'bol',
  kuchnia:q=>q&&!Object.keys(q).length?null:'zywienie'
})

// Trener dostaje te dane dopiero wtedy, gdy przyjęta przez osobę treść sama to zapowiada, dokładnie tym zdaniem. Dopóki treść mówi co innego,
// wgląd jest zamknięty, także przy zaznaczonym zakresie. Zmiana treści zmienia jej wersję, więc każdy decyduje od nowa.
export const ZAPOWIEDZ_TRENERA=Object.freeze({zywienie:'Trener zobaczy Twoje posiłki, sumy i cele, gdy osobno mu na to pozwolisz.'})

// tekst: dokumenty.zdrowie z tego wydania. Bez dokumentów (laboratorium) nikt o nic nie pyta i nic się nie zmienia.
export function zgodyZdrowotne(g,tekst=null){
  // Rodzaj danych bez rozdziału w zatwierdzonym tekście jest niedostępny: nie da się na niego zgodzić, więc One go nie przyjmuje i nikomu nie pokazuje.
  const dostepna=kategoria=>!tekst||!!tekst.kategorie[kategoria]
  const obowiazuje=(z,kategoria)=>dostepna(kategoria)&&z.stan==='udzielona'&&z.wersja===tekst.kategorie[kategoria].wersja
  // Czy wolno te dane przyjąć i pokazać komuś poza osobą. Zgoda na wcześniejszy tekst nie wystarcza: osoba musi zobaczyć nowy.
  const wazna=(konto,kategoria)=>!tekst||obowiazuje(g.zdrowie(konto)[kategoria]??{},kategoria)
  function stany(konto){
    if(!tekst)return null
    const z=g.zdrowie(konto)
    return Object.fromEntries(ZDROWIE.filter(dostepna).map(k=>[k,z[k].stan==='udzielona'&&!obowiazuje(z[k],k)?'do-potwierdzenia':z[k].stan]))
  }
  return {
    wlaczone:!!tekst,wazna,stany,dostepna,
    zapowiedziane:k=>!tekst||!Object.hasOwn(ZAPOWIEDZ_TRENERA,k)||dostepna(k)&&tekst.kategorie[k].punkty.some(p=>p.includes(ZAPOWIEDZ_TRENERA[k])),
    zgody:konto=>tekst?Object.fromEntries(ZDROWIE.map(k=>[k,wazna(konto,k)])):null,
    // Ostatnia chwila przed zapisem. Oceny i posiłki bez zgody odpadają w całości. Plik FIT przechodzi, ale bez tętna, bo bieg jest wart zapisania.
    przepusc(konto,typ,q){
      if(!tekst)return
      const kategoria=Object.hasOwn(NIESIE,typ)?NIESIE[typ](q):null
      wymagaj(!kategoria||wazna(konto,kategoria),428,'Brak zgody na dane o zdrowiu: '+kategoria)
      if(typ==='importFit'&&!wazna(konto,'tetno')&&Array.isArray(q?.lapy)&&q.lapy.every(w=>Array.isArray(w)&&w.length>4))q.lapy=bezTetna(q.lapy)
    }
  }
}
